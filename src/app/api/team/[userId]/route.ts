import { NextRequest } from 'next/server';
import { DatabaseClient } from '@/lib/database';
import { normalizeAppUserRole, withAuthenticatedOrganization } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  try {
    return await withAuthenticatedOrganization(request, 'admin', async (user) => {
      const { userId } = await params;
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return Response.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
      }
      const record = body as Record<string, unknown>;
      const target = await DatabaseClient.queryOne<{ id: string; role: string; is_active: boolean }>(
        `SELECT id, role, is_active FROM app_users WHERE id = $1 AND organization_id = $2 LIMIT 1`,
        [userId, user.organizationId]
      );
      if (!target) {
        return Response.json({ success: false, error: 'Team member not found.' }, { status: 404 });
      }

      const nextRole = typeof record.role === 'string' ? normalizeAppUserRole(record.role) : target.role;
      const nextActive = typeof record.isActive === 'boolean' ? record.isActive : Boolean(target.is_active);

      if (target.id === user.id && (!nextActive || nextRole !== 'admin')) {
        return Response.json(
          { success: false, error: 'You cannot remove your own admin role or deactivate your own account.' },
          { status: 400 }
        );
      }

      const updated = await DatabaseClient.queryOne<{
        id: string;
        email: string;
        full_name: string;
        role: string;
        is_active: boolean;
        last_login_at: string | null;
        created_at: string;
      }>(
        `
          UPDATE app_users
          SET role = $3, is_active = $4
          WHERE id = $1 AND organization_id = $2
          RETURNING id, email, full_name, role, is_active, last_login_at, created_at
        `,
        [userId, user.organizationId, nextRole, nextActive]
      );

      if (!updated) {
        return Response.json({ success: false, error: 'Team member not found.' }, { status: 404 });
      }

      if (!nextActive) {
        await DatabaseClient.query(`DELETE FROM app_sessions WHERE user_id = $1`, [userId]);
      }

      return Response.json({
        success: true,
        member: {
          id: updated.id,
          email: updated.email,
          fullName: updated.full_name,
          role: updated.role,
          isActive: Boolean(updated.is_active),
          lastLoginAt: updated.last_login_at,
          createdAt: updated.created_at,
        },
      });
    });
  } catch (error) {
    const status = 'status' in (error as object) ? Number((error as { status?: number }).status || 500) : 500;
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update team member.' },
      { status }
    );
  }
}
