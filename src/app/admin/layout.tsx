import React from 'react';
import Link from 'next/link';
import AuthGuard from '@/components/AuthGuard';
import AdminSidebar from '@/components/AdminSidebar';

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AuthGuard>
            <div className="min-h-screen bg-gray-100 flex">
                <AdminSidebar />

                {/* Main Content */}
                <main className="flex-1 p-8 overflow-auto">
                    {children}
                </main>
            </div>
        </AuthGuard>
    );
}
