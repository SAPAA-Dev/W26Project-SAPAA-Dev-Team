import { NextResponse } from 'next/server';
import { createAnonSupabase } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const { data, error } = await createAnonSupabase().rpc('get_active_access_terms');
    const row = Array.isArray(data) && data.length === 1 ? data[0] : null;
    if (error || !row || !Number.isSafeInteger(row.version) || row.version < 1
      || typeof row.term_one !== 'string' || !row.term_one.trim()
      || typeof row.term_two !== 'string' || !row.term_two.trim()) {
      return NextResponse.json({ error: 'The access terms are not available.' }, { status: 503, headers });
    }
    return NextResponse.json({ version: row.version, terms: [row.term_one, row.term_two] }, { headers });
  } catch {
    return NextResponse.json({ error: 'The access terms are not available.' }, { status: 503, headers });
  }
}
