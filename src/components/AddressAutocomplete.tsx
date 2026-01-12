'use client';

import React, { useState } from 'react';
import PlacesAutocomplete, {
    geocodeByAddress,
    getLatLng,
} from 'react-places-autocomplete';
import Script from 'next/script';

interface Props {
    value: string;
    onChange: (val: string) => void;
}

// NOTE: You need a valid Google Maps API Key here for this to work.
// Replace 'YOUR_API_KEY' with the actual key.
const GOOGLE_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || '';

export default function AddressAutocomplete({ value, onChange }: Props) {
    const [scriptLoaded, setScriptLoaded] = useState(false);

    const handleSelect = async (address: string) => {
        onChange(address);
        try {
            const results = await geocodeByAddress(address);
            const latLng = await getLatLng(results[0]);
            console.log('Success', latLng);
            // We could store latLng if needed, for now just address string
        } catch (error) {
            console.error('Error', error);
        }
    };

    return (
        <div className="relative">
            {!scriptLoaded && (
                <Script
                    src={`https://maps.googleapis.com/maps/api/js?key=${GOOGLE_API_KEY}&libraries=places`}
                    onLoad={() => setScriptLoaded(true)}
                    strategy="lazyOnload"
                />
            )}

            {/* If no key is provided, show simple input as fallback (or if script not loaded yet) */}
            {(!GOOGLE_API_KEY && !scriptLoaded) ? (
                <input
                    type="text"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    placeholder="Dirección (Ingrese manualmente si no carga el mapa)"
                    className="w-full border p-2 rounded"
                />
            ) : (
                <PlacesAutocomplete
                    value={value}
                    onChange={onChange}
                    onSelect={handleSelect}
                >
                    {({ getInputProps, suggestions, getSuggestionItemProps, loading }) => (
                        <div className="relative">
                            <input
                                {...getInputProps({
                                    placeholder: 'Buscar dirección en Google Maps...',
                                    className: 'w-full border p-2 rounded',
                                })}
                            />
                            <div className="absolute z-10 w-full bg-white shadow-lg rounded-b-lg border border-t-0 max-h-60 overflow-auto">
                                {loading && <div className="p-2 text-sm text-gray-500">Cargando...</div>}
                                {suggestions.map((suggestion) => {
                                    const className = suggestion.active
                                        ? 'bg-blue-50 cursor-pointer p-2 text-sm'
                                        : 'bg-white cursor-pointer p-2 text-sm';
                                    return (
                                        // @ts-expect-error react-places-autocomplete types
                                        <div
                                            {...getSuggestionItemProps(suggestion, {
                                                className,
                                            })}
                                            key={suggestion.placeId}
                                        >
                                            <span className="font-bold block">{suggestion.formattedSuggestion.mainText}</span>
                                            <span className="text-xs text-gray-500">{suggestion.formattedSuggestion.secondaryText}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </PlacesAutocomplete>
            )}
        </div>
    );
}
