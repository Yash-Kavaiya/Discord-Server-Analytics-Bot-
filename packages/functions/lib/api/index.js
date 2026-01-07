"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_1 = __importDefault(require("./routes/auth"));
const guilds_1 = __importDefault(require("./routes/guilds"));
const app = (0, express_1.default)();
// Middleware
app.use((0, cors_1.default)({ origin: true })); // Allow all origins for now, strict later
app.use(express_1.default.json());
// Routes
app.get('/', (req, res) => {
    res.json({
        message: 'Discord Analytics API is running!',
        documentation: 'https://github.com/Yash-Kavaiya/Discord-Server-Analytics-Bot-',
        health: '/health'
    });
});
app.use('/auth', auth_1.default);
app.use('/guilds', guilds_1.default);
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
exports.default = app;
//# sourceMappingURL=index.js.map