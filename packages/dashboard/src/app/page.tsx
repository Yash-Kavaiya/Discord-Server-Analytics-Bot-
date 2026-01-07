"use client";

import Link from 'next/link';
import { ArrowRight, BarChart2, Shield, Zap } from 'lucide-react';

export default function Home() {
    const handleLogin = () => {
        const redirectUri = window.location.origin + '/login';
        const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;
        window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=identify%20email%20guilds`;
    };

    return (
        <div className="flex flex-col min-h-screen">
            <header className="px-6 h-16 flex items-center border-b border-white/10">
                <div className="flex items-center gap-2 font-bold text-xl">
                    <BarChart2 className="w-6 h-6 text-primary" />
                    <span>Discord Analytics</span>
                </div>
                <div className="ml-auto">
                    <button
                        onClick={handleLogin}
                        className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                    >
                        Login
                    </button>
                </div>
            </header>

            <main className="flex-1">
                <section className="py-20 px-6 text-center">
                    <h1 className="text-5xl font-bold tracking-tight mb-6 bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                        Deep Insights for Your Community
                    </h1>
                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
                        Track engagement, growth, and member activity with privacy-focused analytics for your Discord server.
                    </p>
                    <button
                        onClick={handleLogin}
                        className="bg-primary hover:bg-primary/90 text-white px-8 py-3 rounded-xl font-semibold text-lg transition flex items-center gap-2 mx-auto"
                    >
                        Get Started <ArrowRight className="w-5 h-5" />
                    </button>
                </section>

                <section className="py-20 px-6 grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                    <div className="glass-card p-6">
                        <BarChart2 className="w-10 h-10 text-primary mb-4" />
                        <h3 className="text-xl font-bold mb-2">Detailed Metrics</h3>
                        <p className="text-muted-foreground">
                            Track message volume, active members, and voice channel usage over time.
                        </p>
                    </div>
                    <div className="glass-card p-6">
                        <Zap className="w-10 h-10 text-primary mb-4" />
                        <h3 className="text-xl font-bold mb-2">Real-time Updates</h3>
                        <p className="text-muted-foreground">
                            Data is collected and processed in near real-time for up-to-date insights.
                        </p>
                    </div>
                    <div className="glass-card p-6">
                        <Shield className="w-10 h-10 text-primary mb-4" />
                        <h3 className="text-xl font-bold mb-2">Privacy First</h3>
                        <p className="text-muted-foreground">
                            We never store message content. Only aggregate statistics are kept.
                        </p>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 py-8 text-center text-sm text-muted-foreground">
                <div className="flex justify-center gap-6 mb-4">
                    <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
                    <Link href="/terms" className="hover:text-white transition">Terms of Service</Link>
                    <a href="https://discord.gg/your-support-server" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">Support</a>
                </div>
                <p>© {new Date().getFullYear()} Discord Analytics Bot. Not affiliated with Discord.</p>
            </footer>
        </div>
    );
}
