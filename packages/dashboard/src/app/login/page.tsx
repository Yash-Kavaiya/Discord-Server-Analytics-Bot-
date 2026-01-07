"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithCustomToken } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import axios from 'axios';

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState('Authenticating...');

    useEffect(() => {
        const code = searchParams.get('code');

        if (!code) {
            router.push('/');
            return;
        }

        const login = async () => {
            try {
                const redirectUri = window.location.origin + '/login';

                // Call our API to exchange Discord code for Firebase token
                const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
                    code,
                    redirectUri,
                });

                const { token } = response.data;

                // Sign in to Firebase
                await signInWithCustomToken(auth, token);

                setStatus('Success! Redirecting...');
                router.push('/dashboard');
            } catch (err) {
                console.error('Login failed', err);
                setError('Authentication failed. Please try again.');
                setStatus('');
            }
        };

        login();
    }, [searchParams, router]);

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="text-red-500">{error}</div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background">
            <div className="text-center">
                <h1 className="text-2xl font-bold mb-4">{status}</h1>
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
        </div>
    );
}
