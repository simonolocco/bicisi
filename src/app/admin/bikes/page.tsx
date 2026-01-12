import { getBikes, getBikeTypes, getActiveReservations } from '@/lib/db';
import BikeTypeForm from './BikeTypeForm';
import { AddStackButton, RemoveStackButton, AddMaintenanceButton, RemoveMaintenanceButton, DeleteBikeTypeButton } from './StockButtons';
import { BikeIcon } from '@/components/BikeIcon';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function BikesPage() {
    // Fetch data in parallel
    const [bikes, bikeTypes, activeReservations] = await Promise.all([
        getBikes(),
        getBikeTypes(),
        getActiveReservations()
    ]);

    const summary = bikeTypes.map(type => {
        const typeBikes = bikes.filter(b => b.type === type.id);

        // Count rented bikes based on active reservations
        const rentedCount = activeReservations.reduce((acc, r) => {
            const bikeMatch = r.bikes.find(b => b.type === type.id);
            return acc + (bikeMatch?.quantity || 0);
        }, 0);

        return {
            ...type,
            total: typeBikes.length,
            available: typeBikes.filter(b => b.status === 'available').length,
            rented: rentedCount, // Use real reservation data
            maintenance: typeBikes.filter(b => b.status === 'maintenance').length,
        };
    });

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Inventario de Flota</h2>
                    <p className="text-slate-500 text-sm mt-1 font-medium italic">Gestión de disponibilidad y mantenimiento en tiempo real</p>
                </div>
                <BikeTypeForm />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {summary.map((item) => (
                    <div key={item.id} className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 flex flex-col hover:shadow-xl hover:border-blue-100 transition-all duration-300 group">
                        <div className="flex justify-between items-start mb-8">
                            <div className="flex items-center gap-5">
                                <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-600 border border-slate-100 shadow-sm group-hover:scale-110 transition-transform duration-300">
                                    <BikeIcon iconIdentifier={item.icon} size={32} />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 text-lg uppercase tracking-tight">{item.name}</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                                        <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-widest border border-blue-100">
                                            Total: {item.total}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <BikeTypeForm
                                    initialData={item}
                                    trigger={
                                        <button className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all duration-200">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                            </svg>
                                        </button>
                                    }
                                />
                                <DeleteBikeTypeButton id={item.id} name={item.name} />
                            </div>
                        </div>

                        <div className="space-y-4 flex-grow">
                            {/* Stock Available */}
                            <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100 group-hover:bg-white group-hover:border-slate-200 transition-colors">
                                <div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Disponibles</div>
                                    <div className="text-2xl font-black text-slate-900">{item.available}</div>
                                </div>
                                <div className="flex gap-2">
                                    <RemoveStackButton type={item.id} disabled={item.available === 0} />
                                    <AddStackButton type={item.id} />
                                </div>
                            </div>

                            {/* Maintenance Stock */}
                            <div className="flex justify-between items-center p-4 bg-amber-50/50 rounded-2xl border border-amber-100/50">
                                <div>
                                    <div className="text-[10px] font-black text-amber-600/70 uppercase tracking-widest mb-1">Mantenimiento</div>
                                    <div className="text-2xl font-black text-amber-700">{item.maintenance}</div>
                                </div>
                                <div className="flex gap-2">
                                    <RemoveMaintenanceButton type={item.id} disabled={item.maintenance === 0} />
                                    <AddMaintenanceButton type={item.id} />
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="bg-indigo-50/50 p-3 rounded-2xl border border-indigo-100/50 text-center">
                                    <div className="text-[9px] font-black text-indigo-500 uppercase tracking-tighter mb-1">En Uso</div>
                                    <div className="text-lg font-black text-indigo-700">{item.rented}</div>
                                </div>
                                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter mb-1">Operatividad</div>
                                    <div className="text-lg font-black text-slate-600">{Math.round(((item.total - item.maintenance) / (item.total || 1)) * 100)}%</div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-slate-900 rounded-[2rem] p-8 text-slate-400 border border-slate-800 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
                <div className="relative flex items-center gap-6">
                    <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-2xl border border-slate-700 shadow-inner">
                        🛠️
                    </div>
                    <div>
                        <h4 className="font-black text-white uppercase tracking-widest text-sm mb-1">Guía de Operaciones</h4>
                        <p className="text-xs leading-relaxed max-w-2xl font-medium opacity-80">
                            Use los controles para ajustar la flota. <span className="text-blue-400">🔧</span> mueve una unidad disponible a mantenimiento, reduciendo la oferta. <span className="text-emerald-400">✅</span> la devuelve a stock. El incremento de stock (+) crea nuevas unidades físicas en el sistema.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
