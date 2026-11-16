"use server";

import { cookies } from "next/headers";
import { getDatabase } from "../lib/db";
import { SESSION_COOKIE, verifySessionToken } from "../lib/session";

let contactTableReady;

async function ensureContactTable() {
  const database = getDatabase();
  if (!contactTableReady) {
    contactTableReady = database.execute(`
      CREATE TABLE IF NOT EXISTS \`clinic_contact_messages\` (
        \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(150) NOT NULL,
        \`email\` VARCHAR(254) NOT NULL,
        \`message\` TEXT NOT NULL,
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        KEY \`idx_clinic_contact_messages_created_at\` (\`created_at\`)
      ) ENGINE=InnoDB
    `).catch((error) => {
      contactTableReady = null;
      throw error;
    });
  }
  await contactTableReady;
  return database;
}

export async function createContactMessage(input) {
  if (!input || typeof input !== "object" ||
      typeof input.name !== "string" ||
      typeof input.email !== "string" ||
      typeof input.message !== "string") {
    throw new Error("Please provide your name, email, and message.");
  }

  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  if (!name || name.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !message || message.length > 5000) {
    throw new Error("Please enter a valid name, email, and message.");
  }

  const database = await ensureContactTable();
  await database.execute(
    "INSERT INTO `clinic_contact_messages` (`name`, `email`, `message`) VALUES (?, ?, ?)",
    [name, email, message]
  );
  return { success: true };
}

export async function listClinicContactMessages() {
  const cookieStore = await cookies();
  if (!verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)) {
    throw new Error("You must be signed in to view contact messages.");
  }

  const database = await ensureContactTable();
  const [rows] = await database.execute(`
    SELECT \`id\`, \`name\`, \`email\`, \`message\`,
      DATE_FORMAT(\`created_at\`, '%Y-%m-%d %H:%i:%s') AS \`createdAt\`
    FROM \`clinic_contact_messages\`
    ORDER BY \`created_at\` DESC, \`id\` DESC
  `);
  return rows.map((row) => ({ ...row, id: Number(row.id) }));
}
