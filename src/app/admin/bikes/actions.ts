'use server';

import { supabase } from '@/lib/supabase';
import { BikeType } from '@/lib/db'; // Import interfaces only
import { revalidatePath } from 'next/cache';

export async function addBikeType(type: Omit<BikeType, 'id'>) {
    const id = type.name.toLowerCase().replace(/\s+/g, '-');

    // Check existence
    const { data: existing } = await supabase.from('bike_types').select('id').eq('id', id).single();
    if (existing) {
        return { error: 'Este tipo de bicicleta ya existe.' };
    }

    const { error } = await supabase.from('bike_types').insert({
        id,
        name: type.name,
        icon: type.icon,
        prices: type.prices
    });

    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function addStock(typeId: string) {
    const randomId = Math.random().toString(36).substring(2, 8).toUpperCase();

    const newBike = {
        id: `${typeId}-${randomId}`,
        type_id: typeId,
        name: `Stock ${typeId} unit`,
        status: 'available'
    };

    const { error } = await supabase.from('bikes').insert(newBike);
    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function removeStock(typeId: string) {
    // Find one available bike of this type
    const { data: bike } = await supabase
        .from('bikes')
        .select('id')
        .eq('type_id', typeId)
        .eq('status', 'available')
        .limit(1)
        .single();

    if (!bike) return { error: 'No redundant bikes to remove' };

    const { error } = await supabase.from('bikes').delete().eq('id', bike.id);
    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function addMaintenance(typeId: string) {
    // Find available bike
    const { data: bike } = await supabase
        .from('bikes')
        .select('id')
        .eq('type_id', typeId)
        .eq('status', 'available')
        .limit(1)
        .single();

    if (!bike) return { error: 'No hay bicicletas disponibles para poner en mantenimiento' };

    const { error } = await supabase
        .from('bikes')
        .update({ status: 'maintenance' })
        .eq('id', bike.id);

    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function removeMaintenance(typeId: string) {
    // Find maintenance bike
    const { data: bike } = await supabase
        .from('bikes')
        .select('id')
        .eq('type_id', typeId)
        .eq('status', 'maintenance')
        .limit(1)
        .single();

    if (!bike) return { error: 'No hay bicicletas en mantenimiento de este tipo' };

    const { error } = await supabase
        .from('bikes')
        .update({ status: 'available' })
        .eq('id', bike.id);

    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function deleteBikeType(typeId: string) {
    // Remove all bikes of this type
    const { error: bikesError } = await supabase.from('bikes').delete().eq('type_id', typeId);
    if (bikesError) return { error: bikesError.message };

    // Remove the bike type
    const { error: typeError } = await supabase.from('bike_types').delete().eq('id', typeId);
    if (typeError) return { error: typeError.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function updateBikeType(id: string, type: Omit<BikeType, 'id'>) {
    const { error } = await supabase.from('bike_types').update({
        name: type.name,
        icon: type.icon,
        prices: type.prices
    }).eq('id', id);

    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}

// Actions for individual bike management (Used by BikeActions.tsx)
// Updated to accept formData to satisfy bind usage
export async function deleteBike(id: string, formData?: FormData) {
    const { error } = await supabase.from('bikes').delete().eq('id', id);
    if (error) return { error: error.message };
    revalidatePath('/admin/bikes');
    return { success: true };
}

export async function toggleStatus(id: string, formData?: FormData) {
    const { data: bike } = await supabase.from('bikes').select('status').eq('id', id).single();
    if (!bike) return { error: 'Not found' };

    const newStatus = bike.status === 'maintenance' ? 'available' : 'maintenance';
    const { error } = await supabase.from('bikes').update({ status: newStatus }).eq('id', id);
    if (error) return { error: error.message };

    revalidatePath('/admin/bikes');
    return { success: true };
}
