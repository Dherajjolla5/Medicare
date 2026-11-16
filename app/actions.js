"use server";

import { cookies } from "next/headers";
import {
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
  validateSessionConfig,
  verifyPassword
} from "../lib/session";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map();

function readText(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function accountSetupError(error, operation) {
  switch (error?.code) {
    case "MYSQL_CONFIG_MISSING":
      return "MySQL settings are missing. Add MYSQL_HOST, MYSQL_USER, and MYSQL_PASSWORD to .env.local, then restart the server.";
    case "SESSION_SECRET_MISSING":
      return "SESSION_SECRET is missing or too short. Add a secret of at least 32 characters to .env.local, then restart the server.";
    case "ADMIN_AUTH_CONFIG_MISSING":
      return "ADMIN_USERNAME and ADMIN_PASSWORD_HASH must be configured in .env.local before staff can sign in.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
      return "Cannot connect to MySQL. Start the MySQL service and check MYSQL_HOST and MYSQL_PORT.";
    case "ER_ACCESS_DENIED_ERROR":
      return "MySQL rejected the credentials. Check MYSQL_USER and MYSQL_PASSWORD in .env.local.";
    case "ER_BAD_DB_ERROR":
      return "The MySQL database was not found. Check MYSQL_DATABASE in .env.local.";
    case "ER_NO_SUCH_TABLE":
      return "The `register` table was not found in the selected database.";
    case "ER_BAD_FIELD_ERROR":
      return "The `register` table must contain name, email, phone, username, and password columns.";
    case "ER_DATA_TOO_LONG":
      return "A database column is too small. Set the password column to VARCHAR(255) or larger.";
    default:
      return `${operation} could not be completed. Check the server terminal for the database error.`;
  }
}

export async function registerAccount(formData) {
  void formData;
  return { error: "Registration is disabled. Contact the clinic administrator for access." };
}

export async function loginAccount(formData) {
  const username = readText(formData, "username").trim();
  const password = readText(formData, "password");
  if (!username || !password || username.length > 64 || password.length > 128) {
    return { error: "Invalid username or password." };
  }

  try {
    validateSessionConfig();
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminUsername || !adminPasswordHash) {
      const error = new Error("Admin sign-in settings are missing.");
      error.code = "ADMIN_AUTH_CONFIG_MISSING";
      throw error;
    }

    const usernameKey = username.toLowerCase();
    const now = Date.now();
    const previousAttempts = loginAttempts.get(usernameKey);
    if (previousAttempts && now - previousAttempts.startedAt >= LOGIN_WINDOW_MS) {
      loginAttempts.delete(usernameKey);
    }
    const attempts = loginAttempts.get(usernameKey);
    if (attempts?.count >= MAX_LOGIN_ATTEMPTS) {
      return { error: "Too many sign-in attempts. Please try again in 15 minutes." };
    }

    const passwordMatches = await verifyPassword(password, adminPasswordHash);
    if (usernameKey !== adminUsername.trim().toLowerCase() || !passwordMatches) {
      const current = loginAttempts.get(usernameKey);
      if (!current && loginAttempts.size >= 5000) {
        loginAttempts.delete(loginAttempts.keys().next().value);
      }
      loginAttempts.set(usernameKey, {
        startedAt: current?.startedAt || now,
        count: (current?.count || 0) + 1
      });
      return { error: "Invalid username or password." };
    }

    loginAttempts.delete(usernameKey);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, createSessionToken({ username: adminUsername.trim() }), sessionCookieOptions());
    return { success: true };
  } catch (error) {
    console.error("Login failed:", error);
    return { error: accountSetupError(error, "Sign in") };
  }
}

export async function logoutAccount() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}
