# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Discord Server Analytics Bot - A Discord bot that collects server KPIs and displays them through a real-time web dashboard. The bot is designed to be published on the Discord App Directory for server admins to install.

**Tech Stack:**
- Bot: Node.js + TypeScript + Discord.js v14
- Database: Firebase Firestore
- Auth: Firebase Auth + Discord OAuth2
- Backend: Firebase Cloud Functions + Express.js
- Frontend: Next.js 14 + Shadcn/ui + Tailwind
- Charts: Recharts or Chart.js
- Hosting: Firebase Hosting (dashboard), Railway/Render/Cloud Run (bot)

## Architecture Principles

This project strictly follows SOLID principles:

1. **Single Responsibility**: Each component has ONE job (e.g., `MessageHandler` only processes message events, `FirestoreRepository` only handles DB operations)

2. **Open/Closed**: Use plugin-based event handlers via `EventHandlerRegistry` - new handlers extend `BaseEventHandler` without modifying core

3. **Liskov Substitution**: All event handlers inherit from `BaseEventHandler` with common interface: `handle(event)`, `validate(event)`, `transform(event)`

4. **Interface Segregation**: Separate interfaces for concerns:
   - `IEventHandler` → handle(), validate()
   - `IMetricsCollector` → collect(), aggregate()
   - `IDataRepository` → save(), find(), update(), delete()
   - `IAuthProvider` → authenticate(), authorize(), refresh()
   - `ICacheManager` → get(), set(), invalidate()

5. **Dependency Injection**: High-level modules depend on abstractions. Inject dependencies into `BotCore`, `DashboardService`, etc.

## Project Structure

Expected monorepo structure:
```
discord-bot/          # Discord bot implementation
  core/               # BotClient, EventRouter, CommandRegistry
  handlers/           # Event and command handlers
  collectors/         # Metrics collection services
  services/           # Guild, Permission, RateLimit services

firebase/             # Firebase data layer
  repositories/       # CRUD operations
  models/             # Data models
  aggregators/        # Cloud Functions for data aggregation

api/                  # API layer
  controllers/        # Auth, Guild, Metrics, Webhook controllers
  middleware/         # Auth, RateLimit, GuildAccess middleware
  services/           # Aggregation, Export, Notification services

dashboard/            # Next.js frontend
  pages/              # Route pages
  components/         # Reusable UI components
  services/           # Firebase, Auth, Export services
```

## Key Data Flows

**Real-time Event Processing:**
Discord Event → Event Listener → In-Memory Buffer → Batch Write (every 30s) → Firestore (Hourly) → Cloud Function Trigger → Aggregation → Firestore (Daily/Weekly/Monthly) → Dashboard (via Firestore real-time listeners)

**Authentication:**
User → Dashboard Login → Discord OAuth → Exchange Code for Tokens → Get User & Guilds → Create JWT → Store Session → Verify Permissions (ADMINISTRATOR or MANAGE_SERVER) → Grant Dashboard Access

## Firebase Schema

Key collections:
- `guilds/{guildId}` - Server metadata and config
- `guilds/{guildId}/metrics/daily/{date}` - Daily aggregated metrics
- `guilds/{guildId}/metrics/hourly/{timestamp}` - Hourly metrics
- `guilds/{guildId}/channels/{channelId}` - Channel activity
- `guilds/{guildId}/members/{memberId}` - Member stats
- `users/{discordUserId}` - Admin user data and tokens

## Key Performance Indicators

**Tracked Metrics:**
- Server Health: Total/Online members, Joins, Leaves, Net growth, Retention rate
- Engagement: Messages sent, Active members, Avg messages/member, Peak hours, Voice hours, Reactions
- Channels: Most active, Dead channels (7+ days no activity), Channel growth
- Members: Top contributors, Role distribution, New member activity, Lurker rate

**Update Frequencies:**
- Real-time: Total members, Joins/Leaves, Messages, Voice hours
- Every 5 min: Online members
- Daily: Active members, Avg messages/member, Role distribution
- Weekly: Peak activity hours, Retention rate, Lurker rate

## Development Guidelines

**Event Handlers:**
- All handlers must extend `BaseEventHandler`
- Implement required methods: `handle()`, `validate()`, `transform()`
- Use dependency injection for repositories and services
- Never store message content, only aggregated metrics

**Data Collection:**
- Use in-memory buffers to batch writes (reduces Firestore costs)
- Batch write to Firestore every 30 seconds
- Implement proper rate limiting for Discord API calls
- Use Cloud Functions for hourly/daily/weekly/monthly aggregations

**Security:**
- Encrypt OAuth tokens at rest
- Validate JWT on every API request
- Verify Discord permissions for dashboard access
- Use Firebase Security Rules
- Never commit bot tokens (use environment variables)
- Only store aggregated metrics, never message content
- Implement GDPR compliance (data export/deletion)

**Bot Permissions (Minimal Required):**
- View Channels
- Read Message History
- View Server Insights
- Use Application Commands

**Discord App Directory Requirements:**
- Create Privacy Policy and Terms of Service
- Set up Support Server
- Request only necessary OAuth2 scopes: `bot`, `applications.commands`
- Implement proper rate limit handling
- Apply for verification at 75+ servers

## Scalability Strategy

- **100 servers**: Single bot instance, basic Firestore
- **1,000 servers**: Bot sharding, indexed queries
- **10,000 servers**: Multiple bot clusters, read replicas
- **100,000+ servers**: Horizontal scaling, dedicated aggregation workers

**Cost Optimization:**
- Batch writes to reduce Firestore operations
- Aggregate old data to reduce storage
- Use CDN caching for dashboard
- Scheduled functions for non-critical aggregations

## Important Anti-Patterns to Avoid

- Do NOT store message content (privacy + storage costs)
- Do NOT make individual Firestore writes per event (use batching)
- Do NOT skip permission verification for dashboard access
- Do NOT hardcode configuration (use `guilds/{id}/config`)
- Do NOT violate SOLID principles when adding features
- Do NOT skip interface abstractions for testability
