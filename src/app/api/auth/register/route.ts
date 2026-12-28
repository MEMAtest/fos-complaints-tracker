import { randomBytes, createHash } from 'crypto';
import { NextRequest } from 'next/server';
import { pool } from '@/lib/database';
import {
  buildSessionCookieHeader,
  ensureAuthReady,
  hashPassword,
} from '@/lib/auth/session';
import { ensureComplaintsWorkspaceSchema } from '@/lib/complaints/schema';
import { clientKeyFromRequest, RateLimitError, rateLimitOrThrow } from '@/lib/server/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_PLANS = new Set(['pro', 'operations', 'enterprise']);

function slugifyOrg(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'workspace';
  const suffix = randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    await rateLimitOrThrow(clientKeyFromRequest(request, 'auth-register'), 10, 15 * 60_000);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    const organizationName = String(record.organizationName || '').trim().slice(0, 120);
    const fullName = String(record.fullName || '').trim().slice(0, 120);
    const email = String(record.email || '').trim().toLowerCase();
    const password = String(record.password || '');
    const rawPlan = String(record.plan || 'operations').trim().toLowerCase();
    const plan = VALID_PLANS.has(rawPlan) ? rawPlan : 'operations';

    if (organizationName.length < 2) {
      return Response.json({ success: false, error: 'Organisation name must be at least 2 characters.' }, { status: 400 });
    }
    if (fullName.length < 2) {
      return Response.json({ success: false, error: 'Full name is required.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return Response.json({ success: false, error: 'Please enter a valid work email address.' }, { status: 400 });
    }
    if (password.length < 10) {
      return Response.json({ success: false, error: 'Password must be at least 10 characters.' }, { status: 400 });
    }

    await Promise.all([ensureAuthReady(), ensureComplaintsWorkspaceSchema()]);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existingUser = await client.query<{ id: string }>(
        `SELECT id FROM app_users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
        [email]
      );
      if (existingUser.rows.length > 0) {
        await client.query('ROLLBACK');
        return Response.json(
          { success: false, error: 'An account with this email already exists. Please sign in instead.' },
          { status: 409 }
        );
      }

      const slug = slugifyOrg(organizationName);
      const orgResult = await client.query<{ id: string; slug: string; name: string }>(
        `
          INSERT INTO app_organizations (slug, name, plan, is_active)
          VALUES ($1, $2, $3, TRUE)
          RETURNING id, slug, name
        `,
        [slug, organizationName, plan]
      );
      const org = orgResult.rows[0];

      const passwordHash = hashPassword(password);
      const userResult = await client.query<{ id: string; email: string; full_name: string; role: string }>(
        `
          INSERT INTO app_users (organization_id, email, full_name, role, password_hash, is_active, last_login_at)
          VALUES ($1, $2, $3, 'admin', $4, TRUE, NOW())
          RETURNING id, email, full_name, role
        `,
        [org.id, email, fullName, passwordHash]
      );
      const createdUser = userResult.rows[0];

      await client.query(
        `
          INSERT INTO complaints_workspace_settings (
            organization_id,
            organization_name,
            complaints_team_name,
            complaints_email,
            board_pack_subtitle,
            late_referral_position,
            current_actor_name,
            current_actor_role,
            letter_approval_role,
            require_independent_reviewer
          ) VALUES ($1, $2, 'Complaints Team', $3, $4, 'review_required', $5, 'admin', 'reviewer', FALSE)
          ON CONFLICT (organization_id) DO NOTHING
        `,
        [
          org.id,
          org.name,
          email,
          `${org.name} · Complaints & Ombudsman Intelligence Pack`,
          fullName,
        ]
      );

      const sessionToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(sessionToken).digest('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const userAgent = request.headers.get('user-agent')?.slice(0, 300) || null;
      const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;

      await client.query(
        `
          INSERT INTO app_sessions (user_id, session_token_hash, expires_at, last_seen_at, ip_address, user_agent)
          VALUES ($1, $2, $3, NOW(), $4, $5)
        `,
        [createdUser.id, tokenHash, expiresAt, forwardedFor, userAgent]
      );

      await client.query('COMMIT');

      const response = Response.json(
        {
          success: true,
          user: {
            id: createdUser.id,
            email: createdUser.email,
            fullName: createdUser.full_name,
            role: 'admin',
            organizationId: org.id,
            organizationSlug: org.slug,
            organizationName: org.name,
          },
        },
        { status: 201 }
      );
      response.headers.set('Set-Cookie', buildSessionCookieHeader(sessionToken, expiresAt));
      return response;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof RateLimitError) {
      return Response.json(
        { success: false, error: error.message },
        { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } }
      );
    }
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create organisation workspace.' },
      { status: 500 }
    );
  }
}
