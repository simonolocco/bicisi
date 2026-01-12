'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns';
import { useTransition } from 'react';

export default function DateRangePicker() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const startStr = searchParams.get('start') || format(subDays(new Date(), 29), 'yyyy-MM-dd');
    const endStr = searchParams.get('end') || format(new Date(), 'yyyy-MM-dd');

    const updateRange = (start: Date, end: Date) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('start', format(start, 'yyyy-MM-dd'));
        params.set('end', format(end, 'yyyy-MM-dd'));
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const params = new URLSearchParams(searchParams.toString());
        params.set(name, value);
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    return (
        <div className="flex flex-col md:flex-row items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                    onClick={() => updateRange(startOfWeek(new Date(), { weekStartsOn: 0 }), endOfWeek(new Date(), { weekStartsOn: 0 }))}
                    className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 transition-colors rounded-lg hover:bg-white"
                >
                    Semana
                </button>
                <button
                    onClick={() => updateRange(startOfMonth(new Date()), endOfMonth(new Date()))}
                    className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 transition-colors rounded-lg hover:bg-white"
                >
                    Mes
                </button>
                <button
                    onClick={() => updateRange(subDays(new Date(), 29), new Date())}
                    className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 transition-colors rounded-lg hover:bg-white"
                >
                    30D
                </button>
            </div>

            <div className={`flex items-center gap-4 bg-slate-50 p-2 rounded-xl border border-slate-100 transition-opacity ${isPending ? 'opacity-50' : ''}`}>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Desde</span>
                    <input
                        type="date"
                        name="start"
                        value={startStr}
                        onChange={handleChange}
                        className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none"
                    />
                </div>
                <div className="border-r border-slate-200 h-6"></div>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hasta</span>
                    <input
                        type="date"
                        name="end"
                        value={endStr}
                        onChange={handleChange}
                        className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none"
                    />
                </div>
            </div>
        </div>
    );
}
