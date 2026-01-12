'use client';

import { addStock, removeStock, addMaintenance, removeMaintenance, deleteBikeType } from './actions';
import { useTransition } from 'react';

export function DeleteBikeTypeButton({ id, name }: { id: string, name: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            disabled={isPending}
            onClick={() => {
                if (confirm(`¿Estás seguro de que quieres eliminar el tipo de bicicleta "${name}"? Esta acción borrará todas las unidades asociadas.`)) {
                    startTransition(async () => {
                        const res = await deleteBikeType(id);
                        if (res?.error) alert(res.error);
                    });
                }
            }}
            className="p-2 rounded-xl bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition-all duration-200 group-hover:opacity-100 opacity-0"
            title="Eliminar tipo de bicicleta"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
        </button>
    );
}

export function AddStackButton({ type }: { type: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            disabled={isPending}
            onClick={() => startTransition(async () => { await addStock(type); })}
            className="w-8 h-8 rounded-lg bg-green-100 text-green-700 flex items-center justify-center font-bold hover:bg-green-200 transition-colors disabled:opacity-50"
        >
            {isPending ? '...' : '+'}
        </button>
    );
}

export function RemoveStackButton({ type, disabled }: { type: string, disabled: boolean }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            disabled={disabled || isPending}
            onClick={() => startTransition(async () => { await removeStock(type); })}
            className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center font-bold hover:bg-red-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
            {isPending ? '...' : '-'}
        </button>
    );
}

export function AddMaintenanceButton({ type }: { type: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            disabled={isPending}
            title="Poner en mantenimiento"
            onClick={() => startTransition(async () => {
                const res = await addMaintenance(type);
                if (res?.error) alert(res.error);
            })}
            className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold hover:bg-amber-200 transition-colors disabled:opacity-50"
        >
            {isPending ? '...' : '🔧'}
        </button>
    );
}

export function RemoveMaintenanceButton({ type, disabled }: { type: string, disabled: boolean }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            disabled={disabled || isPending}
            title="Quitar de mantenimiento"
            onClick={() => startTransition(async () => {
                const res = await removeMaintenance(type);
                if (res?.error) alert(res.error);
            })}
            className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold hover:bg-emerald-200 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
            {isPending ? '...' : '✅'}
        </button>
    );
}
