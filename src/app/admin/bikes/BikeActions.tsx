'use client';

import { deleteBike } from './actions';

export function DeleteBike({ id }: { id: string }) {
    return (
        <form action={async () => {
            await deleteBike(id);
        }} className="inline-block" onSubmit={(e) => {
            if (!confirm('¿Seguro quieres eliminar esta bici?')) {
                e.preventDefault();
            }
        }}>
            <button type="submit" className="text-sm font-medium text-red-600 hover:underline">
                Eliminar
            </button>
        </form>
    );
}

import { toggleStatus } from './actions';

export function ToggleStatus({ id, status }: { id: string, status: string }) {
    return (
        <form action={async () => {
            await toggleStatus(id);
        }} className="inline-block">
            <button type="submit" className="text-sm font-medium text-blue-600 hover:underline">
                {status === 'maintenance' ? 'Habilitar' : 'Mantenimiento'}
            </button>
        </form>
    );
}
