'use client';

import { useState, useTransition } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { deleteReservations } from './actions';
import { Reservation } from '@/lib/db';

export default function ReservationTable({ reservations }: { reservations: Reservation[] }) {
    const [selected, setSelected] = useState<string[]>([]);
    const [isPending, startTransition] = useTransition();

    const toggleSelect = (id: string) => {
        setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const toggleAll = () => {
        if (selected.length === reservations.length) setSelected([]);
        else setSelected(reservations.map(r => r.id));
    };

    const handleDelete = async () => {
        if (!confirm(`¿Eliminar ${selected.length} reservas? (Esto las marcará nuevamente como disponibles)`)) return;

        startTransition(async () => {
            const res = await deleteReservations(selected);
            if (res.success) setSelected([]);
            else alert(res.error);
        });
    };

    return (
        <div className="bg-white rounded-lg shadow overflow-hidden">
            {selected.length > 0 && (
                <div className="p-4 bg-red-50 border-b flex justify-between items-center animate-in fade-in slide-in-from-top-4">
                    <span className="text-red-700 font-bold">{selected.length} seleccionadas</span>
                    <button
                        disabled={isPending}
                        onClick={handleDelete}
                        className="px-3 py-1 bg-red-600 text-white rounded text-sm font-bold hover:bg-red-700 transition disabled:opacity-50"
                    >
                        {isPending ? 'Eliminando...' : 'Eliminar Seleccionadas'}
                    </button>
                </div>
            )}
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="p-4 w-10">
                                <input
                                    type="checkbox"
                                    checked={selected.length === reservations.length && reservations.length > 0}
                                    onChange={toggleAll}
                                    className="rounded border-gray-300"
                                />
                            </th>
                            <th className="p-4">ID</th>
                            <th className="p-4">Cliente</th>
                            <th className="p-4">Fechas</th>
                            <th className="p-4">Bicis</th>
                            <th className="p-4">Logística</th>
                            <th className="p-4">Total</th>
                            <th className="p-4">Estado</th>
                            <th className="p-4">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y text-slate-700">
                        {reservations.map((res) => (
                            <tr key={res.id} className={`hover:bg-gray-50 transition-colors ${selected.includes(res.id) ? 'bg-red-50/30' : ''}`}>
                                <td className="p-4">
                                    <input
                                        type="checkbox"
                                        checked={selected.includes(res.id)}
                                        onChange={() => toggleSelect(res.id)}
                                        className="rounded border-gray-300"
                                    />
                                </td>
                                <td className="p-4 font-mono text-xs text-gray-500">{res.id}</td>
                                <td className="p-4">
                                    <div className="font-bold">{res.customer.name}</div>
                                    <div className="text-xs text-gray-500">{res.customer.phone}</div>
                                </td>
                                <td className="p-4 text-sm">
                                    <div>Desde: {format(new Date(res.startDate), 'PP p', { locale: es })}</div>
                                    <div>Hasta: {format(new Date(res.endDate), 'PP p', { locale: es })}</div>
                                </td>
                                <td className="p-4">
                                    <div className="flex flex-wrap gap-1">
                                        {res.bikes.map((b, i) => (
                                            <div key={`bike-${i}`} className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 uppercase tracking-tighter">
                                                {b.quantity}x {b.type}
                                            </div>
                                        ))}
                                        {res.extras && res.extras.length > 0 && res.extras.map((ex, i) => (
                                            <div key={`extra-${i}`} className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded border border-blue-200 uppercase tracking-tighter">
                                                {ex.quantity}x {ex.extraId === 'chair' ? 'Si' : 'Re'}
                                            </div>
                                        ))}
                                    </div>
                                </td>
                                <td className="p-4">
                                    <div className="space-y-1">
                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Retiro</div>
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${res.customer.pickupMethod === 'custom' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                            {res.customer.pickupMethod || 'sucursal'}
                                        </span>
                                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter pt-1">Devolución</div>
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase ${res.customer.returnMethod === 'custom' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                            {res.customer.returnMethod || 'sucursal'}
                                        </span>
                                    </div>
                                </td>
                                <td className="p-4 font-black">
                                    ${res.total.toLocaleString()}
                                </td>
                                <td className="p-4">
                                    <StatusBadge status={res.status} />
                                </td>
                                <td className="p-4">
                                    <Link href={`/admin/reservations/${res.id}`} className="text-blue-600 hover:text-blue-800 text-sm font-black underline underline-offset-4">
                                        DETALLES
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        {reservations.length === 0 && (
                            <tr>
                                <td colSpan={9} className="p-12 text-center text-gray-400 italic">No hay reservas registradas.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
        CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        VERIFIED: 'bg-sky-100 text-sky-800 border-sky-200',
    };
    return <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
}
