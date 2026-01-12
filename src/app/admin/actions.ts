'use server';

// import { readDb, writeDb, INITIAL_DB } from '@/lib/db';
import { revalidatePath } from 'next/cache';

export async function clearDatabase(): Promise<{ success: boolean; error?: string } | { error: string; success?: boolean }> {
    // Reset to initial state
    // writeDb(INITIAL_DB);
    // revalidatePath('/admin');
    // revalidatePath('/admin/bikes');
    // revalidatePath('/admin/reservations');
    // return { success: true };
    return { error: 'Database reset disabled in production' };
}
