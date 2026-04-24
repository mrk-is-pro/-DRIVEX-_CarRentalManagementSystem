const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || 'ruthvik2006@',
        database: process.env.DB_NAME || 'car_rental'
    });

    try {
        console.log("Checking Customers:");
        const [customers] = await pool.query("SELECT * FROM Customers");
        for (const u of customers) {
            console.log(`Customer ${u.email}: valid_bcrypt=${u.password.startsWith('$2b$')}`);
        }

        console.log("\nChecking Admins:");
        const [admins] = await pool.query("SELECT * FROM Admins");
        for (const u of admins) {
            console.log(`Admin ${u.email}: valid_bcrypt=${u.password.startsWith('$2b$')}`);
        }
    } catch(err) {
        console.error("Error:", err);
    }
    
    process.exit(0);
}

run();
