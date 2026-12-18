/**
 * UserGateway & SettingsGateway contracts (domain ports):
 * - userGateway.listAll(): Promise<UserProfile[]>
 * - userGateway.updateProfile(userId: string, patch: { role?: string, isActive?: boolean }): Promise<UserProfile>
 * - settingsGateway.getSettings(): Promise<{ allowSelfRegister: boolean, realtimeJobsEnabled: boolean }>
 * - settingsGateway.updateSettings(patch): Promise<{ allowSelfRegister: boolean, realtimeJobsEnabled: boolean }>
 */
export {}
