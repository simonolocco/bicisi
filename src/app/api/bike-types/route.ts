import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { data, error } = await supabase.from('bike_types').select('*');
        if (error) {
            console.error(error);
            return NextResponse.json({ error: 'Server error' }, { status: 500 });
        }
        return NextResponse.json(data);
    } catch (err) {
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
