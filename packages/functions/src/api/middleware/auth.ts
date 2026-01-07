import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';

export interface AuthRequest extends Request {
    user?: admin.auth.DecodedIdToken;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<any> => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
        }

        const idToken = authHeader.split('Bearer ')[1];
        const decodedToken = await admin.auth().verifyIdToken(idToken);

        req.user = decodedToken;
        next();
    } catch (error) {
        logger.error('Authentication error', error);
        return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
};
