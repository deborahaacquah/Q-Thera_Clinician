import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'

// Prototype-only password hashing. Real deployments would delegate
// authentication to an external identity provider (see README). Passwords are
// never stored in plaintext even in the prototype.

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, salt, hash] = stored.split('$')
    if (scheme !== 'scrypt' || !salt || !hash) return false
    const derived = scryptSync(password, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    return derived.length === expected.length && timingSafeEqual(derived, expected)
  } catch {
    return false
  }
}
