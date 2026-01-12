import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');

    if (!start || !end) {
        return NextResponse.json({ error: 'Missing dates' }, { status: 400 });
    }

    // 1. Fetch all reservations overlapping
    const { data: activeReservations, error: resError } = await supabase
        .from('reservations')
        .select('*')
        // .neq('status', 'PENDING') // Include PENDING to block stock
        .lt('start_date', end)
        .gt('end_date', start)
        .neq('status', 'CANCELLED') // Explicitly exclude cancelled
        .neq('status', 'REJECTED');

    if (resError) return NextResponse.json({ error: resError.message }, { status: 500 });

    // 2. Fetch bike types (to initialize map) and count totals
    const { data: bikeTypes } = await supabase.from('bike_types').select('id');
    // We also need total counts per type.
    // Optimization: Use separate count queries or fetch all bikes and filter in memory (easier given small scale).
    const { data: bikes } = await supabase.from('bikes').select('type_id, status').neq('status', 'maintenance');

    if (!bikeTypes || !bikes) return NextResponse.json({ error: 'DB Error' }, { status: 500 });

    const available: Record<string, number> = {};
    const used: Record<string, number> = {};
    const total: Record<string, number> = {};

    bikeTypes.forEach((bt: any) => {
        available[bt.id] = 0;
        used[bt.id] = 0;
        total[bt.id] = bikes.filter((b: any) => b.type_id === bt.id).length;
    });

    activeReservations?.forEach((r: any) => {
        // r.bikes is JSONB
        const rBikes = r.bikes as { type: string; quantity: number }[];
        rBikes?.forEach(b => {
            if (used[b.type] !== undefined) {
                used[b.type] += (b.quantity || 1);
            }
        });
    });

    bikeTypes.forEach((bt: any) => {
        available[bt.id] = Math.max(0, total[bt.id] - used[bt.id]);
    });

    return NextResponse.json(available);
}
