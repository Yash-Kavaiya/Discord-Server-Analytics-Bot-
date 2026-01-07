export interface GuildConfig {
  trackMessages: boolean;
  trackVoice: boolean;
  excludedChannels: string[];
  timezone: string;
}

export interface CurrentMetrics {
  totalMembers: number;
  onlineMembers: number;
  lastUpdated: Date;
}

export interface Guild {
  id: string;
  name: string;
  icon: string | null;
  ownerId: string;
  botJoinedAt: Date;
  config: GuildConfig;
  currentMetrics: CurrentMetrics;
}
