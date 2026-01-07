"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = void 0;
const admin = __importStar(require("firebase-admin"));
const axios_1 = __importDefault(require("axios"));
const logger = __importStar(require("firebase-functions/logger"));
const login = async (req, res) => {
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
        const tokenResponse = await axios_1.default.post('https://discord.com/api/oauth2/token', new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'authorization_code',
            code,
            redirect_uri: redirectUri,
        }), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const { access_token, refresh_token, expires_in } = tokenResponse.data;
        // 2. Get user info from Discord
        const userResponse = await axios_1.default.get('https://discord.com/api/users/@me', {
            headers: {
                Authorization: `Bearer ${access_token}`,
            },
        });
        const discordUser = userResponse.data;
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
        }
        catch (error) {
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
            }
            else {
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
    }
    catch (error) {
        logger.error('Login failed', error.response?.data || error.message);
        return res.status(500).json({
            error: 'Authentication failed',
            details: error.response?.data?.error_description || error.message
        });
    }
};
exports.login = login;
//# sourceMappingURL=authController.js.map