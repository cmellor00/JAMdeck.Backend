import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

// Debug log — hide the password in output
console.log(
    "🔍 DATABASE_URL from env:",
    process.env.DATABASE_URL
        ? process.env.DATABASE_URL.replace(/:.+@/, ":****@")
        : "❌ Not found"
);

if (!process.env.DATABASE_URL) {
    throw new Error("❌ DATABASE_URL is not defined. Check your .env file and make sure dotenv is loading.");
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : false
});

export default pool;
