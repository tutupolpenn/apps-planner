/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} email
 * @property {string} [name]
 * @property {string} [fullName]
 * @property {'planner' | 'admin'} [role]
 * @property {boolean} [isActive]
 */

/**
 * AuthGateway contract (domain port):
 * - getSession(): Promise<AuthUser | null>
 * - signIn(email: string, password: string, options?: { rememberMe?: boolean }): Promise<AuthUser>
 * - signUp(input: { fullName: string, email: string, password: string }): Promise<{ user: AuthUser | null, needsEmailConfirmation: boolean }>
 * - signOut(): Promise<void>
 * - onAuthStateChange(callback: (user: AuthUser | null) => void): () => void
 */
export {}
