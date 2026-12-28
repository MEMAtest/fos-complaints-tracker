import { NextRequest } from 'next/server';
import { DatabaseClient } from '@/lib/database';
import { ensureCommercialSchema } from '@/lib/commercial/schema';
import { clientKeyFromRequest, RateLimitError, rateLimitOrThrow } from '@/lib/server/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_TYPES = new Set(['api_access', 'enterprise', 'cmc_batch', 'trial']);

export async function POST(request: NextRequest) {
  try {
    await rateLimitOrThrow(clientKeyFromRequest(request, 'commercial-inquire'), 10, 15 * 60_000);
    await ensureCommercialSchema();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
    }
    const record = body as Record<string, unknown>;
    const inquiryTypeRaw = String(record.inquiryType || 'enterprise').trim().toLowerCase();
    const inquiryType = VALID_TYPES.has(inquiryTypeRaw) ? inquiryTypeRaw : 'enterprise';
    const organizationName = String(record.organizationName || '').trim().slice(0, 140);
    const contactName = String(record.contactName || '').trim().slice(0, 120);
    const contactEmail = String(record.contactEmail || '').trim().toLowerCase();
    const planInterest = String(record.planInterest || '').trim().slice(0, 80) || null;
    const monthlyVolume = String(record.monthlyVolume || '').trim().slice(0, 80) || null;
    const notes = String(record.notes || '').trim().slice(0, 1500) || null;

    if (organizationName.length < 2 || contactName.length < 2) {
      return Response.json({ success: false, error: 'Organisation name and contact name are required.' }, { status: 400 });
    }
    if (!EMAIL_RE.test(contactEmail)) {
      return Response.json({ success: false, error: 'Please provide a valid work email address.' }, { status: 400 });
    }

    const row = await DatabaseClient.queryOne<{ id: string; created_at: string }>(
      `
        INSERT INTO commercial_inquiries (inquiry_type, organization_name, contact_name, contact_email, plan_interest, monthly_volume, notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, created_at
      `,
      [inquiryType, organizationName, contactName, contactEmail, planInterest, monthlyVolume, notes]
    );

    return Response.json({ success: true, inquiryId: row?.id || null, createdAt: row?.created_at || null }, { status: 201 });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return Response.json(
        { success: false, error: error.message },
        { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } }
      );
    }
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to submit inquiry.' },
      { status: 500 }
    );
  }
}
