import { getBikes, getReservations, getReservationsByDateRange } from '@/lib/db';
import Link from 'next/link';
import { getDailyStats } from '@/lib/stats';
import AdminChart from '@/components/AdminChart';
import ClearDbButton from './ClearDbButton';

import { parseISO, isValid, format, subDays, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import DateRangePicker from './DateRangePicker';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminDashboard({ searchParams: searchParamsPromise }: { searchParams: Promise<{ start?: string; end?: string }> }) {
    const searchParams = await searchParamsPromise;

    // Determine Date Range for Chart
    const now = new Date();
    let endDate = now;
    if (searchParams?.end) {
        const d = parseISO(searchParams.end);
        if (isValid(d)) endDate = d;
    }

    let startDate = subDays(endDate, 29);
    if (searchParams?.start) {
        const d = parseISO(searchParams.start);
        if (isValid(d)) startDate = d;
    }

    // Fetch Data
    // We fetch ALL reservations for the "totals" (pending, confirmed)
    // We fetch SPECIFIC reservations for the chart to optimize? 
    // Actually, getting all reservations is needed for the global stats boxes (total, pending, confirmed).
    // Logic: 
    // Stats boxes: All time? Or current view?
    // Original code: `db.reservations.length` (ALL TIME).
    // So we fetch all.

    // Note: In a larger app, we would run count queries for the boxes and range query for the chart.
    // For now, to keep behavior identical and simplest migration: fetch all (or use separate count queries).

    // Let's use getReservations() (all) to be safe with existing stats logic. 
    // Optimisation: We could use supabase count queries for stats.
    // But `getDailyStats` needs actual objects.

    const [allReservations, bikes] = await Promise.all([
        getReservations(),
        getBikes()
    ]);


    const activeNow = allReservations.filter(r =>
        (r.status === 'CONFIRMED' || r.status === 'PENDING' || r.status === 'VERIFIED') &&
        new Date(r.startDate) <= now &&
        new Date(r.endDate) >= now
    );

    const bikesInUse = activeNow.reduce((acc, r) => {
        return acc + r.bikes.reduce((sum, b) => sum + (b.quantity || 0), 0);
    }, 0);

    const totalStock = bikes.filter(b => b.status !== 'maintenance').length;

    const stats = {
        totalReservations: allReservations.length,
        pending: allReservations.filter(r => r.status === 'PENDING').length,
        confirmed: allReservations.filter(r => r.status === 'CONFIRMED').length,
        bikes: bikes.length,
        available: Math.max(0, totalStock - bikesInUse),
    };

    const dailyStats = getDailyStats(allReservations, bikes, startDate, endDate);
    const totalIntervalEarnings = dailyStats.reduce((acc, curr) => acc + (curr.earnings || 0), 0);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Panel de Gestión</h2>
                    <p className="text-slate-500 text-sm font-medium italic">Visión general del sistema BICISI</p>
                </div>
                <ClearDbButton />
            </div>

            <div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border">
                        <div className="text-gray-500 text-sm font-medium">Reservas Totales</div>
                        <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalReservations}</div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-yellow-500">
                        <div className="text-gray-500 text-sm font-medium">Pendientes</div>
                        <div className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending}</div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-green-500">
                        <div className="text-gray-500 text-sm font-medium">Confirmadas</div>
                        <div className="text-3xl font-bold text-green-600 mt-2">{stats.confirmed}</div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border">
                        <div className="text-gray-500 text-sm font-medium">Bicicletas Disponibles</div>
                        <div className="text-3xl font-bold text-blue-600 mt-2">{stats.available} / {stats.bikes}</div>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-6">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <span>📈 Ganancias y Uso de Stock</span>
                            </h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                                Mostrando: {startDate ? format(startDate, 'PP', { locale: es }) : 'Últimos 30 días'}
                                {endDate ? ` - ${format(endDate, 'PP', { locale: es })}` : ' - Hoy'}
                            </p>
                        </div>
                        <div className="h-10 w-px bg-slate-100"></div>
                        <div className="bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-0.5">Total Periodo</span>
                            <span className="text-xl font-black text-emerald-700">${totalIntervalEarnings.toLocaleString()}</span>
                        </div>
                    </div>
                    <DateRangePicker />
                </div>
                {/* We need to pass Bike Types separately if AdminChart uses them. 
                    Wait, AdminChart props: `bikeTypes={db.bikeTypes}` in previous code.
                    Helper getDailyStats uses `bikes` (list of units), not Types?
                    Wait, `src/lib/stats.ts` signature: `getDailyStats(reservations, bikes, start, end)`.
                    AdminChart usage: `bikeTypes={db.bikeTypes}`.
                    I need to fetch bike types for the chart!
                */}
                <ChartWrapper dailyStats={dailyStats} />
            </div>

            <div>
                <h3 className="text-lg font-semibold mb-4">Acciones Rápidas</h3>
                <div className="flex gap-4">
                    <Link href="/admin/reservations" className="block p-4 bg-white border rounded hover:shadow-md transition">
                        Gestionar Reservas &rarr;
                    </Link>
                    <Link href="/admin/bikes" className="block p-4 bg-white border rounded hover:shadow-md transition">
                        Inventario &rarr;
                    </Link>
                </div>
            </div>
        </div>
    );
}

// Separate component to handle data fetching for bike types if needed, 
// or just fetch in main component.
// Fetching bike types in main component:
import { getBikeTypes } from '@/lib/db';

async function ChartWrapper({ dailyStats }: { dailyStats: any[] }) {
    const bikeTypes = await getBikeTypes();
    return <AdminChart data={dailyStats} bikeTypes={bikeTypes} />;
}
