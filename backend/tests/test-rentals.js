const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || 'ruthvik2006@',
        database: process.env.DB_NAME || 'car_rental'
    });

    const [rentals] = await pool.query("SELECT * FROM Rentals WHERE customer_id = 1");
    console.log(rentals);
    process.exit(0);
}
run();
