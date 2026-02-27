
import pg from "pg";
const { Pool } = pg;

// Try using explicit credentials
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'Shri@190',
    port: 5432,
});

async function testConnection() {
    try {
        console.log("Testing database connection...");
        const client = await pool.connect();
        console.log("Successfully connected to the database.");
        const res = await client.query('SELECT NOW()');
        console.log("Database time:", res.rows[0].now);
        client.release();
        process.exit(0);
    } catch (err) {
        console.error("Database connection failed:", err.message);
        process.exit(1);
    }
}

testConnection();
