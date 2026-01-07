# Setup Guide - Discord Server Analytics Bot

## Project Status

✅ **Phase 1: Foundation - COMPLETED**

### What's Been Built:
- ✅ Monorepo structure with workspaces
- ✅ TypeScript configurations
- ✅ Discord bot core (BotClient, EventRouter, Logger)
- ✅ SOLID-based architecture with interfaces
- ✅ Base event handler abstract class
- ✅ Message and Member event handlers
- ✅ Firebase service and repositories
- ✅ Metrics collector with in-memory buffering

---

## Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Firebase project
- Discord Bot application

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable **Firestore Database**
4. Go to Project Settings → Service Accounts
5. Click "Generate New Private Key"
6. Save the JSON file as `service-account.json` in the root directory

### 3. Set Up Discord Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Go to "Bot" section
4. Click "Add Bot"
5. Enable these **Privileged Gateway Intents**:
   - Server Members Intent
   - Message Content Intent
6. Copy the bot token

### 4. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:
```env
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
FIREBASE_SERVICE_ACCOUNT_PATH=./service-account.json
```

### 5. Build the Project

```bash
npm run build
```

### 6. Run the Bot

Development mode (with auto-reload):
```bash
npm run dev:bot
```

Production mode:
```bash
npm run start --workspace=@discord-analytics/bot
```

---

## Invite Bot to Your Server

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application
3. Go to OAuth2 → URL Generator
4. Select scopes:
   - `bot`
   - `applications.commands`
5. Select bot permissions:
   - View Channels
   - Read Message History
   - Use Application Commands
6. Copy the generated URL and open it in your browser
7. Select a server and authorize

---

## Verify It's Working

Once the bot is running, you should see:
- Bot connects to Discord
- Metrics are collected when users send messages
- Metrics are flushed to Firestore every 30 seconds

Check Firestore console to see:
- `guilds/{guildId}/metrics/hourly/{timestamp}` documents being created

---

## Development Commands

```bash
# Run bot in development mode
npm run dev:bot

# Build all packages
npm run build

# Lint code
npm run lint

# Run tests
npm run test
```

---

## Project Structure

```
packages/
├── shared/              # Shared types and interfaces
│   └── src/
│       ├── interfaces/  # IEventHandler, IMetricsCollector, etc.
│       └── models/      # Guild, Metrics models
│
├── bot/                 # Discord bot
│   └── src/
│       ├── core/        # BotClient, EventRouter, Logger
│       ├── handlers/    # MessageEventHandler, MemberEventHandler
│       ├── collectors/  # MetricsCollector
│       ├── repositories/# GuildRepository, FirestoreRepository
│       └── services/    # FirebaseService
│
├── api/                 # API (not yet implemented)
└── dashboard/           # Dashboard (not yet implemented)
```

---

## SOLID Architecture

This project strictly follows SOLID principles:

### Adding a New Event Handler

1. Create a new handler extending `BaseEventHandler`:

```typescript
// packages/bot/src/handlers/events/VoiceStateHandler.ts
import { BaseEventHandler } from './BaseEventHandler';
import { VoiceState } from 'discord.js';

export class VoiceStateHandler extends BaseEventHandler<VoiceState> {
  validate(voiceState: VoiceState): boolean {
    return !voiceState.member?.user.bot;
  }

  transform(voiceState: VoiceState): any {
    return {
      guildId: voiceState.guild.id,
      userId: voiceState.member?.id,
      channelId: voiceState.channelId,
    };
  }

  protected async process(data: any): Promise<void> {
    // Process voice state change
  }
}
```

2. Register it in `packages/bot/src/index.ts`:

```typescript
const voiceHandler = new VoiceStateHandler(logger, metricsCollector);
this.eventRouter.registerHandler('voiceStateUpdate', voiceHandler);
```

---

## Next Steps

### Phase 2: Data Collection (Next)
- [ ] Voice state handler
- [ ] Channel event handler
- [ ] Daily aggregation Cloud Function
- [ ] Rate limiting service

### Phase 3: Authentication & API
- [ ] Discord OAuth2
- [ ] Express API setup
- [ ] JWT authentication
- [ ] API endpoints

### Phase 4: Dashboard Frontend
- [ ] Next.js setup
- [ ] Dashboard pages
- [ ] Charts and visualizations
- [ ] Real-time Firestore listeners

### Phase 5: Polish & Launch
- [ ] Slash commands
- [ ] Testing
- [ ] Documentation
- [ ] Discord App Directory submission

---

## Troubleshooting

### Bot won't connect
- Check `DISCORD_BOT_TOKEN` in `.env`
- Verify bot token is valid in Discord Developer Portal

### Firebase errors
- Check `FIREBASE_SERVICE_ACCOUNT_PATH` points to correct file
- Verify service account has Firestore permissions

### No metrics in Firestore
- Ensure messages are being sent in servers with the bot
- Wait 30 seconds for auto-flush
- Check bot has proper intents enabled

---

## Need Help?

Check [CLAUDE.md](CLAUDE.md) for architecture details and development guidelines.
