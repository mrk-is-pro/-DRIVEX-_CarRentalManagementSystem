const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function setupAdmin() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || 'ruthvik2006@',
        database: process.env.DB_NAME || 'car_rental'
    });

    try {
        const hash = await bcrypt.hash('admin123', 10);
        
        // Ensure Admin exists or update password
        const [rows] = await pool.query("SELECT * FROM Admins WHERE email = 'admin@carrental.com'");
        
        if (rows.length === 0) {
            await pool.query(
                "INSERT INTO Admins (name, email, password) VALUES ('DriveX Admin', 'admin@carrental.com', ?)",
                [hash]
            );
            console.log('✅ Admin user created: admin@carrental.com / admin123');
        } else {
            await pool.query(
                "UPDATE Admins SET password = ? WHERE email = 'admin@carrental.com'",
                [hash]
            );
            console.log('✅ Admin password reset to: admin123');
        }
        process.exit(0);
    } catch(e) {
        console.error('❌ Error setting up admin:', e.message);
        process.exit(1);
    }
}

setupAdmin();
