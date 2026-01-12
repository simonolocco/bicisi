'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        // Allow access to login page without check
        if (pathname === '/admin/login') {
            setAuthorized(true);
            return;
        }

        const auth = localStorage.getItem('admin_auth');
        if (auth !== 'true') {
            // Redirect to dedicated login page
            router.push('/admin/login');
        } else {
            setAuthorized(true);
        }
    }, [pathname, router]);

    // Show nothing while checking (or maybe a loading spinner)
    if (!authorized) return null;

    return <>{children}</>;
}
