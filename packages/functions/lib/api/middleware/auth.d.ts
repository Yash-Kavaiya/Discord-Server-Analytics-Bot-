import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
export interface AuthRequest extends Request {
    user?: admin.auth.DecodedIdToken;
}
export declare const authenticate: (req: AuthRequest, res: Response, next: NextFunction) => Promise<any>;
