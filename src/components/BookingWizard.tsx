'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { calculateTotal } from '@/lib/pricing';
import AddressAutocomplete from './AddressAutocomplete';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { BikeType, Reservation } from '@/lib/db';
import { BikeIcon } from './BikeIcon';

// Generate Time Slots (08:00 to 19:00)
const TIME_SLOTS: string[] = [];
for (let i = 8; i <= 19; i++) {
    const hour = i.toString().padStart(2, '0');
    TIME_SLOTS.push(`${hour}:00`);
}

export default function BookingWizard() {
    const [step, setStep] = useState(1);
    const [reservationId, setReservationId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [dateError, setDateError] = useState('');

    // Dynamic Bike Types
    const [bikeTypes, setBikeTypes] = useState<BikeType[]>([]);

    // State
    const [dates, setDates] = useState({ start: '', end: '' });

    // UI Local State for split inputs
    const [startDate, setStartDate] = useState('');
    const [startTime, setStartTime] = useState('09:00');
    const [endDate, setEndDate] = useState('');
    const [endTime, setEndTime] = useState('18:00');

    // Hourly Availability State
    const [dailyStock, setDailyStock] = useState<Record<string, number> | null>(null);
    const [dailyStockLoading, setDailyStockLoading] = useState(false);

    const [mode, setMode] = useState<'FULL' | 'ECO'>('ECO');

    const [availability, setAvailability] = useState<Record<string, number> | null>(null);

    const [cart, setCart] = useState<Record<string, number>>({
        chair: 0,
        trailer: 0
    });

    const [paymentMethod, setPaymentMethod] = useState<'efectivo' | 'transferencia' | ''>('');
    const [pickupMethod, setPickupMethod] = useState<'sucursal' | 'custom' | ''>('');
    const [returnMethod, setReturnMethod] = useState<'sucursal' | 'custom' | ''>('');


    useEffect(() => {
        async function fetchTypes() {
            const res = await fetch('/api/bike-types');
            const data = await res.json();
            if (Array.isArray(data)) setBikeTypes(data);
        }
        fetchTypes();
    }, []);

    const [customer, setCustomer] = useState({
        name: '',
        phone: '',
        location: '', // Legacy/Main delivery location
        pickupLocation: '',
        returnLocation: '',
        dniUrl: 'placeholder'
    });

    const compressImage = (file: File): Promise<string> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_WIDTH = 800;
                    let width = img.width;
                    let height = img.height;

                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx?.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', 0.6));
                };
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(file);
        });
    };

    const [circuits, setCircuits] = useState<string[]>([]);
    const CIRCUIT_OPTIONS = ['Verde (Principiante)', 'Azul (Intermedio)', 'Amarillo (Avanzado)', 'Rojo (Experto)'];

    // Fetch Daily Stock when Start Date changes
    useEffect(() => {
        if (startDate && startDate.length === 10) {
            fetchDailyStock(startDate);
        } else {
            setDailyStock(null);
        }
    }, [startDate]);

    async function fetchDailyStock(date: string) {
        setDailyStockLoading(true);
        try {
            const res = await fetch(`/api/availability/daily?date=${date}`);
            const data = await res.json();
            setDailyStock(data);
        } catch (e) {
            console.error("Error fetching daily stock", e);
        } finally {
            setDailyStockLoading(false);
        }
    }

    // Update main 'dates' state when UI inputs change
    useEffect(() => {
        // Only update if both date and time are present
        if (startDate && startTime) {
            setDates(prev => ({ ...prev, start: `${startDate}T${startTime}` }));
        } else {
            setDates(prev => ({ ...prev, start: '' }));
        }

        if (endDate && endTime) {
            setDates(prev => ({ ...prev, end: `${endDate}T${endTime}` }));
        } else {
            setDates(prev => ({ ...prev, end: '' }));
        }
    }, [startDate, startTime, endDate, endTime]);

    useEffect(() => {
        if (dates.start && dates.end && !validateDates(dates.start, dates.end)) {
            // Error already set by validateDates
        } else if (dates.start && dates.end && step === 3) {
            fetchAvailability();
        }
    }, [dates, step]);

    const validateDates = (start: string, end: string) => {
        if (!start || !end) return true;

        const now = new Date();
        const s = new Date(start);
        const e = new Date(end);

        // Basic sanity check to prevent Invalid Date errors
        if (isNaN(s.getTime()) || isNaN(e.getTime())) return false;

        let msg = '';
        if (s < now) {
            msg = 'La fecha de inicio no puede ser en el pasado.';
        } else if (e <= s) {
            msg = 'La fecha de devolución debe ser posterior al retiro.';
        }

        setDateError(msg);
        return msg === '';
    };

    async function fetchAvailability() {
        if (dateError || !dates.start || !dates.end) return;

        setLoading(true);
        try {
            const res = await fetch(`/api/availability?start=${dates.start}&end=${dates.end}`);
            const data = await res.json();
            setAvailability(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    const handleNext = () => {
        if (step === 1) {
            if (!validateDates(dates.start, dates.end)) return;
        }
        if (step === 2) {
            fetchAvailability();
        }
        setStep(s => s + 1);
    };

    const handleBack = () => setStep(s => s - 1);

    const days = (dates.start && dates.end && !dateError)
        ? Math.max(1, Math.ceil((new Date(dates.end).getTime() - new Date(dates.start).getTime()) / (1000 * 60 * 60 * 24)))
        : 0;

    const items = bikeTypes.map(type => ({
        type: type.id,
        count: cart[type.id] || 0
    }));
    const totals = calculateTotal(dates.start, dates.end, mode, items, { chair: cart.chair, trailer: cart.trailer }, bikeTypes, { pickup: pickupMethod, return: returnMethod });

    async function handleSubmit(paymentStatus: Reservation['status']) {
        setLoading(true);
        try {
            const payload = {
                startDate: dates.start,
                endDate: dates.end,
                mode,
                items: items.filter(i => i.count > 0),
                extras: { chair: cart.chair, trailer: cart.trailer },
                customer: {
                    ...customer,
                    circuits,
                    pickupMethod,
                    returnMethod
                },
                status: (paymentMethod === 'transferencia' ? 'VERIFIED' : 'PENDING') as Reservation['status']
            };

            const res = await fetch('/api/reservation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const json = await res.json();

            if (!res.ok) throw new Error(json.error || 'Failed');

            setReservationId(json.reservation.id);
            setStep(6); // Success Step

        } catch (e: unknown) {
            setError((e as Error).message);
        } finally {
            setLoading(false);
        }
    }

    const toggleCircuit = (c: string) => {
        setCircuits(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
    };

    const getStepLabel = (s: number) => {
        switch (s) {
            case 1: return 'Inicio';
            case 2: return 'Logística';
            case 3: return 'Equipos';
            case 4: return 'Datos';
            case 5: return 'Resumen';
            case 6: return '¡Listo!';
            default: return '';
        }
    };

    const isPhoneValid = (phone: string) => {
        return /^\+?[0-9]{7,15}$/.test(phone.replace(/\s/g, ''));
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 font-sans text-slate-800">
            <div className="max-w-5xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px] mb-8">

                {/* Sidebar */}
                <div className="bg-slate-900 text-white p-8 md:w-1/3 flex flex-col justify-between relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-8">
                            <div className="h-8 w-8 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/50">
                                <span className="font-bold text-xl">B</span>
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight">BICISI Reservas</h1>
                        </div>

                        <div className="space-y-6">
                            {[1, 2, 3, 4, 5].map((s) => (
                                <div key={s} className={`flex items-center gap-4 transition-all duration-300 ${step === s ? 'text-white translate-x-2' : 'text-slate-500'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${step === s ? 'border-blue-500 bg-blue-500 text-white shadow-lg shadow-blue-500/40' : step > s || step === 6 ? 'border-green-500 bg-green-500 text-white' : 'border-slate-700 text-slate-500'}`}>
                                        {step > s || step === 6 ? '✓' : s}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className={`text-xs font-semibold uppercase tracking-wider ${step === s ? 'text-blue-400' : 'text-slate-600'}`}>PASO {s}</span>
                                        <span className={`font-bold text-lg leading-none transition-colors ${step === s ? 'text-white' : 'text-slate-400'}`}>{getStepLabel(s)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-600 rounded-full blur-3xl opacity-20 pointer-events-none"></div>

                    <div className="relative z-10 text-xs text-slate-400 mt-12">
                        ¿Necesitas ayuda? <a href="#" className="underline text-blue-400 hover:text-blue-300">Contactar Soporte</a>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 p-8 md:p-12 overflow-y-auto relative bg-white">
                    {error && <div className="absolute top-4 right-4 left-4 bg-red-50 text-red-600 px-4 py-3 rounded-xl shadow-sm z-50">⚠️ {error}</div>}

                    {step === 1 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 mb-2">Comencemos</h2>
                                <p className="text-slate-500">Define fechas y método de pago (La seña es del 50%).</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-sm font-bold text-slate-700">Fecha de Retiro</label>
                                    <div className="grid grid-cols-[3fr,2fr] gap-3">
                                        <input
                                            type="date"
                                            className="w-full h-[52px] px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                                            value={startDate}
                                            onChange={e => setStartDate(e.target.value)}
                                        />
                                        <select
                                            className="w-full h-[52px] px-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                                            value={startTime}
                                            onChange={e => setStartTime(e.target.value)}
                                        >
                                            {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-sm font-bold text-slate-700">Fecha de Devolución</label>
                                    <div className="grid grid-cols-[3fr,2fr] gap-3">
                                        <input
                                            type="date"
                                            className="w-full h-[52px] px-4 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                                            value={endDate}
                                            onChange={e => setEndDate(e.target.value)}
                                        />
                                        <select
                                            className="w-full h-[52px] px-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
                                            value={endTime}
                                            onChange={e => setEndTime(e.target.value)}
                                        >
                                            {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t">
                                <label className="text-sm font-bold text-slate-700">Método para abonar la Seña</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <button
                                        onClick={() => { setPaymentMethod('efectivo'); setPickupMethod('sucursal'); setReturnMethod('sucursal'); }}
                                        className={`p-6 border-2 rounded-2xl transition-all ${paymentMethod === 'efectivo' ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600' : 'border-slate-100 bg-white'}`}
                                    >
                                        <div className="text-2xl mb-1">💵</div>
                                        <div className="font-bold text-lg">Efectivo</div>
                                        <p className="text-xs text-slate-500">Pagas al retirar (Solo en sucursal)</p>
                                    </button>
                                    <button
                                        onClick={() => setPaymentMethod('transferencia')}
                                        className={`p-6 border-2 rounded-2xl transition-all ${paymentMethod === 'transferencia' ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600' : 'border-slate-100 bg-white'}`}
                                    >
                                        <div className="text-2xl mb-1">💳</div>
                                        <div className="font-bold text-lg">Transferencia / Virtual</div>
                                        <p className="text-xs text-slate-500">Confirmación inmediata (Permite envío)</p>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-sm font-bold text-slate-700">Modo de Servicio</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div onClick={() => setMode('ECO')} className={`cursor-pointer p-4 border-2 rounded-xl transition-all opacity-80 ${mode === 'ECO' ? 'border-green-600 bg-green-50 shadow-sm' : 'border-slate-100'}`}>
                                        <span className="font-bold">Eco</span>
                                        <p className="text-[10px] text-slate-500">Básico e ideal para recorridos cortos.</p>
                                    </div>
                                    <div onClick={() => setMode('FULL')} className={`cursor-pointer p-4 border-2 rounded-xl transition-all opacity-80 ${mode === 'FULL' ? 'border-indigo-600 bg-indigo-50 shadow-sm' : 'border-slate-100'}`}>
                                        <span className="font-bold">Full</span>
                                        <p className="text-[10px] text-slate-500">Premium. Incluye asistencia técnica.</p>
                                    </div>
                                </div>
                            </div>

                            {dateError && <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold border border-red-100">⚠️ {dateError}</div>}

                            <button
                                disabled={!startDate || !endDate || !paymentMethod || !!dateError}
                                onClick={handleNext}
                                className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold shadow-lg transition-all disabled:opacity-50"
                            >
                                Siguiente →
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 mb-2">Logística</h2>
                                <p className="text-slate-500 text-sm">Define dónde retirarás y dónde devolverás las bicicletas.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Pickup Selection */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">Retiro (Pickup)</h3>
                                    <div className="grid grid-cols-1 gap-3">
                                        <button
                                            onClick={() => setPickupMethod('sucursal')}
                                            className={`p-4 border-2 rounded-2xl flex items-center gap-3 transition-all ${pickupMethod === 'sucursal' ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                                        >
                                            <div className="text-xl">🏪</div>
                                            <div className="text-left">
                                                <div className="font-bold text-slate-800 leading-none mb-1">Sucursal</div>
                                                <p className="text-[10px] text-slate-500">Sin costo adicional.</p>
                                            </div>
                                        </button>
                                        <button
                                            disabled={paymentMethod === 'efectivo'}
                                            onClick={() => setPickupMethod('custom')}
                                            className={`p-4 border-2 rounded-2xl flex items-center gap-3 transition-all ${pickupMethod === 'custom' ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600' : paymentMethod === 'efectivo' ? 'opacity-40 cursor-not-allowed border-slate-50' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                                        >
                                            <div className="text-xl">🏠</div>
                                            <div className="text-left">
                                                <div className="font-bold text-slate-800 leading-none mb-1">Personalizada</div>
                                                <p className="text-[10px] text-slate-500">
                                                    {paymentMethod === 'efectivo' ? 'No disponible p/ efectivo.' : 'Entrega a domicilio/hotel.'}
                                                </p>
                                            </div>
                                        </button>
                                    </div>
                                    {pickupMethod === 'custom' && (
                                        <div className="animate-in fade-in slide-in-from-top-2">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Dirección de Retiro</label>
                                            <AddressAutocomplete value={customer.pickupLocation} onChange={v => setCustomer(c => ({ ...c, pickupLocation: v }))} />
                                        </div>
                                    )}
                                </div>

                                {/* Return Selection */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">Reentrega (Return)</h3>
                                    <div className="grid grid-cols-1 gap-3">
                                        <button
                                            onClick={() => setReturnMethod('sucursal')}
                                            className={`p-4 border-2 rounded-2xl flex items-center gap-3 transition-all ${returnMethod === 'sucursal' ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                                        >
                                            <div className="text-xl">🏪</div>
                                            <div className="text-left">
                                                <div className="font-bold text-slate-800 leading-none mb-1">Sucursal</div>
                                                <p className="text-[10px] text-slate-500">Sin costo adicional.</p>
                                            </div>
                                        </button>
                                        <button
                                            disabled={paymentMethod === 'efectivo'}
                                            onClick={() => setReturnMethod('custom')}
                                            className={`p-4 border-2 rounded-2xl flex items-center gap-3 transition-all ${returnMethod === 'custom' ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600' : paymentMethod === 'efectivo' ? 'opacity-40 cursor-not-allowed border-slate-50' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                                        >
                                            <div className="text-xl">🏠</div>
                                            <div className="text-left">
                                                <div className="font-bold text-slate-800 leading-none mb-1">Personalizada</div>
                                                <p className="text-[10px] text-slate-500">
                                                    {paymentMethod === 'efectivo' ? 'No disponible p/ efectivo.' : 'Retiro a domicilio/hotel.'}
                                                </p>
                                            </div>
                                        </button>
                                    </div>
                                    {returnMethod === 'custom' && (
                                        <div className="animate-in fade-in slide-in-from-top-2">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Dirección de Devolución</label>
                                            <AddressAutocomplete value={customer.returnLocation} onChange={v => setCustomer(c => ({ ...c, returnLocation: v }))} />
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-between pt-8 border-t">
                                <button onClick={handleBack} className="text-slate-500 font-bold hover:text-slate-800">← Atrás</button>
                                <button
                                    disabled={!pickupMethod || !returnMethod || (pickupMethod === 'custom' && !customer.pickupLocation) || (returnMethod === 'custom' && !customer.returnLocation)}
                                    onClick={handleNext}
                                    className="bg-slate-900 text-white px-10 py-4 rounded-xl font-bold shadow-lg disabled:opacity-50"
                                >
                                    Elegir Equipos →
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 mb-2">Equipos</h2>
                                <p className="text-slate-500">Disponibilidad para tus fechas.</p>
                            </div>

                            <div className="grid gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {bikeTypes.map((type) => {
                                    const avail = availability?.[type.id] ?? 0;
                                    const count = cart[type.id] || 0;
                                    return (
                                        <div key={type.id} className={`flex items-center justify-between p-4 border rounded-xl ${count > 0 ? 'border-blue-500 bg-blue-50/10' : 'border-slate-100 bg-white'}`}>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600">
                                                    <BikeIcon iconIdentifier={type.icon} size={28} />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900">{type.name}</div>
                                                    <div className="text-xs text-blue-600 font-bold">
                                                        ${type.prices.hourly.toLocaleString()} / hr — ${type.prices.daily.toLocaleString()} / día
                                                    </div>
                                                    <div className="text-[10px] text-slate-400">Stock: {loading ? '...' : avail}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <button className="w-8 h-8 flex items-center justify-center rounded-lg border font-bold" onClick={() => setCart(c => ({ ...c, [type.id]: Math.max(0, count - 1) }))}>−</button>
                                                <span className="font-bold text-slate-900">{count}</span>
                                                <button className="w-8 h-8 bg-slate-900 text-white rounded-lg flex items-center justify-center font-bold" disabled={count >= avail} onClick={() => setCart(c => ({ ...c, [type.id]: count + 1 }))}>+</button>
                                            </div>
                                        </div>
                                    );
                                })}

                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    <div className="p-3 border rounded-xl flex justify-between items-center bg-white">
                                        <span className="text-sm font-bold">👶 Sillita</span>
                                        <div className="flex items-center gap-2">
                                            <button className="text-xs text-slate-400" onClick={() => setCart(c => ({ ...c, chair: Math.max(0, c.chair - 1) }))}>−</button>
                                            <span className="font-bold text-sm">{cart.chair}</span>
                                            <button className="text-xs" onClick={() => setCart(c => ({ ...c, chair: c.chair + 1 }))}>+</button>
                                        </div>
                                    </div>
                                    <div className="p-3 border rounded-xl flex justify-between items-center bg-white">
                                        <span className="text-sm font-bold">🛒 Remolque</span>
                                        <div className="flex items-center gap-2">
                                            <button className="text-xs text-slate-400" onClick={() => setCart(c => ({ ...c, trailer: Math.max(0, c.trailer - 1) }))}>−</button>
                                            <span className="font-bold text-sm">{cart.trailer}</span>
                                            <button className="text-xs" onClick={() => setCart(c => ({ ...c, trailer: c.trailer + 1 }))}>+</button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-8 border-t">
                                <button onClick={handleBack} className="text-slate-500 font-bold hover:text-slate-800">← Atrás</button>
                                <button disabled={items.reduce((a, b) => a + b.count, 0) === 0} onClick={handleNext} className="bg-slate-900 text-white px-10 py-4 rounded-xl font-bold shadow-lg">Continuar →</button>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 mb-2">Tus Datos</h2>
                                <p className="text-slate-500">Información de contacto.</p>
                            </div>
                            <div className="space-y-4">
                                <div><label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Nombre</label><input type="text" className="w-full p-4 bg-slate-50 border rounded-xl outline-none font-bold" value={customer.name} onChange={e => setCustomer(c => ({ ...c, name: e.target.value }))} placeholder="Nombre completo" /></div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">WhatsApp</label>
                                        <input
                                            type="tel"
                                            className={`w-full p-4 bg-slate-50 border rounded-xl outline-none font-bold ${customer.phone && !isPhoneValid(customer.phone) ? 'border-red-500' : ''}`}
                                            value={customer.phone}
                                            onChange={e => setCustomer(c => ({ ...c, phone: e.target.value }))}
                                            placeholder="+54 9..."
                                        />
                                        {customer.phone && !isPhoneValid(customer.phone) && (
                                            <p className="text-[10px] text-red-500 font-bold mt-1">Formato de teléfono inválido.</p>
                                        )}
                                    </div>
                                    <div><label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Documento (DNI/Pasaporte)</label>
                                        <div className="border border-dashed p-4 rounded-xl relative flex items-center justify-center bg-slate-50 min-h-[52px]">
                                            <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={async e => {
                                                if (e.target.files?.[0]) {
                                                    const compressed = await compressImage(e.target.files[0]);
                                                    setCustomer(c => ({ ...c, dniUrl: compressed }));
                                                }
                                            }} />
                                            <span className={`text-xs font-bold ${customer.dniUrl !== 'placeholder' ? 'text-green-600' : 'text-slate-400'}`}>
                                                {customer.dniUrl !== 'placeholder' ? '✅ Cargado' : 'Click para subir'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div><label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Circuitos de Interés</label><div className="grid grid-cols-2 gap-2">{CIRCUIT_OPTIONS.map(c => <label key={c} className={`p-2 border rounded-lg flex items-center gap-2 cursor-pointer transition-all ${circuits.includes(c) ? 'bg-blue-50 border-blue-200' : 'border-slate-100'}`}><input type="checkbox" className="hidden" checked={circuits.includes(c)} onChange={() => toggleCircuit(c)} /> <span className="text-[10px] font-bold text-slate-600">{c}</span></label>)}</div></div>
                            </div>
                            <div className="flex justify-between pt-8 border-t">
                                <button onClick={handleBack} className="text-slate-500 font-bold hover:text-slate-800">← Atrás</button>
                                <button
                                    disabled={!customer.name || !customer.phone || !isPhoneValid(customer.phone) || customer.dniUrl === 'placeholder'}
                                    onClick={handleNext}
                                    className="bg-slate-900 text-white px-10 py-4 rounded-xl font-bold shadow-lg disabled:opacity-50"
                                >
                                    Siguiente →
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 mb-2">Resumen</h2>
                                <p className="text-slate-500">Verifica los detalles de tu aventura.</p>
                            </div>

                            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-4">
                                <div className="space-y-2">
                                    <div className="text-xs font-black uppercase text-slate-400 tracking-widest">Detalle</div>
                                    <div className="space-y-1">
                                        {items.map(i => {
                                            if (i.count === 0) return null;
                                            const type = bikeTypes.find(t => t.id === i.type);
                                            return (
                                                <div key={i.type} className="flex justify-between font-bold text-sm text-slate-800">
                                                    <span>{i.count}x {type?.name || i.type}</span>
                                                    <span>${((totals.breakdown.durationHours <= 3 ? (type?.prices.hourly || 0) * Math.ceil(totals.breakdown.durationHours) : (type?.prices.daily || 0) * totals.breakdown.durationDays) * i.count).toLocaleString()}</span>
                                                </div>
                                            );
                                        })}
                                        {cart.chair > 0 && <div className="flex justify-between font-bold text-sm text-blue-600"><span>Extra: Sillita</span><span>+ ${totals.breakdown.extrasTotal.toLocaleString()}</span></div>}
                                        {(pickupMethod === 'custom' || returnMethod === 'custom') && <div className="flex justify-between font-bold text-sm text-indigo-600"><span>Logística Personalizada</span><span>+ $10.000</span></div>}
                                    </div>
                                </div>

                                <div className="pt-4 border-t space-y-4">
                                    <div className="flex justify-between items-center px-4 py-3 bg-white border rounded-2xl">
                                        <div className="text-xs font-bold text-slate-500">Pago: <span className="text-slate-900 uppercase">{paymentMethod}</span></div>
                                        <div className="text-[10px] font-bold text-slate-500">
                                            Logística: <br />
                                            Retiro: <span className="text-slate-900 uppercase">{pickupMethod === 'sucursal' ? 'Sucursal' : 'Personalizada'}</span><br />
                                            Devolución: <span className="text-slate-900 uppercase">{returnMethod === 'sucursal' ? 'Sucursal' : 'Personalizada'}</span>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-end">
                                        <span className="text-lg font-bold text-slate-600">Total a pagar</span>
                                        <span className="text-3xl font-black text-slate-900">${totals.total.toLocaleString()}</span>
                                    </div>

                                    <div className="bg-blue-600 p-5 rounded-2xl flex justify-between items-center text-white shadow-xl shadow-blue-200">
                                        <div>
                                            <div className="text-[10px] font-black uppercase opacity-80 tracking-widest">Seña 50% requerida</div>
                                            <div className="text-xs font-bold opacity-90">{paymentMethod === 'efectivo' ? 'Abonas al retirar' : 'Confirmación inmediata'}</div>
                                        </div>
                                        <div className="text-3xl font-black">${totals.deposit.toLocaleString()}</div>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => handleSubmit(paymentMethod === 'transferencia' ? 'VERIFIED' : 'PENDING')}
                                disabled={loading}
                                className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-3"
                            >
                                {loading ? 'Reservando...' : 'Confirmar Reserva 🚲'}
                            </button>

                            {paymentMethod === 'transferencia' && (
                                <div className="mt-4 p-4 bg-slate-900 border border-slate-700 rounded-2xl text-center space-y-3 shadow-inner">
                                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Módulo de Pago Virtual</div>
                                    <div className="py-8 bg-slate-800/50 rounded-xl border border-slate-700/50 border-dashed animate-pulse flex flex-col items-center justify-center gap-2">
                                        <div className="text-2xl opacity-50">💳</div>
                                        <div className="text-slate-500 text-xs font-bold uppercase tracking-widest">Próximamente</div>
                                    </div>
                                    <p className="text-[9px] text-slate-600 leading-tight">Esta es una simulación de la pasarela de pago. <br /> Aquí se integrará Stripe / MercadoPago.</p>
                                </div>
                            )}

                            <button onClick={handleBack} className="w-full text-center text-slate-400 text-xs font-bold hover:text-slate-600">← Corregir información</button>
                        </div>
                    )}

                    {step === 6 && (
                        <div className="flex flex-col items-center justify-center space-y-8 animate-in zoom-in-95 duration-700 text-center py-6">
                            <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center text-white text-5xl shadow-[0_0_50px_rgba(34,197,94,0.3)] animate-bounce-short">
                                ✓
                            </div>

                            <div className="space-y-2">
                                <h2 className="text-4xl font-black text-slate-900 tracking-tight">¡Confirmado!</h2>
                                <p className="text-slate-500 font-medium max-w-sm">
                                    Gracias por confiar en <span className="text-blue-600 font-bold">BICISI</span>. Tu aventura comienza pronto.
                                </p>
                            </div>

                            <div className="w-full max-w-sm bg-white border border-slate-100 rounded-[3rem] p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"></div>

                                <div className="space-y-6 relative">
                                    <div>
                                        <div className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] mb-3">ID de Reserva</div>
                                        <div className="text-6xl font-black text-slate-900 tracking-tighter tabular-nums selection:bg-blue-100">{reservationId.slice(0, 8).toUpperCase()}</div>
                                    </div>

                                    <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent w-full"></div>

                                    <div className="grid grid-cols-2 gap-4 text-left">
                                        <div>
                                            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pasajero</div>
                                            <div className="font-black text-slate-800 text-sm truncate">{customer.name}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fecha</div>
                                            <div className="font-black text-slate-800 text-sm">{startDate}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4 w-full max-w-sm">
                                <button
                                    onClick={() => {
                                        const canvas = document.createElement('canvas');
                                        canvas.width = 1200;
                                        canvas.height = 1200;
                                        const ctx = canvas.getContext('2d');
                                        if (ctx) {
                                            // Rich Background
                                            const grad = ctx.createLinearGradient(0, 0, 1200, 1200);
                                            grad.addColorStop(0, '#0f172a');
                                            grad.addColorStop(1, '#1e293b');
                                            ctx.fillStyle = grad;
                                            ctx.fillRect(0, 0, 1200, 1200);

                                            // Decorative circles
                                            ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
                                            ctx.beginPath(); ctx.arc(1000, 200, 300, 0, Math.PI * 2); ctx.fill();
                                            ctx.beginPath(); ctx.arc(200, 1000, 400, 0, Math.PI * 2); ctx.fill();

                                            // Main Card
                                            ctx.shadowColor = 'rgba(0,0,0,0.5)';
                                            ctx.shadowBlur = 100;
                                            ctx.fillStyle = '#ffffff';
                                            const cardX = 100, cardY = 100, cardW = 1000, cardH = 1000;

                                            // Simple rect instead of roundRect if not available
                                            if (ctx.roundRect) {
                                                ctx.roundRect(cardX, cardY, cardW, cardH, 100);
                                            } else {
                                                ctx.rect(cardX, cardY, cardW, cardH);
                                            }
                                            ctx.fill();

                                            // Content
                                            ctx.shadowBlur = 0;
                                            ctx.fillStyle = '#3b82f6';
                                            ctx.font = '900 80px Inter, sans-serif';
                                            ctx.fillText('BICISI', 200, 250);

                                            ctx.fillStyle = '#94a3b8';
                                            ctx.font = 'bold 30px sans-serif';
                                            ctx.fillText('COMPROBANTE DE RESERVA', 200, 320);

                                            ctx.fillStyle = '#f1f5f9';
                                            ctx.fillRect(200, 380, 800, 4);

                                            ctx.fillStyle = '#64748b';
                                            ctx.font = '600 35px sans-serif';
                                            ctx.fillText('CÓDIGO DE RESERVA', 200, 500);

                                            ctx.fillStyle = '#0f172a';
                                            ctx.font = '900 180px sans-serif';
                                            ctx.fillText(reservationId.slice(0, 8).toUpperCase(), 200, 680);

                                            ctx.fillStyle = '#64748b';
                                            ctx.font = '600 35px sans-serif';
                                            ctx.fillText('CLIENTE', 200, 800);
                                            ctx.fillStyle = '#1e293b';
                                            ctx.font = 'bold 50px sans-serif';
                                            ctx.fillText(customer.name.toUpperCase(), 200, 870);

                                            ctx.fillStyle = '#3b82f6';
                                            ctx.font = 'bold 35px sans-serif';
                                            ctx.fillText('bicisi.com', 200, 980);
                                        }

                                        const link = document.createElement('a');
                                        link.download = `Ticket-BICISI-${reservationId.slice(0, 8).toUpperCase()}.png`;
                                        link.href = canvas.toDataURL('image/png');
                                        link.click();
                                    }}
                                    className="bg-blue-600 text-white py-5 rounded-[1.5rem] font-bold shadow-[0_20px_40px_-10px_rgba(37,99,235,0.4)] flex items-center justify-center gap-3 hover:bg-blue-700 hover:scale-[1.02] transition-all transform duration-200"
                                >
                                    📥 Descargar Ticket
                                </button>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="text-slate-400 font-bold py-4 hover:text-slate-900 transition-colors uppercase tracking-widest text-[10px]"
                                >
                                    Finalizar y Salir
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>

            {/* Footer with Subtle Admin Link */}
            <div className="text-center text-slate-400 text-xs py-4 flex gap-4 justify-center">
                <span>© 2024 BICISI</span>
                <Link href="/admin/login" className="hover:text-slate-600 transition-colors">Admin Access</Link>
            </div>
        </div>
    );
}
