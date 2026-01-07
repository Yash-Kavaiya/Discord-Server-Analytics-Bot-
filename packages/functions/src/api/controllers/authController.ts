import { Request, Response } from 'express';
import * as admin from 'firebase-admin';
import axios from 'axios';
import * as logger from 'firebase-functions/logger';

// Interface for Discord User
interface DiscordUser {
    id: string;
    username: string;
    discriminator: string;
    avatar: string | null;
    email?: string;
    verified?: boolean;
}

export const login = async (req: Request, res: Response) => {
    try {
        const { code, redirectUri } = req.body;

        if (!code || !redirectUri) {
            return res.status(400).json({ error: 'Missing code or redirectUri' });
        }

        const clientId = process.env.DISCORD_CLIENT_ID;
        const clientSecret = process.env.DISCORD_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
            logger.error('Missing Discord credentials in environment variables');
            return res.status(500).json({ error: 'Server configuration error' });
        }

        // 1. Exchange code for access token
        const tokenResponse = await axios.post(
            'https://discord.com/api/oauth2/token',
            new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'authorization_code',
                code,
                redirect_uri: redirectUri,
            }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            }
        );

        const { access_token, refresh_token, expires_in } = tokenResponse.data;

        // 2. Get user info from Discord
        const userResponse = await axios.get('https://discord.com/api/users/@me', {
            headers: {
                Authorization: `Bearer ${access_token}`,
            },
        });

        const discordUser: DiscordUser = userResponse.data;

        // 3. Create or update user in Firebase
        const uid = `discord:${discordUser.id}`;

        try {
            await admin.auth().updateUser(uid, {
                displayName: `${discordUser.username}#${discordUser.discriminator}`,
                photoURL: discordUser.avatar
                    ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
                    : undefined,
                email: discordUser.email,
                emailVerified: discordUser.verified,
            });
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                await admin.auth().createUser({
                    uid,
                    displayName: `${discordUser.username}#${discordUser.discriminator}`,
                    photoURL: discordUser.avatar
                        ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
                        : undefined,
                    email: discordUser.email,
                    emailVerified: discordUser.verified,
                });
            } else {
                throw error;
            }
        }

        // 4. Create custom token for Firebase login
        // Store Discord access token in claims so we can use it later if needed (be careful with size limits)
        // Or better, store it in Firestore securely if we need to make API calls on their behalf later.
        // For now, we'll return it to the client or just use the firebase token.
        // Let's store tokens in Firestore for this user securely.

        await admin.firestore().collection('user_tokens').doc(uid).set({
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + expires_in * 1000),
            updatedAt: admin.firestore.Timestamp.now(),
        });

        const firebaseToken = await admin.auth().createCustomToken(uid, {
            discordId: discordUser.id,
        });

        return res.json({
            token: firebaseToken,
            user: discordUser,
        });

    } catch (error: any) {
        logger.error('Login failed', error.response?.data || error.message);
        return res.status(500).json({
            error: 'Authentication failed',
            details: error.response?.data?.error_description || error.message
        });
    }
};
