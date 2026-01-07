"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const guildController_1 = require("../controllers/guildController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// All guild routes require authentication
router.use(auth_1.authenticate);
router.get('/', guildController_1.getMyGuilds);
router.get('/:guildId/metrics', guildController_1.getGuildMetrics);
exports.default = router;
//# sourceMappingURL=guilds.js.map