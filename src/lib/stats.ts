import { Reservation, Bike } from './db';
import { eachDayOfInterval, format, isWithinInterval, parseISO, startOfDay, subDays } from 'date-fns';

export function getDailyStats(reservations: Reservation[], bikes: Bike[], startDate?: Date, endDate?: Date) {
    const end = endDate ? startOfDay(endDate) : startOfDay(new Date());
    const start = startDate ? startOfDay(startDate) : subDays(end, 29); // Last 30 days

    if (start > end) return [];

    const range = eachDayOfInterval({ start, end });

    return range.map(day => {
        let dailyRevenue = 0;
        const usageBreakdown: Record<string, number> = {};

        reservations.forEach(r => {
            const rStart = startOfDay(parseISO(r.startDate));
            const rEnd = startOfDay(parseISO(r.endDate));

            if (isWithinInterval(day, { start: rStart, end: rEnd })) {
                const diffTime = rEnd.getTime() - rStart.getTime();
                const duration = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                dailyRevenue += r.total / duration;

                r.bikes.forEach(b => {
                    usageBreakdown[b.type] = (usageBreakdown[b.type] || 0) + (b.quantity || 1);
                });
            }
        });

        return {
            date: format(day, 'dd/MM'),
            earnings: Math.round(dailyRevenue),
            ...usageBreakdown
        };
    });
}
