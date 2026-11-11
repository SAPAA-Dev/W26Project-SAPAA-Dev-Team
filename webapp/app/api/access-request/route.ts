import { NextRequest, NextResponse } from 'next/server';
import { submitAccessRequest } from '@/lib/accessRequestSubmission';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid access request.' }, { status: 400 });
  }

  const result = await submitAccessRequest(body);
  if ('request' in result) {
    return NextResponse.json(
      { request: result.request, alreadySubmitted: result.alreadySubmitted },
      { status: result.status }
    );
  }
  return NextResponse.json(
    { error: result.error, ...(result.code ? { code: result.code } : {}) },
    { status: result.status }
  );
}
