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
        const simplePassword = "123";
        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(simplePassword, salt);
        
        console.log(`Setting all passwords to '${simplePassword}'...`);
        
        const [customerResult] = await pool.query("UPDATE Customers SET password = ?", [hashed]);
        console.log(`Updated ${customerResult.affectedRows} Customers.`);
        
        const [adminResult] = await pool.query("UPDATE Admins SET password = ?", [hashed]);
        console.log(`Updated ${adminResult.affectedRows} Admins.`);
        
        console.log("All passwords have been updated successfully!");
    } catch(err) {
        console.error("Error:", err);
    }
    
    process.exit(0);
}

run();
