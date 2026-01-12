'use client';

import { useState } from 'react';
import { addBikeType, updateBikeType } from './actions';
import { BikeType } from '@/lib/db';

interface BikeTypeFormProps {
    initialData?: BikeType;
    onClose?: () => void;
    trigger?: React.ReactNode;
}

export default function BikeTypeForm({ initialData, onClose, trigger }: BikeTypeFormProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsLoading(true);
        const formData = new FormData(e.currentTarget);

        const data = {
            name: formData.get('name') as string,
            icon: formData.get('icon') as string,
            prices: {
                daily: parseInt(formData.get('daily') as string),
                hourly: parseInt(formData.get('hourly') as string),
            }
        };

        const res = initialData
            ? await updateBikeType(initialData.id, data)
            : await addBikeType(data);

        setIsLoading(false);
        if (res.success) {
            setIsOpen(false);
            if (!initialData) (e.target as HTMLFormElement).reset();
            if (onClose) onClose();
        } else {
            alert(res.error);
        }
    }

    const handleClose = () => {
        setIsOpen(false);
        if (onClose) onClose();
    };

    return (
        <>
            {trigger ? (
                <div onClick={() => setIsOpen(true)}>{trigger}</div>
            ) : !initialData ? (
                <button
                    onClick={() => setIsOpen(true)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition shadow-sm"
                >
                    + Añadir Tipo
                </button>
            ) : null}

            {isOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <h3 className="text-xl font-bold text-slate-900">
                                {initialData ? `Editar ${initialData.name}` : 'Nuevo Tipo de Bicicleta'}
                            </h3>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase">Nombre</label>
                                <input name="name" type="text" defaultValue={initialData?.name} placeholder="Ej: Mountain XL" required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-slate-900 outline-none" />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase">Icono</label>
                                <select name="icon" defaultValue={initialData?.icon || 'mtb'} required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-slate-900 bg-white outline-none">
                                    <option value="mtb">Montaña (MTB)</option>
                                    <option value="urban">Urbana</option>
                                    <option value="tandem">Tándem</option>
                                    <option value="bicycle">Genérica</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Precio Diario ($)</label>
                                    <input name="daily" type="number" defaultValue={initialData?.prices.daily || "20000"} required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-slate-900 outline-none" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Precio Hora ($)</label>
                                    <input name="hourly" type="number" defaultValue={initialData?.prices.hourly || "5000"} required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-slate-900 outline-none" />
                                </div>
                            </div>

                            <div className="flex gap-2 pt-4">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="flex-1 px-4 py-2 border rounded-lg font-medium hover:bg-slate-50 transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    disabled={isLoading}
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition disabled:opacity-50"
                                >
                                    {isLoading ? 'Guardando...' : initialData ? 'Guardar Cambios' : 'Crear Tipo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}


