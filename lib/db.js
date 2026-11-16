import "server-only";

import mysql from "mysql2/promise";

let pool;

export function getDatabase() {
  if (pool) return pool;

  const { MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD } = process.env;
  if (!MYSQL_HOST || !MYSQL_USER || MYSQL_PASSWORD === undefined) {
    const error = new Error("MYSQL_HOST, MYSQL_USER, and MYSQL_PASSWORD must be configured.");
    error.code = "MYSQL_CONFIG_MISSING";
    throw error;
  }

  pool = mysql.createPool({
    host: MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE || "lincolntask",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  return pool;
}
