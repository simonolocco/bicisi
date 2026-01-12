'use client';

import React from 'react';
import Link from 'next/link';

export default function AdminSidebar() {
    return (
        <aside className="w-64 bg-slate-900 text-white flex-shrink-0 hidden md:block">
            <div className="p-6">
                <h1 className="text-xl font-bold">BICISI Admin</h1>
                <p className="text-xs text-slate-400 mt-1">Panel de Control</p>
            </div>
            <nav className="mt-4">
                <ul>
                    <li>
                        <Link href="/admin" className="block px-6 py-3 hover:bg-slate-800 transition-colors">
                            Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link href="/admin/reservations" className="block px-6 py-3 hover:bg-slate-800 transition-colors">
                            Reservas
                        </Link>
                    </li>
                    <li>
                        <Link href="/admin/bikes" className="block px-6 py-3 hover:bg-slate-800 transition-colors">
                            Bicicletas / Stock
                        </Link>
                    </li>
                    <li>
                        <button
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    localStorage.removeItem('admin_auth');
                                    window.location.href = '/admin/login';
                                }
                            }}
                            className="w-full text-left px-6 py-3 hover:bg-red-900/50 text-red-300 transition-colors"
                        >
                            Cerrar Sesión
                        </button>
                    </li>
                </ul>
            </nav>
        </aside>
    );
}
