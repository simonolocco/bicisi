import { getReservations } from '@/lib/db';
import ReservationTable from './ReservationTable';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ReservationsPage() {
    const data = await getReservations();
    // Sort by newest
    const reservations = data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Gestión de Reservas</h2>
                <div className="text-xs text-slate-400 font-bold uppercase tracking-widest bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                    {reservations.length} total
                </div>
            </div>

            <ReservationTable reservations={reservations} />
        </div>
    );
}
