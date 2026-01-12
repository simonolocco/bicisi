'use client';

import {
    ComposedChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Area
} from 'recharts';
import { BikeType } from '@/lib/db';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

export default function AdminChart({ data, bikeTypes }: { data: any[], bikeTypes: BikeType[] }) {
    return (
        <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#9ca3af', fontSize: 11 }}
                        dy={10}
                    />
                    <YAxis
                        yAxisId="left"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#9ca3af', fontSize: 11 }}
                        tickFormatter={(value) => `$${value >= 1000 ? (value / 1000) + 'k' : value}`}
                    />
                    <YAxis
                        yAxisId="right"
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#9ca3af', fontSize: 11 }}
                        tickFormatter={(value) => `${value}u`}
                    />
                    <Tooltip
                        contentStyle={{ borderRadius: '12px', border: '1px solid #f3f4f6', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ fontSize: '13px', fontWeight: 600 }}
                        labelStyle={{ marginBottom: '4px', fontWeight: 700, color: '#374151' }}
                    />
                    <Legend
                        verticalAlign="top"
                        align="right"
                        iconType="circle"
                        wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 500 }}
                    />

                    <Bar
                        yAxisId="left"
                        dataKey="earnings"
                        name="Ganancias ($)"
                        fill="#f1f5f9"
                        radius={[4, 4, 0, 0]}
                        barSize={40}
                    />

                    {bikeTypes.map((type, index) => (
                        <Area
                            key={type.id}
                            yAxisId="right"
                            type="monotone"
                            dataKey={type.id}
                            name={type.name}
                            stroke={COLORS[index % COLORS.length]}
                            fill={COLORS[index % COLORS.length]}
                            fillOpacity={0.1}
                            stackId="1"
                        />
                    ))}
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}
