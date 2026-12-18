/**
 * Update global application settings controlled by Admin.
 */
export async function updateAppSettings(patch, { settingsGateway }) {
  return settingsGateway.updateSettings({
    ...(patch.allowSelfRegister !== undefined
      ? { allowSelfRegister: Boolean(patch.allowSelfRegister) }
      : {}),
    ...(patch.realtimeJobsEnabled !== undefined
      ? { realtimeJobsEnabled: Boolean(patch.realtimeJobsEnabled) }
      : {}),
  })
}
