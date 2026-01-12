import { supabase } from '@/lib/supabase';
import { updateReservationStatus, deleteReservation, updateReservationDates } from '../actions';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Reservation } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function ReservationDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const { data: raw, error } = await supabase
        .from('reservations')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !raw) {
        return <div className="p-8 text-red-500">Reserva no encontrada</div>;
    }

    // Map to App Interface
    const reservation: Reservation = {
        id: raw.id,
        createdAt: raw.created_at,
        mode: raw.mode,
        startDate: raw.start_date,
        endDate: raw.end_date,
        bikes: raw.bikes,
        extras: raw.extras,
        customer: raw.customer,
        total: raw.total,
        deposit: raw.deposit,
        status: raw.status
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Reserva #{reservation.id.slice(0, 8)}</h2>
                    <div className="text-gray-500 text-sm">Creada el {format(new Date(reservation.createdAt), 'PPpp', { locale: es })}</div>
                </div>
                <div className="flex gap-2">
                    {/* @ts-expect-error Server Action type mismatch */}
                    <form action={deleteReservation.bind(null, reservation.id)}>
                        <button className="bg-red-50 text-red-600 px-4 py-2 rounded font-bold hover:bg-red-100 border border-red-200">
                            Eliminar
                        </button>
                    </form>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Main Info */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-lg font-bold mb-4 border-b pb-2">Detalles del Alquiler</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-sm text-gray-500">Inicio</div>
                                <div className="font-medium">{format(new Date(reservation.startDate), 'PP p', { locale: es })}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-500">Fin</div>
                                <div className="font-medium">{format(new Date(reservation.endDate), 'PP p', { locale: es })}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-500">Modo</div>
                                <div className="font-medium">{reservation.mode}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-500">Estado</div>
                                <div className="font-bold">{reservation.status}</div>
                            </div>
                        </div>

                        <div className="mt-6">
                            <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Equipos y Extras</div>
                            <div className="space-y-2">
                                {reservation.bikes.map((b, i) => (
                                    <div key={i} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">{b.quantity}x</span>
                                            <span className="font-bold text-slate-700 capitalize">Bicicleta {b.type}</span>
                                        </div>
                                        {/* <span className="text-xs font-medium text-slate-400">${b.price.toLocaleString()} c/u</span> */}
                                    </div>
                                ))}
                                {reservation.extras && reservation.extras.length > 0 && reservation.extras.map((ex, i) => (
                                    <div key={`extra-${i}`} className="flex justify-between items-center bg-blue-50/30 p-3 rounded-xl border border-blue-100">
                                        <div className="flex items-center gap-3">
                                            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">{ex.quantity}x</span>
                                            <span className="font-bold text-blue-700 capitalize">{ex.extraId === 'chair' ? 'Sillita' : 'Remolque'}</span>
                                        </div>
                                        <span className="text-xs font-medium text-blue-400">${ex.price.toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-lg font-bold mb-4 border-b pb-2">Cliente</h3>
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Nombre:</span>
                                <span className="font-medium">{reservation.customer.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Teléfono:</span>
                                <span className="font-medium">{reservation.customer.phone || '-'}</span>
                            </div>
                            <div className="pt-4 mt-2 border-t">
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Logística</h4>
                                <div className="space-y-4">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex justify-between items-start">
                                        <div>
                                            <div className="text-[10px] font-black text-slate-400 uppercase">Retiro</div>
                                            <div className={`text-sm font-bold uppercase ${reservation.customer.pickupMethod === 'custom' ? 'text-indigo-600' : 'text-slate-600'}`}>
                                                {reservation.customer.pickupMethod || 'Sucursal'}
                                            </div>
                                        </div>
                                        {reservation.customer.pickupLocation && (
                                            <div className="max-w-[200px] text-right">
                                                <div className="text-[10px] font-black text-slate-400 uppercase">Dirección</div>
                                                <div className="text-xs font-medium text-slate-900 leading-tight">{reservation.customer.pickupLocation}</div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex justify-between items-start">
                                        <div>
                                            <div className="text-[10px] font-black text-slate-400 uppercase">Devolución</div>
                                            <div className={`text-sm font-bold uppercase ${reservation.customer.returnMethod === 'custom' ? 'text-indigo-600' : 'text-slate-600'}`}>
                                                {reservation.customer.returnMethod || 'Sucursal'}
                                            </div>
                                        </div>
                                        {reservation.customer.returnLocation && (
                                            <div className="max-w-[200px] text-right">
                                                <div className="text-[10px] font-black text-slate-400 uppercase">Dirección</div>
                                                <div className="text-xs font-medium text-slate-900 leading-tight">{reservation.customer.returnLocation}</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Legacy Fallback */}
                                    {!reservation.customer.pickupMethod && reservation.customer.location && (
                                        <div className="flex justify-between text-xs pt-2">
                                            <span className="text-yellow-600 font-bold uppercase">Legacy Location:</span>
                                            <span className="font-medium text-right max-w-[200px] italic">{reservation.customer.location}</span>
                                        </div>
                                    )}
                                    {/* Circuits */}
                                    {reservation.customer.circuits && reservation.customer.circuits.length > 0 && (
                                        <div className="pt-4 border-t">
                                            <div className="text-[10px] font-black text-slate-400 uppercase mb-2">Circuitos de Interés</div>
                                            <div className="flex flex-wrap gap-2">
                                                {reservation.customer.circuits.map((c, i) => (
                                                    <span key={i} className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-[10px] font-bold uppercase tracking-tighter">
                                                        {c}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {reservation.customer.dniUrl && reservation.customer.dniUrl !== 'placeholder' && (
                                <div className="mt-4">
                                    <div className="text-gray-500 mb-2">Foto DNI:</div>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={reservation.customer.dniUrl} alt="DNI" className="max-w-full h-auto rounded border" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar Actions */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-lg font-bold mb-4">Gestión</h3>

                        <div className="space-y-3">
                            {/* @ts-expect-error Server Action type mismatch */}
                            <form action={updateReservationStatus.bind(null, reservation.id, 'CONFIRMED')}>
                                <button disabled={reservation.status === 'CONFIRMED'} className="w-full bg-green-600 text-white p-3 rounded font-bold hover:bg-green-700 disabled:opacity-50">
                                    Confirmar Reserva
                                </button>
                            </form>

                            {/* @ts-ignore */}
                            <form action={updateReservationStatus.bind(null, reservation.id, 'PENDING')}>
                                <button disabled={reservation.status === 'PENDING'} className="w-full bg-yellow-500 text-white p-3 rounded font-bold hover:bg-yellow-600 disabled:opacity-50">
                                    Marcar Pendiente
                                </button>
                            </form>

                            {/* <button className="w-full bg-blue-600 text-white p-3 rounded font-bold hover:bg-blue-700">
                                Enviar Recordatorio
                            </button> */}
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-lg font-bold mb-4">Pagos</h3>
                        <div className="flex justify-between items-end mb-2">
                            <span className="text-gray-600">Total</span>
                            <span className="text-xl font-bold">${reservation.total.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-end mb-4">
                            <span className="text-gray-600">Seña (50%)</span>
                            <span className="text-lg font-bold text-gray-800">${reservation.deposit.toLocaleString()}</span>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg shadow">
                        <h3 className="text-lg font-bold mb-4">Modificar Duración</h3>
                        {/* @ts-ignore */}
                        <form action={async (formData: FormData) => {
                            'use server';
                            const startStr = `${formData.get('startDate')}T${formData.get('startTime')}`;
                            const endStr = `${formData.get('endDate')}T${formData.get('endTime')}`;
                            await updateReservationDates(reservation.id, startStr, endStr);
                        }} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Inicio</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <input name="startDate" type="date" defaultValue={reservation.startDate.split('T')[0]} className="text-sm p-2 border rounded w-full" required />
                                    <input name="startTime" type="time" defaultValue={reservation.startDate.split('T')[1].substr(0, 5)} className="text-sm p-2 border rounded w-full" required />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Fin</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <input name="endDate" type="date" defaultValue={reservation.endDate.split('T')[0]} className="text-sm p-2 border rounded w-full" required />
                                    <input name="endTime" type="time" defaultValue={reservation.endDate.split('T')[1].substr(0, 5)} className="text-sm p-2 border rounded w-full" required />
                                </div>
                            </div>
                            <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded font-bold hover:bg-blue-700">
                                Guardar Cambios
                            </button>
                            <p className="text-[10px] text-gray-400 text-center italic">Esto recalculará el precio total automáticamente.</p>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
