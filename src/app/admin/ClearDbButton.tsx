'use client';

import { useTransition } from 'react';
import { clearDatabase } from './actions';

export default function ClearDbButton() {
    const [isPending, startTransition] = useTransition();

    const handleClear = async () => {
        if (!confirm('¿ESTÁ SEGURO? Esta acción reseteará TODA la base de datos a su estado inicial. Se perderán todas las reservas y tipos nuevos.')) return;

        startTransition(async () => {
            const res = await clearDatabase();
            if (res.success) alert('Base de datos reseteada con éxito.');
        });
    };

    return (
        <button
            disabled={isPending}
            onClick={handleClear}
            className="px-4 py-2 bg-slate-100 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-600 transition-all border border-slate-200 disabled:opacity-50"
        >
            {isPending ? 'Reseteando...' : '⚠️ Resetear Sistema'}
        </button>
    );
}
