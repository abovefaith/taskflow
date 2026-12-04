import { eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { users, type User } from '../../db/schema.js';
import { conflict, isUniqueViolation, unauthorized } from '../../lib/errors.js';
import { getDummyHash, hashPassword, verifyPassword } from '../../lib/password.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'createdAt'>;

const toPublic = ({ id, email, name, createdAt }: User): PublicUser => ({
  id,
  email,
  name,
  createdAt,
});

export class AuthService {
  constructor(private readonly db: Database) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    try {
      const [user] = await this.db
        .insert(users)
        .values({ name: input.name, email: input.email, passwordHash })
        .returning();
      return toPublic(user!);
    } catch (err) {
      // Relying on the unique index (not a pre-check) avoids a race between two signups.
      if (isUniqueViolation(err)) throw conflict('An account with this email already exists');
      throw err;
    }
  }

  async login(input: LoginInput): Promise<PublicUser> {
    const user = await this.findByEmail(input.email);
    const ok = await verifyPassword(input.password, user?.passwordHash ?? (await getDummyHash()));
    if (!user || !ok) throw unauthorized('Invalid email or password');
    return toPublic(user);
  }

  async getById(id: string): Promise<PublicUser | null> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user ? toPublic(user) : null;
  }

  private async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(sql`lower(${users.email})`, email.toLowerCase()))
      .limit(1);
    return user;
  }
}
