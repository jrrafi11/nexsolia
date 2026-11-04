import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getPool, ensureInit } from "./db";

export type UserRole =
  | "super_admin"
  | "admin"
  | "product_manager"
  | "order_manager"
  | "viewer";

export interface DbUser {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  salt: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export type DbUserSafe = Omit<DbUser, "password_hash" | "salt">;

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  is_active?: boolean;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  is_active?: boolean;
}

const USERS_STORE_PATH = path.join(process.cwd(), "src", "data", "users-store.json");

/**
 * Standard Node.js crypto scrypt password hashing
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    const testHash = crypto.scryptSync(password, salt, 64).toString("hex");
    const testBuffer = Buffer.from(testHash);
    const hashBuffer = Buffer.from(hash);
    if (testBuffer.length !== hashBuffer.length) return false;
    return crypto.timingSafeEqual(testBuffer, hashBuffer);
  } catch {
    return false;
  }
}

/**
 * Local JSON Store fallback functions
 */
function readLocalUsers(): DbUser[] {
  try {
    if (!fs.existsSync(USERS_STORE_PATH)) {
      return [];
    }
    const data = fs.readFileSync(USERS_STORE_PATH, "utf-8");
    return JSON.parse(data) || [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: DbUser[]): void {
  try {
    const dir = path.dirname(USERS_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(USERS_STORE_PATH, JSON.stringify(users, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write to users store:", err);
  }
}

/**
 * Ensures table and default super admin exists
 */
export async function ensureUsersTableAndSeed(): Promise<void> {
  const defaultPassword = process.env.ADMIN_PASSWORD || "Nexsolia@Admin2026!";
  const pool = getPool();

  if (pool) {
    try {
      const client = await pool.connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS nexsolia_users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role VARCHAR(50) NOT NULL DEFAULT 'admin',
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            last_login_at TIMESTAMPTZ
          );
        `);

        // Check if any user exists
        const countRes = await client.query("SELECT COUNT(*) FROM nexsolia_users");
        const count = parseInt(countRes.rows[0].count, 10);

        if (count === 0) {
          const { hash, salt } = hashPassword(defaultPassword);
          await client.query(
            `INSERT INTO nexsolia_users (name, email, password_hash, salt, role, is_active, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
            ["Super Admin", "admin@nexsolia.com", hash, salt, "super_admin", true]
          );
          console.log("Seeded default super admin in PostgreSQL: admin@nexsolia.com");
        }
      } finally {
        client.release();
      }
      return;
    } catch (err) {
      console.warn("Postgres users init failed, falling back to local store:", err);
    }
  }

  // Fallback to local store
  const localUsers = readLocalUsers();
  if (localUsers.length === 0) {
    const { hash, salt } = hashPassword(defaultPassword);
    const initialUser: DbUser = {
      id: 1,
      name: "Super Admin",
      email: "admin@nexsolia.com",
      password_hash: hash,
      salt: salt,
      role: "super_admin",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_login_at: null,
    };
    writeLocalUsers([initialUser]);
    console.log("Seeded default super admin in local store: admin@nexsolia.com");
  }
}

/**
 * Safe conversion omitting sensitive credential hashes
 */
function toSafeUser(user: DbUser): DbUserSafe {
  const { password_hash, salt, ...safe } = user;
  return safe;
}

/**
 * Fetch all users
 */
export async function getAllUsers(): Promise<DbUserSafe[]> {
  await ensureInit();
  await ensureUsersTableAndSeed();

  const pool = getPool();
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT id, name, email, role, is_active, created_at, updated_at, last_login_at
         FROM nexsolia_users
         ORDER BY id ASC`
      );
      return res.rows.map((r: any) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role as UserRole,
        is_active: r.is_active,
        created_at: r.created_at ? new Date(r.created_at).toISOString() : "",
        updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : "",
        last_login_at: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
      }));
    } catch {
      // Fallback below
    }
  }

  const local = readLocalUsers();
  return local.map(toSafeUser);
}

/**
 * Fetch user by ID
 */
export async function getUserById(id: number): Promise<DbUserSafe | null> {
  await ensureInit();
  await ensureUsersTableAndSeed();

  const pool = getPool();
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT id, name, email, role, is_active, created_at, updated_at, last_login_at
         FROM nexsolia_users
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role as UserRole,
        is_active: r.is_active,
        created_at: r.created_at ? new Date(r.created_at).toISOString() : "",
        updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : "",
        last_login_at: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
      };
    } catch {
      // Fallback
    }
  }

  const local = readLocalUsers();
  const u = local.find((x) => x.id === id);
  return u ? toSafeUser(u) : null;
}

/**
 * Fetch raw user for authentication (includes hash & salt)
 */
export async function getUserByEmailOrUsername(emailOrUsername: string): Promise<DbUser | null> {
  await ensureInit();
  await ensureUsersTableAndSeed();

  const query = emailOrUsername.trim().toLowerCase();
  const pool = getPool();
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT *
         FROM nexsolia_users
         WHERE LOWER(email) = $1 OR (LOWER($1) = 'admin' AND role = 'super_admin')
         ORDER BY id ASC
         LIMIT 1`,
        [query]
      );
      if (res.rows.length > 0) {
        return res.rows[0] as DbUser;
      }
    } catch {
      // Fallback
    }
  }

  const local = readLocalUsers();
  const found = local.find(
    (u) =>
      u.email.toLowerCase() === query ||
      (query === "admin" && u.role === "super_admin")
  );
  return found || null;
}

