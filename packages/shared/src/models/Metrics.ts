export interface HourlyMetrics {
  guildId: string;
  hour: Date;
  messages: number;
  activeMembers: number;
  voiceUsers: number;
}

export interface DailyMetrics {
  guildId: string;
  date: string; // YYYY-MM-DD
  messages: number;
  joins: number;
  leaves: number;
  activeMembers: number;
  voiceMinutes: number;
  hourlyBreakdown: Record<number, Partial<HourlyMetrics>>;
}

export interface MemberMetrics {
  guildId: string;
  memberId: string;
  username: string;
  joinedAt: Date;
  messageCount: number;
  voiceMinutes: number;
  lastActive: Date;
}

export interface ChannelMetrics {
  guildId: string;
  channelId: string;
  name: string;
  type: string;
  totalMessages: number;
  lastActivity: Date;
}
