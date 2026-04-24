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
        console.log("Checking Customers...");
        const [users] = await pool.query("SELECT * FROM Customers");
        for (const u of users) {
            if (!u.password.startsWith('$2b$')) {
                const salt = await bcrypt.genSalt(10);
                const hashed = await bcrypt.hash(u.password, salt);
                await pool.query("UPDATE Customers SET password = ? WHERE customer_id = ?", [hashed, u.customer_id]);
                console.log(`Updated password for Customer ${u.email}`);
            }
        }
        console.log("Customer passwords hashed successfully.");

        console.log("Checking Admins...");
        const [admins] = await pool.query("SELECT * FROM Admins");
        for (const a of admins) {
            if (!a.password.startsWith('$2b$')) {
                const salt = await bcrypt.genSalt(10);
                const hashed = await bcrypt.hash(a.password, salt);
                await pool.query("UPDATE Admins SET password = ? WHERE admin_id = ?", [hashed, a.admin_id]);
                console.log(`Updated password for Admin ${a.email}`);
            }
        }
        console.log("Admin passwords hashed successfully.");
    } catch(err) {
        console.error("Error updating passwords:", err);
    }
    
    process.exit(0);
}

run();
