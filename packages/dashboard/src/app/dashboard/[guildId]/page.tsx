"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function AnalyticsPage() {
    const { user, loading } = useAuth();
    const params = useParams();
    const router = useRouter();
    const [data, setData] = useState<any[]>([]);
    const [range, setRange] = useState('7d');
    const [fetching, setFetching] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
            return;
        }

        if (user && params.guildId) {
            fetchMetrics();
        }
    }, [user, loading, params.guildId, range]);

    const fetchMetrics = async () => {
        setFetching(true);
        try {
            const response = await api.get(`/guilds/${params.guildId}/metrics?range=${range}`);
            setData(response.data.data);
        } catch (error) {
            console.error('Failed to fetch metrics', error);
        } finally {
            setFetching(false);
        }
    };

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="glass p-3 rounded-lg text-sm">
                    <p className="font-bold mb-1">{label}</p>
                    {payload.map((entry: any) => (
                        <p key={entry.name} style={{ color: entry.color }}>
                            {entry.name}: {entry.value}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    if (loading) return null;

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Server Analytics</h1>
                <div className="flex bg-zinc-800 rounded-lg p-1">
                    {['7d', '30d', '90d'].map((r) => (
                        <button
                            key={r}
                            onClick={() => setRange(r)}
                            className={`px-4 py-1 rounded-md text-sm font-medium transition ${range === r ? 'bg-primary text-white' : 'text-zinc-400 hover:text-white'
                                }`}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-6">
                    <h3 className="text-sm text-muted-foreground mb-1">Total Messages</h3>
                    <p className="text-3xl font-bold">
                        {data.reduce((acc, curr) => acc + (curr.messages || 0), 0).toLocaleString()}
                    </p>
                </div>
                <div className="glass-card p-6">
                    <h3 className="text-sm text-muted-foreground mb-1">Voice Minutes</h3>
                    <p className="text-3xl font-bold">
                        {Math.round(data.reduce((acc, curr) => acc + (curr.voiceMinutes || 0), 0)).toLocaleString()}
                    </p>
                </div>
                <div className="glass-card p-6">
                    <h3 className="text-sm text-muted-foreground mb-1">New Members</h3>
                    <p className="text-3xl font-bold">
                        {data.reduce((acc, curr) => acc + (curr.joins || 0), 0).toLocaleString()}
                    </p>
                </div>
            </div>

            {/* Message Activity Chart */}
            <div className="glass-card p-6 h-[400px]">
                <h3 className="text-lg font-bold mb-6">Message Activity</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis
                            dataKey="date"
                            stroke="#71717a"
                            tick={{ fill: '#71717a' }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        />
                        <YAxis
                            stroke="#71717a"
                            tick={{ fill: '#71717a' }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                            type="monotone"
                            dataKey="messages"
                            stroke="#8b5cf6"
                            fillOpacity={1}
                            fill="url(#colorMessages)"
                            strokeWidth={3}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Member Growth Chart */}
            <div className="glass-card p-6 h-[400px]">
                <h3 className="text-lg font-bold mb-6">Member Growth</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                        <XAxis
                            dataKey="date"
                            stroke="#71717a"
                            tick={{ fill: '#71717a' }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        />
                        <YAxis
                            stroke="#71717a"
                            tick={{ fill: '#71717a' }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Line
                            type="monotone"
                            dataKey="joins"
                            stroke="#10b981"
                            strokeWidth={2}
                            name="Joins"
                        />
                        <Line
                            type="monotone"
                            dataKey="leaves"
                            stroke="#ef4444"
                            strokeWidth={2}
                            name="Leaves"
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
