import { supabase } from './supabase';

export interface BikeType {
  id: string;
  name: string;
  icon: string;
  prices: {
    daily: number;
    hourly: number;
  };
}

export interface Bike {
  id: string;
  type: string; // Mapped from type_id
  name: string;
  status: 'available' | 'maintenance' | 'rented';
}

export interface Extra {
  id: string;
  type: 'chair' | 'trailer';
  name: string;
  stock: number;
}

export interface Reservation {
  id: string;
  createdAt: string; // created_at
  mode: 'FULL' | 'ECO';
  startDate: string; // start_date
  endDate: string; // end_date

  bikes: { type: string; quantity: number; price: number }[];
  extras: { extraId: string; quantity: number; price: number }[];

  customer: {
    name: string;
    phone: string;
    dniUrl: string;
    location?: string;
    pickupMethod?: 'sucursal' | 'custom';
    pickupLocation?: string;
    returnMethod?: 'sucursal' | 'custom';
    returnLocation?: string;
    circuits?: string[];
  };

  total: number;
  deposit: number;
  status: 'PENDING' | 'CONFIRMED' | 'VERIFIED';
}

// Data Access Functions

export async function getBikeTypes(): Promise<BikeType[]> {
  const { data, error } = await supabase.from('bike_types').select('*');
  if (error) throw error;
  return data || [];
}

export async function getBikes(): Promise<Bike[]> {
  const { data, error } = await supabase.from('bikes').select('*');
  if (error) throw error;
  return (data || []).map((row: any) => ({
    id: row.id,
    type: row.type_id,
    name: row.name,
    status: row.status
  }));
}

export async function getExtras(): Promise<Extra[]> {
  const { data, error } = await supabase.from('extras').select('*');
  if (error) throw error;
  return data || [];
}

export async function getReservations(): Promise<Reservation[]> {
  const { data, error } = await supabase.from('reservations').select('*');
  if (error) throw error;

  return (data || []).map((row: any) => ({
    id: row.id,
    createdAt: row.created_at,
    mode: row.mode,
    startDate: row.start_date,
    endDate: row.end_date,
    bikes: row.bikes,
    extras: row.extras,
    customer: row.customer,
    total: row.total,
    deposit: row.deposit,
    status: row.status
  }));
}

export async function getReservationsByDateRange(start: Date, end: Date): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .or(`start_date.lte.${end.toISOString()},end_date.gte.${start.toISOString()}`);

  if (error) throw error;

  return (data || []).map((row: any) => ({
    id: row.id,
    createdAt: row.created_at,
    mode: row.mode,
    startDate: row.start_date,
    endDate: row.end_date,
    bikes: row.bikes,
    extras: row.extras,
    customer: row.customer,
    total: row.total,
    deposit: row.deposit,
    status: row.status
  }));
}

export async function getActiveReservations(): Promise<Reservation[]> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .lte('start_date', now)
    .gte('end_date', now);

  if (error) throw error;

  return (data || []).map((row: any) => ({
    id: row.id,
    createdAt: row.created_at,
    mode: row.mode,
    startDate: row.start_date,
    endDate: row.end_date,
    bikes: row.bikes,
    extras: row.extras,
    customer: row.customer,
    total: row.total,
    deposit: row.deposit,
    status: row.status
  }));
}
