import React from 'react';
import { Mountain, Bike, Users, Hexagon } from 'lucide-react';

interface BikeIconProps {
    iconIdentifier: string;
    className?: string;
    size?: number;
}

export function BikeIcon({ iconIdentifier, className = '', size = 24 }: BikeIconProps) {
    switch (iconIdentifier?.toLowerCase()) {
        case 'mtb':
            return <Mountain className={className} size={size} />;
        case 'urban':
            return <Bike className={className} size={size} />;
        case 'tandem':
            return <Users className={className} size={size} />;
        case 'bicycle':
        case 'bike':
            return <Bike className={className} size={size} />;
        default:
            return <Hexagon className={className} size={size} />;
    }
}
