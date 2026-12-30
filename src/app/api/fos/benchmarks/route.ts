import { listRegulatorBenchmarks } from '@/lib/fos/regulator-benchmarks';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const benchmarks = await listRegulatorBenchmarks();
    return Response.json(
      { success: true, benchmarks },
      { headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400' } }
    );
  } catch (error) {
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load regulator benchmarks.' },
      { status: 500 }
    );
  }
}
