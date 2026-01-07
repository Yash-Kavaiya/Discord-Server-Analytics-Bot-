import express, { Request, Response } from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import guildRoutes from './routes/guilds';

const app = express();

// Middleware
app.use(cors({ origin: true })); // Allow all origins for now, strict later
app.use(express.json());

// Routes
app.get('/', (req, res) => {
    res.json({
        message: 'Discord Analytics API is running!',
        documentation: 'https://github.com/Yash-Kavaiya/Discord-Server-Analytics-Bot-',
        health: '/health'
    });
});

app.use('/auth', authRoutes);
app.use('/guilds', guildRoutes);

// Health check
app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;
