import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  charset: "utf8mb4_general_ci",
  timezone: "Z",
});

export async function query(sql: string, values: any[] = []) {
  const [rows] = await pool.query(sql, values);
  return rows as any[];
}

// Add this line
export default pool;
