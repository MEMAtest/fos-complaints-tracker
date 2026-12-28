import { NextRequest } from 'next/server';
import { DatabaseClient } from '@/lib/database';
import { getAuthSessionFromRequest } from '@/lib/auth/session';
import { ensureCommercialSchema } from '@/lib/commercial/schema';
import { clientKeyFromRequest, RateLimitError, rateLimitOrThrow } from '@/lib/server/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_KINDS = new Set(['firm', 'product', 'type', 'year']);
const VALID_CADENCES = new Set(['weekly', 'monthly']);

export async function GET(request: NextRequest) {
  try {
    await ensureCommercialSchema();
    const session = await getAuthSessionFromRequest(request);
    if (!session) {
      return Response.json({ success: true, subscriptions: [] });
    }
    const rows = await DatabaseClient.query<{
      id: string;
      email: string;
      target_kind: string;
      target_slug: string;
      target_label: string;
      cadence: string;
      created_at: string;
    }>(
      `
        SELECT id, email, target_kind, target_slug, target_label, cadence, created_at
        FROM fos_watchlist_subscriptions
        WHERE is_active = TRUE
          AND (organization_id = $1 OR LOWER(email) = LOWER($2))
        ORDER BY created_at DESC
        LIMIT 50
      `,
      [session.user.organizationId, session.user.email]
    );

    return Response.json({
      success: true,
      subscriptions: rows.map((r) => ({
        id: r.id,
        email: r.email,
        targetKind: r.target_kind,
        targetSlug: r.target_slug,
        targetLabel: r.target_label,
        cadence: r.cadence,
        createdAt: r.created_at,
      })),
    });
  } catch (error) {
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load watchlist.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await rateLimitOrThrow(clientKeyFromRequest(request, 'watchlist-subscribe'), 20, 10 * 60_000);
    await ensureCommercialSchema();
    const session = await getAuthSessionFromRequest(request);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
    }
    const record = body as Record<string, unknown>;
    const email = String(record.email || session?.user.email || '').trim().toLowerCase();
    const targetKind = String(record.targetKind || '').trim().toLowerCase();
    const targetSlug = String(record.targetSlug || '').trim().toLowerCase().slice(0, 160);
    const targetLabel = String(record.targetLabel || targetSlug).trim().slice(0, 160);
    const cadenceRaw = String(record.cadence || 'weekly').trim().toLowerCase();
    const cadence = VALID_CADENCES.has(cadenceRaw) ? cadenceRaw : 'weekly';

    if (!EMAIL_RE.test(email)) {
      return Response.json({ success: false, error: 'Please enter a valid work email address.' }, { status: 400 });
    }
    if (!VALID_KINDS.has(targetKind) || !targetSlug) {
      return Response.json({ success: false, error: 'A valid watchlist target is required.' }, { status: 400 });
    }

    const row = await DatabaseClient.queryOne<{
      id: string;
      email: string;
      target_kind: string;
      target_slug: string;
      target_label: string;
      cadence: string;
      created_at: string;
    }>(
      `
        INSERT INTO fos_watchlist_subscriptions (organization_id, email, target_kind, target_slug, target_label, cadence, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, TRUE)
        ON CONFLICT (email, target_kind, target_slug)
        DO UPDATE SET
          target_label = EXCLUDED.target_label,
          cadence = EXCLUDED.cadence,
          organization_id = COALESCE(EXCLUDED.organization_id, fos_watchlist_subscriptions.organization_id),
          is_active = TRUE,
          updated_at = NOW()
        RETURNING id, email, target_kind, target_slug, target_label, cadence, created_at
      `,
      [session?.user.organizationId || null, email, targetKind, targetSlug, targetLabel, cadence]
    );

    return Response.json(
      {
        success: true,
        subscription: row
          ? {
              id: row.id,
              email: row.email,
              targetKind: row.target_kind,
              targetSlug: row.target_slug,
              targetLabel: row.target_label,
              cadence: row.cadence,
              createdAt: row.created_at,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof RateLimitError) {
      return Response.json(
        { success: false, error: error.message },
        { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } }
      );
    }
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to save watchlist alert.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureCommercialSchema();
    const token = request.nextUrl.searchParams.get('token');
    const id = request.nextUrl.searchParams.get('id');

    if (token) {
      const updated = await DatabaseClient.query<{ id: string }>(
        `UPDATE fos_watchlist_subscriptions SET is_active = FALSE, updated_at = NOW() WHERE unsubscribe_token = $1 RETURNING id`,
        [token]
      );
      return Response.json({ success: true, removed: updated.length > 0 });
    }

    const session = await getAuthSessionFromRequest(request);
    if (!session || !id) {
      return Response.json({ success: false, error: 'Authentication and subscription id are required.' }, { status: 401 });
    }

    const updated = await DatabaseClient.query<{ id: string }>(
      `
        UPDATE fos_watchlist_subscriptions
        SET is_active = FALSE, updated_at = NOW()
        WHERE id = $1 AND (organization_id = $2 OR LOWER(email) = LOWER($3))
        RETURNING id
      `,
      [id, session.user.organizationId, session.user.email]
    );
    if (updated.length === 0) {
      return Response.json({ success: false, error: 'Subscription not found.' }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to remove watchlist alert.' },
      { status: 500 }
    );
  }
}
