'use server';

import { supabaseAdmin } from '@/lib/supabase-admin';
import { revalidatePath } from 'next/cache';
import { calculateTotal } from '@/lib/pricing';
import { Reservation } from '@/lib/db';

export async function updateReservationStatus(id: string, newStatus: Reservation['status']) {
    const { error } = await supabaseAdmin
        .from('reservations')
        .update({ status: newStatus })
        .eq('id', id);

    if (error) return { error: error.message };

    revalidatePath('/admin/reservations');
    revalidatePath(`/admin/reservations/${id}`);
    revalidatePath('/admin');
    return { success: true };
}

export async function updateReservationDates(id: string, startDate: string, endDate: string) {
    // 1. Fetch Reservation
    const { data: reservation, error: fetchError } = await supabaseAdmin
        .from('reservations')
        .select('*')
        .eq('id', id)
        .single();

    if (fetchError || !reservation) return { error: 'Not found' };

    const sDate = new Date(startDate);
    const eDate = new Date(endDate);

    if (eDate <= sDate) {
        return { error: 'La fecha de fin debe ser posterior a la de inicio' };
    }

    // 2. Fetch Bike Types for pricing
    const { data: bikeTypes } = await supabaseAdmin.from('bike_types').select('*');
    if (!bikeTypes) return { error: 'System error' };

    // 3. Recalculate Pricing
    // We need to pass arguments expected by calculateTotal.
    // Signature: (daysOrStartDate, endDate?, mode?, pricingItems?, extras?, dbBikeTypes?, options?)
    // Wait, the previous code called: calculateTotal(days, reservation.mode, pricingItems, extras, db.bikeTypes);

    const days = Math.max(1, Math.ceil((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));

    const pricingItems = (reservation.bikes as any[]).map(b => ({
        type: b.type,
        count: b.quantity
    }));

    const rExtras = (reservation.extras as any[]) || [];
    const extras = {
        chair: rExtras.find(e => e.extraId === 'chair' || e.extraId === 'ex-chair')?.quantity || 0,
        trailer: rExtras.find(e => e.extraId === 'trailer' || e.extraId === 'ex-trailer')?.quantity || 0,
    };

    const pricing = calculateTotal(startDate, endDate, reservation.mode, pricingItems, extras, bikeTypes);

    // 4. Update Reservation
    const { error: updateError } = await supabaseAdmin
        .from('reservations')
        .update({
            start_date: startDate,
            end_date: endDate,
            total: pricing.total,
            deposit: pricing.deposit
        })
        .eq('id', id);

    if (updateError) return { error: updateError.message };

    revalidatePath('/admin/reservations');
    revalidatePath(`/admin/reservations/${id}`);
    revalidatePath('/admin');

    return { success: pricing };
}

export async function deleteReservation(id: string) {
    const { error } = await supabaseAdmin.from('reservations').delete().eq('id', id);
    if (error) return { success: false, error: error.message };

    revalidatePath('/admin/reservations');
    revalidatePath('/admin');
    return { success: true };
}

export async function deleteReservations(ids: string[]) {
    const { error } = await supabaseAdmin.from('reservations').delete().in('id', ids);
    if (error) return { success: false, error: error.message };

    revalidatePath('/admin/reservations');
    revalidatePath('/admin');
    return { success: true };
}
