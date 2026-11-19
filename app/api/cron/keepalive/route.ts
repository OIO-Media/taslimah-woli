import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

async function handleKeepalive() {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json(
        {
          status: 'unconfigured',
          error: 'Supabase admin client not initialized (missing environment variables)',
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }

    const now = new Date().toISOString();

    // 1. Perform an explicit PostgreSQL write transaction (WAL commit).
    // Supabase activity telemetry specifically monitors database write/mutation events.
    const { error: writeError } = await supabaseAdmin
      .from('cms_content')
      .upsert({
        id: '_keepalive',
        data: {
          last_ping: now,
          source: 'automated-keepalive-engine',
        },
        updated_at: now,
      });

    if (writeError) {
      console.error('[Keepalive] Write error:', writeError);
      return NextResponse.json(
        {
          status: 'error',
          error: `Database write transaction failed: ${writeError.message}`,
          timestamp: now,
        },
        { status: 500 }
      );
    }

    // 2. Perform a read verification
    const { data: readData, error: readError } = await supabaseAdmin
      .from('cms_content')
      .select('id, updated_at')
      .eq('id', '_keepalive')
      .single();

    if (readError) {
      console.warn('[Keepalive] Read verification warning:', readError);
    }

    return NextResponse.json(
      {
        status: 'ok',
        message: 'Supabase PostgreSQL activity registered successfully (write & read transactions committed)',
        lastPing: readData?.updated_at || now,
        timestamp: now,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[Keepalive] Unhandled exception:', err);
    return NextResponse.json(
      {
        status: 'error',
        error: err?.message || 'Keepalive ping failed',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return handleKeepalive();
}

export async function POST() {
  return handleKeepalive();
}
