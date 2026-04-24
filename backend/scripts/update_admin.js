const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function updateAdmin() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASS || 'ruthvik2006@',
            database: process.env.DB_NAME || 'car_rental'
        });
        const hash = await bcrypt.hash('admin123', 10);
        await pool.query("UPDATE Admins SET password = ? WHERE email = 'admin@carrental.com'", [hash]);
        console.log('Admin password updated to admin123 successfully.');
        process.exit(0);
    } catch(e) {
        console.error(e);
        process.exit(1);
    }
}
updateAdmin();
