import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { calculateTotal } from '@/lib/pricing';
import { Reservation } from '@/lib/db';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { startDate, endDate, mode, items, extras, customer } = body;

        if (!startDate || !endDate || !items || !customer) {
            return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 });
        }

        const sDate = new Date(startDate);
        const eDate = new Date(endDate);
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60000);

        if (sDate < fiveMinutesAgo) {
            return NextResponse.json({ error: 'La fecha de inicio no puede ser en el pasado.' }, { status: 400 });
        }
        if (eDate <= sDate) {
            return NextResponse.json({ error: 'La fecha de devolución debe ser posterior a la de retiro.' }, { status: 400 });
        }

        // 1. Fetch Bike Types for pricing
        const { data: bikeTypes, error: typesError } = await supabase.from('bike_types').select('*');
        if (typesError || !bikeTypes) return NextResponse.json({ error: 'Error fetching bike types' }, { status: 500 });

        // 2. Recalculate Price
        const pricingItems = bikeTypes.map((bt: any) => ({
            type: bt.id,
            count: items.filter((i: { type: string }) => i.type === bt.id).reduce((acc: number, i: { count: number }) => acc + i.count, 0)
        })).filter((i: any) => i.count > 0);

        const pricing = calculateTotal(startDate, endDate, mode, pricingItems, extras, bikeTypes, { pickup: customer.pickupMethod, return: customer.returnMethod });

        // 3. Check availability
        // Fetch overlapping reservations (excluding PENDING/CANCELLED? Logic said exclude PENDING, but usually PENDING blocks stock?)
        // The original logic was: "if (r.status === 'PENDING') return false;" -> PENDING DOES NOT BLOCK STOCK.
        // That seems risky (overbooking if pending confirms), but copying logic.

        const { data: overlapping, error: overlapError } = await supabase
            .from('reservations')
            .select('*')
            // .neq('status', 'PENDING') // Include PENDING to block stock
            .lt('start_date', endDate)
            .gt('end_date', startDate)
            .neq('status', 'CANCELLED')
            .neq('status', 'REJECTED');

        if (overlapError) return NextResponse.json({ error: 'Stock check failed' }, { status: 500 });

        // Count usage
        const currentUsage: Record<string, number> = {};
        bikeTypes.forEach((bt: any) => currentUsage[bt.id] = 0);

        overlapping?.forEach((r: any) => {
            // r.bikes is JSONB array
            const bikes = r.bikes as { type: string; quantity: number }[];
            bikes?.forEach(b => {
                if (currentUsage[b.type] !== undefined) currentUsage[b.type] += (b.quantity || 1);
            });
        });

        const assignedBikes: { type: string; quantity: number; price: number }[] = [];

        // Fetch Total Stock per type (available only)
        // We can optimize this by fetching counts group by type, but simple loop is fine for now
        for (const reqItem of items) {
            const { count: totalStock } = await supabase
                .from('bikes')
                .select('*', { count: 'exact', head: true })
                .eq('type_id', reqItem.type)
                .neq('status', 'maintenance');

            // Fallback if error?
            const safeStock = totalStock || 0;
            const used = currentUsage[reqItem.type] || 0;
            const available = safeStock - used;

            if (available < reqItem.count) {
                return NextResponse.json({ error: `Stock insuficiente para ${reqItem.type}. Pedido: ${reqItem.count}, Disponible: ${available}` }, { status: 409 });
            }

            const bt = bikeTypes.find((t: any) => t.id === reqItem.type);
            // JSONB prices stored as object in DB
            const dailyPrice = bt?.prices?.daily || 0;

            assignedBikes.push({ type: reqItem.type, quantity: reqItem.count, price: dailyPrice });
        }

        // 4. Create Reservation
        // Prepare DB object (snake_case)
        const reservationData = {
            created_at: now.toISOString(),
            mode,
            start_date: startDate,
            end_date: endDate,
            bikes: assignedBikes,
            extras: [
                ...(extras.chair > 0 ? [{ extraId: 'chair', quantity: extras.chair, price: 8000 }] : []),
                ...(extras.trailer > 0 ? [{ extraId: 'trailer', quantity: extras.trailer, price: 18000 }] : [])
            ],
            total: pricing.total,
            deposit: pricing.deposit,
            status: (body.status) || 'PENDING',
            customer
        };

        const { data: inserted, error: insertError } = await supabase
            .from('reservations')
            .insert(reservationData)
            .select()
            .single();

        if (insertError) {
            console.error(insertError);
            return NextResponse.json({ error: 'Failed to create reservation' }, { status: 500 });
        }

        // Map back to camelCase for frontend response
        const newReservation: Reservation = {
            id: inserted.id,
            createdAt: inserted.created_at,
            mode: inserted.mode,
            startDate: inserted.start_date,
            endDate: inserted.end_date,
            bikes: inserted.bikes,
            extras: inserted.extras,
            customer: inserted.customer,
            total: inserted.total,
            deposit: inserted.deposit,
            status: inserted.status
        };

        return NextResponse.json({ success: true, reservation: newReservation });

    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
    }
}
