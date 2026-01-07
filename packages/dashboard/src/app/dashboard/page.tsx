"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Guild {
    id: string;
    name: string;
    icon: string | null;
    hasBot: boolean;
    permissions: string;
}

export default function DashboardPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [guilds, setGuilds] = useState<Guild[]>([]);
    const [fetching, setFetching] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
            return;
        }

        if (user) {
            fetchGuilds();
        }
    }, [user, loading, router]);

    const fetchGuilds = async () => {
        try {
            const response = await api.get('/guilds');
            setGuilds(response.data);
        } catch (error) {
            console.error('Failed to fetch guilds', error);
        } finally {
            setFetching(false);
        }
    };

    if (loading || fetching) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold mb-8">Select a Server</h1>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {guilds.map((guild) => (
                    <div key={guild.id} className="glass-card p-6 flex flex-col items-center text-center hover:bg-zinc-800/80 transition shadow-lg">
                        {guild.icon ? (
                            <img
                                src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`}
                                alt={guild.name}
                                className="w-20 h-20 rounded-full mb-4"
                            />
                        ) : (
                            <div className="w-20 h-20 rounded-full bg-zinc-700 flex items-center justify-center text-2xl font-bold mb-4">
                                {guild.name.charAt(0)}
                            </div>
                        )}

                        <h3 className="text-xl font-bold mb-2 truncate w-full">{guild.name}</h3>

                        {guild.hasBot ? (
                            <Link
                                href={`/dashboard/${guild.id}`}
                                className="mt-auto w-full bg-primary hover:bg-primary/90 text-white py-2 rounded-lg font-medium transition"
                            >
                                View Analytics
                            </Link>
                        ) : (
                            <a
                                href={`https://discord.com/api/oauth2/authorize?client_id=${process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID}&permissions=8&scope=bot%20applications.commands&guild_id=${guild.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-auto w-full bg-zinc-700 hover:bg-zinc-600 text-white py-2 rounded-lg font-medium transition"
                            >
                                Add Bot
                            </a>
                        )}
                    </div>
                ))}
            </div>

            {guilds.length === 0 && (
                <div className="text-center py-20 text-muted-foreground">
                    No servers found where you have "Manage Server" permissions.
                </div>
            )}
        </div>
    );
}
