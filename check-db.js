
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;

async function checkDb() {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
        console.error("DATABASE_URL not found in .env");
        process.exit(1);
    }

    // Try to decode the URL to handle cases like Shri%40190 -> Shri@190
    let decodedUrl = dbUrl;
    try {
        decodedUrl = decodeURIComponent(dbUrl);
    } catch (e) {
        // Ignore decoding errors
    }

    const dbName = decodedUrl.split('/').pop().split('?')[0];
    const baseUrl = decodedUrl.replace(/\/[^/]+$/, '/postgres');

    const client = new Client({ connectionString: baseUrl });

    try {
        await client.connect();
        console.log("Connected to PostgreSQL server.");

        const res = await client.query(`SELECT 1 FROM pg_database WHERE datname='${dbName}'`);
        if (res.rowCount === 0) {
            console.log(`Database '${dbName}' does not exist. Attempting to create...`);
            await client.query(`CREATE DATABASE ${dbName}`);
            console.log(`Database '${dbName}' created.`);
        } else {
            console.log(`Database '${dbName}' already exists.`);
        }
    } catch (err) {
        console.error("Error connecting to PostgreSQL:", err.message);
        process.exit(1);
    } finally {
        await client.end();
    }
}

checkDb();
