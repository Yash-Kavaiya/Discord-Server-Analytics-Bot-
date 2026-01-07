import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare const getMyGuilds: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getGuildMetrics: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>>>;
