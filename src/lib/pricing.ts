import { BikeType } from './db';

// Business Rules for Pricing
export const PRICES = {
    daily: {
        aluminio: 30000,
        acero: 18000,
        tandem: 45000,
    },
    hourly: {
        aluminio: 10000,
        acero: 6000,
        tandem: 15000,
    },
    extras: {
        chair: 8000,
        trailer: 18000,
    },
    fullModeFee: 10000,
};

export function calculateTotal(
    start: string,
    end: string,
    mode: 'FULL' | 'ECO',
    items: { type: string; count: number }[],
    extras: { chair: number; trailer: number },
    bikeTypes?: BikeType[],
    logistics?: { pickup: string; return: string }
) {
    let subtotal = 0;
    let bikeCount = 0;
    const logisticsFee = (logistics?.pickup === 'custom' || logistics?.return === 'custom') ? 10000 : 0;

    const sDate = new Date(start);
    const eDate = new Date(end);

    // Calculate difference in minutes first to avoid small millisecond drifts
    const diffMins = Math.floor((eDate.getTime() - sDate.getTime()) / (1000 * 60));
    const durationHours = diffMins / 60;
    const durationDays = Math.max(1, Math.ceil(diffMins / (60 * 24)));

    // 1. Calculate Bike Costs
    items.forEach(item => {
        let rate = 0;
        const bt = bikeTypes?.find(t => t.id === item.type);

        if (durationHours <= 3) {
            // Hourly rate
            const hourlyRate = bt?.prices.hourly || (PRICES.hourly as any)[item.type] || 0;
            subtotal += hourlyRate * item.count * Math.ceil(durationHours);
        } else {
            // Daily rate
            const dailyRate = bt?.prices.daily || (PRICES.daily as any)[item.type] || 0;
            subtotal += dailyRate * item.count * durationDays;
        }
        bikeCount += item.count;
    });

    // 2. Extra Costs
    // Rule: Chair free if >= 2 bikes
    let chairPrice = PRICES.extras.chair;
    if (bikeCount >= 2) {
        chairPrice = 0; // Discount applied
    }

    // Extras are charged PER RENTAL (flat fee) based on user feedback.
    const chairCost = chairPrice * extras.chair;
    const trailerCost = PRICES.extras.trailer * extras.trailer;

    subtotal += (chairCost + trailerCost);

    // 3. Mode Cost
    if (mode === 'FULL') {
        subtotal += PRICES.fullModeFee;
    }

    subtotal += logisticsFee;

    // Seña
    const deposit = subtotal * 0.5;

    return {
        total: subtotal,
        deposit,
        breakdown: {
            bikeCount,
            durationHours,
            durationDays,
            modeCost: mode === 'FULL' ? PRICES.fullModeFee : 0,
            extrasTotal: chairCost + trailerCost,
            logisticsCost: logisticsFee
        }
    };
}