/**
 * Authenticates user credentials
 */
export async function verifyUserCredentials(
  emailOrUsername: string,
  password: string
): Promise<DbUserSafe | null> {
  if (!password) return null;

  // If email is not specified or blank, default to 'admin'
  const identifier = emailOrUsername?.trim() || "admin";
  const user = await getUserByEmailOrUsername(identifier);

  if (!user) return null;
  if (!user.is_active) return null;

  const valid = verifyPassword(password, user.password_hash, user.salt);
  if (!valid) return null;

  // Update last login timestamp asynchronously
  recordUserLogin(user.id).catch(() => {});

  return toSafeUser(user);
}

/**
 * Records last login timestamp
 */
export async function recordUserLogin(id: number): Promise<void> {
  const pool = getPool();
  if (pool) {
    try {
      await pool.query(
        `UPDATE nexsolia_users SET last_login_at = NOW() WHERE id = $1`,
        [id]
      );
      return;
    } catch {
      // Fallback
    }
  }

  const local = readLocalUsers();
  const idx = local.findIndex((u) => u.id === id);
  if (idx !== -1) {
    local[idx].last_login_at = new Date().toISOString();
    writeLocalUsers(local);
  }
}

/**
 * Create a new user
 */
export async function createUser(data: CreateUserInput): Promise<{ user?: DbUserSafe; error?: string }> {
  await ensureInit();
  await ensureUsersTableAndSeed();

  const name = data.name.trim();
  const email = data.email.trim().toLowerCase();
  const { password, role, is_active = true } = data;

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required." };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters long." };
  }

  const validRoles: UserRole[] = [
    "super_admin",
    "admin",
    "product_manager",
    "order_manager",
    "viewer",
  ];
  if (!validRoles.includes(role)) {
    return { error: "Invalid role specified." };
  }

  // Check email uniqueness
  const existing = await getUserByEmailOrUsername(email);
  if (existing) {
    return { error: "A user with this email address already exists." };
  }

  const { hash, salt } = hashPassword(password);
  const pool = getPool();

  if (pool) {
    try {
      const res = await pool.query(
        `INSERT INTO nexsolia_users (name, email, password_hash, salt, role, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
         RETURNING id, name, email, role, is_active, created_at, updated_at, last_login_at`,
        [name, email, hash, salt, role, is_active]
      );
      const r = res.rows[0];
      return {
        user: {
          id: r.id,
          name: r.name,
          email: r.email,
          role: r.role as UserRole,
          is_active: r.is_active,
          created_at: new Date(r.created_at).toISOString(),
          updated_at: new Date(r.updated_at).toISOString(),
          last_login_at: null,
        },
      };
    } catch (err: any) {
      if (err.code === "23505") {
        return { error: "A user with this email address already exists." };
      }
      return { error: `Failed to create user in database: ${err.message}` };
    }
  }

  // Fallback to local
  const local = readLocalUsers();
  const nextId = local.length > 0 ? Math.max(...local.map((u) => u.id)) + 1 : 1;
  const newUser: DbUser = {
    id: nextId,
    name,
    email,
    password_hash: hash,
    salt,
    role,
    is_active,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    last_login_at: null,
  };
  local.push(newUser);
  writeLocalUsers(local);
  return { user: toSafeUser(newUser) };
}

/**
 * Update user
 */
