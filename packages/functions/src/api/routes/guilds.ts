import { Router } from 'express';
import { getMyGuilds, getGuildMetrics } from '../controllers/guildController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All guild routes require authentication
router.use(authenticate);

router.get('/', getMyGuilds);
router.get('/:guildId/metrics', getGuildMetrics);

export default router;
