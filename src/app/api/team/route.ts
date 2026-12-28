import { NextRequest } from 'next/server';
import { DatabaseClient } from '@/lib/database';
import { hashPassword, normalizeAppUserRole, withAuthenticatedOrganization } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request: NextRequest) {
  try {
    return await withAuthenticatedOrganization(request, 'admin', async (user) => {
      const [orgRow, members] = await Promise.all([
        DatabaseClient.queryOne<{ id: string; slug: string; name: string; plan: string; created_at: string }>(
          `SELECT id, slug, name, plan, created_at FROM app_organizations WHERE id = $1`,
          [user.organizationId]
        ),
        DatabaseClient.query<{
          id: string;
          email: string;
          full_name: string;
          role: string;
          is_active: boolean;
          last_login_at: string | null;
          created_at: string;
        }>(
          `
            SELECT id, email, full_name, role, is_active, last_login_at, created_at
            FROM app_users
            WHERE organization_id = $1
            ORDER BY created_at ASC
          `,
          [user.organizationId]
        ),
      ]);

      return Response.json({
        success: true,
        organization: orgRow
          ? {
              id: orgRow.id,
              slug: orgRow.slug,
              name: orgRow.name,
              plan: orgRow.plan,
              createdAt: orgRow.created_at,
            }
          : null,
        members: members.map((m) => ({
          id: m.id,
          email: m.email,
          fullName: m.full_name,
          role: m.role,
          isActive: Boolean(m.is_active),
          lastLoginAt: m.last_login_at,
          createdAt: m.created_at,
        })),
      });
    });
  } catch (error) {
    const status = 'status' in (error as object) ? Number((error as { status?: number }).status || 500) : 500;
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load team members.' },
      { status }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    return await withAuthenticatedOrganization(request, 'admin', async (user) => {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return Response.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
      }
      const record = body as Record<string, unknown>;
      const fullName = String(record.fullName || '').trim().slice(0, 120);
      const email = String(record.email || '').trim().toLowerCase();
      const role = normalizeAppUserRole(typeof record.role === 'string' ? record.role : 'operator');
      const password = String(record.password || '');

      if (fullName.length < 2) {
        return Response.json({ success: false, error: 'Full name is required.' }, { status: 400 });
      }
      if (!EMAIL_RE.test(email)) {
        return Response.json({ success: false, error: 'A valid email address is required.' }, { status: 400 });
      }
      if (password.length < 10) {
        return Response.json({ success: false, error: 'Temporary password must be at least 10 characters.' }, { status: 400 });
      }

      const existing = await DatabaseClient.queryOne<{ id: string }>(
        `SELECT id FROM app_users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
        [email]
      );
      if (existing) {
        return Response.json({ success: false, error: 'That email address is already registered.' }, { status: 409 });
      }

      const inserted = await DatabaseClient.queryOne<{
        id: string;
        email: string;
        full_name: string;
        role: string;
        is_active: boolean;
        created_at: string;
      }>(
        `
          INSERT INTO app_users (organization_id, email, full_name, role, password_hash, is_active)
          VALUES ($1, $2, $3, $4, $5, TRUE)
          RETURNING id, email, full_name, role, is_active, created_at
        `,
        [user.organizationId, email, fullName, role, hashPassword(password)]
      );

      return Response.json(
        {
          success: true,
          member: inserted
            ? {
                id: inserted.id,
                email: inserted.email,
                fullName: inserted.full_name,
                role: inserted.role,
                isActive: Boolean(inserted.is_active),
                lastLoginAt: null,
                createdAt: inserted.created_at,
              }
            : null,
        },
        { status: 201 }
      );
    });
  } catch (error) {
    const status = 'status' in (error as object) ? Number((error as { status?: number }).status || 500) : 500;
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to add team member.' },
      { status }
    );
  }
}