export async function updateUser(
  id: number,
  data: UpdateUserInput
): Promise<{ user?: DbUserSafe; error?: string }> {
  await ensureInit();
  await ensureUsersTableAndSeed();

  const pool = getPool();
  if (pool) {
    try {
      // Fetch existing user to safeguard
      const existRes = await pool.query(
        `SELECT * FROM nexsolia_users WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (existRes.rows.length === 0) {
        return { error: "User not found." };
      }
      const existing = existRes.rows[0];

      // Safeguard: Ensure at least one active super_admin remains
      if (
        existing.role === "super_admin" &&
        ((data.role && data.role !== "super_admin") || data.is_active === false)
      ) {
        const superCountRes = await pool.query(
          `SELECT COUNT(*) FROM nexsolia_users WHERE role = 'super_admin' AND is_active = true AND id != $1`,
          [id]
        );
        const count = parseInt(superCountRes.rows[0].count, 10);
        if (count === 0) {
          return {
            error:
              "Cannot demote or deactivate the only remaining active Super Admin.",
          };
        }
      }

      const updates: string[] = ["updated_at = NOW()"];
      const values: any[] = [];
      let paramIdx = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIdx++}`);
        values.push(data.name.trim());
      }
      if (data.email !== undefined) {
        updates.push(`email = $${paramIdx++}`);
        values.push(data.email.trim().toLowerCase());
      }
      if (data.role !== undefined) {
        updates.push(`role = $${paramIdx++}`);
        values.push(data.role);
      }
      if (data.is_active !== undefined) {
        updates.push(`is_active = $${paramIdx++}`);
        values.push(data.is_active);
      }
      if (data.password) {
        if (data.password.length < 6) {
          return { error: "Password must be at least 6 characters long." };
        }
        const { hash, salt } = hashPassword(data.password);
        updates.push(`password_hash = $${paramIdx++}`);
        values.push(hash);
        updates.push(`salt = $${paramIdx++}`);
        values.push(salt);
      }

      values.push(id);
      const query = `
        UPDATE nexsolia_users
        SET ${updates.join(", ")}
        WHERE id = $${paramIdx}
        RETURNING id, name, email, role, is_active, created_at, updated_at, last_login_at
      `;

      const res = await pool.query(query, values);
      const r = res.rows[0];
      return {
        user: {
          id: r.id,
          name: r.name,
          email: r.email,
          role: r.role as UserRole,
          is_active: r.is_active,
          created_at: new Date(r.created_at).toISOString(),
          updated_at: new Date(r.updated_at).toISOString(),
          last_login_at: r.last_login_at
            ? new Date(r.last_login_at).toISOString()
            : null,
        },
      };
    } catch (err: any) {
      if (err.code === "23505") {
        return { error: "A user with this email address already exists." };
      }
      return { error: `Failed to update user: ${err.message}` };
    }
  }

  // Local fallback
  const local = readLocalUsers();
  const idx = local.findIndex((u) => u.id === id);
  if (idx === -1) return { error: "User not found." };

  const current = local[idx];
  if (
    current.role === "super_admin" &&
    ((data.role && data.role !== "super_admin") || data.is_active === false)
  ) {
    const otherSupers = local.filter(
      (u) => u.role === "super_admin" && u.is_active && u.id !== id
    );
    if (otherSupers.length === 0) {
      return {
        error:
          "Cannot demote or deactivate the only remaining active Super Admin.",
      };
    }
  }

  if (data.name !== undefined) current.name = data.name.trim();
  if (data.email !== undefined) current.email = data.email.trim().toLowerCase();
  if (data.role !== undefined) current.role = data.role;
  if (data.is_active !== undefined) current.is_active = data.is_active;
  if (data.password) {
    if (data.password.length < 6) {
      return { error: "Password must be at least 6 characters long." };
    }
    const { hash, salt } = hashPassword(data.password);
    current.password_hash = hash;
    current.salt = salt;
  }
  current.updated_at = new Date().toISOString();
  writeLocalUsers(local);
  return { user: toSafeUser(current) };
}

/**
 * Delete a user
 */
export async function deleteUser(
  id: number,
  currentUserId?: number
): Promise<{ success: boolean; error?: string }> {
  if (currentUserId && id === currentUserId) {
    return { success: false, error: "You cannot delete your own account." };
  }

  await ensureInit();
  await ensureUsersTableAndSeed();

  const pool = getPool();
  if (pool) {
    try {
      const existRes = await pool.query(
        `SELECT role FROM nexsolia_users WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (existRes.rows.length === 0) {
        return { success: false, error: "User not found." };
      }

      if (existRes.rows[0].role === "super_admin") {
        const countRes = await pool.query(
          `SELECT COUNT(*) FROM nexsolia_users WHERE role = 'super_admin' AND id != $1`,
          [id]
        );
        const count = parseInt(countRes.rows[0].count, 10);
        if (count === 0) {
          return {
            success: false,
            error: "Cannot delete the last remaining Super Admin.",
          };
        }
      }

      await pool.query(`DELETE FROM nexsolia_users WHERE id = $1`, [id]);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: `Failed to delete user: ${err.message}` };
    }
  }

  // Local fallback
  const local = readLocalUsers();
  const idx = local.findIndex((u) => u.id === id);
  if (idx === -1) return { success: false, error: "User not found." };

  if (local[idx].role === "super_admin") {
    const remainingSupers = local.filter(
      (u) => u.role === "super_admin" && u.id !== id
    );
    if (remainingSupers.length === 0) {
      return {
        success: false,
        error: "Cannot delete the last remaining Super Admin.",
      };
    }
  }

  local.splice(idx, 1);
  writeLocalUsers(local);
  return { success: true };
}

