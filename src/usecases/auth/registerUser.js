import { validateRegistrationInput } from '../../domain/entities/userProfile.js'

/**
 * Register a new planner account if self-registration is enabled by Admin.
 */
export async function registerUser(input, { authGateway, settingsGateway }) {
  if (settingsGateway) {
    const settings = await settingsGateway.getSettings()
    if (settings && settings.allowSelfRegister === false) {
      throw new Error('Registrasi mandiri sedang dinonaktifkan oleh Admin.')
    }
  }

  const validated = validateRegistrationInput(input)
  return authGateway.signUp(validated)
}
