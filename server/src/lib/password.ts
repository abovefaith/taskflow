import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

// Cost 12 ≈ 250ms per hash on modern hardware. Tests use the minimum to stay fast.
const ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

let dummyHash: Promise<string> | undefined;

/**
 * Hash of a random secret. Comparing against it when a user does not exist keeps login
 * response times uniform, so attackers can't enumerate registered emails by timing.
 */
export const getDummyHash = () => (dummyHash ??= hashPassword(randomUUID()));
