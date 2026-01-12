import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { addMinutes, format, isAfter, isBefore, parseISO, setHours, setMinutes } from 'date-fns';

// Force dynamic because we are reading from DB
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date'); // YYYY-MM-DD

    if (!dateStr) {
        return NextResponse.json({ error: 'Date required' }, { status: 400 });
    }

    // 1. Get total physical stock (not maintenance)
    const { count: totalStock, error: stockError } = await supabase
        .from('bikes')
        .select('*', { count: 'exact', head: true })
        .neq('status', 'maintenance');

    if (stockError) {
        return NextResponse.json({ error: stockError.message }, { status: 500 });
    }

    // 2. Get reservations for this day
    const dayStart = new Date(`${dateStr}T00:00:00`);
    const dayEnd = new Date(`${dateStr}T23:59:59`);

    // Fetch reservations that overlap with the day
    const { data: reservations, error: resError } = await supabase
        .from('reservations')
        .select('*')
        // Overlap: start < dayEnd AND end > dayStart
        .lt('start_date', dayEnd.toISOString())
        .gt('end_date', dayStart.toISOString())
        .neq('status', 'CANCELLED')
        .neq('status', 'REJECTED');

    if (resError) {
        return NextResponse.json({ error: resError.message }, { status: 500 });
    }

    // Generate time slots 08:00 to 20:00 (every 30 mins)
    const slots: Record<string, number> = {};
    const baseDate = parseISO(dateStr);

    for (let h = 8; h <= 19; h++) {
        const timePoints = [0]; // Full hours only
        if (h === 19) timePoints.pop(); // End at 19:00 exact

        for (const m of timePoints) {
            const slotTime = setMinutes(setHours(baseDate, h), m);
            const slotEnd = addMinutes(slotTime, 30);

            // Check overlapping reservations for this specific slot
            const activeReservations = reservations.filter((r: any) => {
                const rStart = new Date(r.start_date);
                const rEnd = new Date(r.end_date);

                return (slotTime < rEnd && slotEnd > rStart);
            });

            // Count bikes used in these reservations
            let bikesInUse = 0;
            activeReservations.forEach((r: any) => {
                // Bikes stored as JSONB in 'bikes' column
                if (Array.isArray(r.bikes)) {
                    bikesInUse += r.bikes.reduce((sum: number, b: any) => sum + (b.quantity || 1), 0);
                }
            });

            const available = Math.max(0, (totalStock || 0) - bikesInUse);
            slots[format(slotTime, 'HH:mm')] = available;
        }
    }

    return NextResponse.json(slots);
}
