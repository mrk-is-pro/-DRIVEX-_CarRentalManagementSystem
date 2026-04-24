require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(require('path').join(__dirname, '../frontend')));

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || 'ruthvik2006@',
    database: process.env.DB_NAME || 'car_rental',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && (authHeader.split(' ')[1] || authHeader);
    
    if (!token) return res.status(401).json({ error: 'Access Denied. No token provided.' });
    
    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) { 
        res.status(401).json({ error: 'Invalid or expired token.' }); 
    }
};

const verifyAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') { 
        return res.status(403).json({ error: 'Access Denied. Admins only.' }); 
    }
    next();
};

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
    const { name, phone_no, license_no, email, password } = req.body;
    try {
        const [existing] = await pool.query("SELECT * FROM Customers WHERE email = ?", [email]);
        if (existing.length > 0) return res.status(400).json({ error: 'Email already exists' });
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        await pool.query(
            "INSERT INTO Customers (name, phone_no, license_no, email, password) VALUES (?, ?, ?, ?, ?)",
            [name, phone_no, license_no || 'PENDING', email, hashedPassword]
        );
        res.json({ message: 'Registration successful. You can now login.' });
    } catch (err) {
        if(err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Phone or License number already registered.'});
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password, role } = req.body;
    try {
        const table = role === 'admin' ? 'Admins' : 'Customers';
        const [users] = await pool.query(`SELECT * FROM ${table} WHERE email = ?`, [email]);
        
        if (users.length === 0) return res.status(400).json({ error: 'Invalid email or password' });
        
        if (table === 'Customers' && users[0].is_active === 0) {
            return res.status(403).json({ error: 'Account deactivated. Contact support.' });
        }

        const validPass = await bcrypt.compare(password, users[0].password);
        if (!validPass) return res.status(400).json({ error: 'Invalid email or password' });
        
        const idKey = role === 'admin' ? 'admin_id' : 'customer_id';
        const tokenPayload = { id: users[0][idKey], role: role };
            
        const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ 
            token, 
            user: { 
                name: users[0].name, 
                email: users[0].email, 
                role 
            } 
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/auth/profile', verifyToken, async (req, res) => {
    const { name, phone_no, license_no, password } = req.body;
    try {
        if(password) {
            const salt = await bcrypt.genSalt(10);
            const hashed = await bcrypt.hash(password, salt);
            await pool.query("UPDATE Customers SET name=?, phone_no=?, license_no=?, password=? WHERE customer_id=?", [name, phone_no, license_no, hashed, req.user.id]);
        } else {
            await pool.query("UPDATE Customers SET name=?, phone_no=?, license_no=? WHERE customer_id=?", [name, phone_no, license_no, req.user.id]);
        }
        res.json({message: 'Profile updated successfully.', requiresRelogin: !!password});
    } catch(err) { res.status(500).json({error: err.message}); }
});

// --- ADMIN ROUTES ---
app.get('/api/admin/stats', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [[cars]] = await pool.query("SELECT COUNT(*) as total_cars FROM Cars");
        const [[rentals]] = await pool.query("SELECT COUNT(*) as total_rentals, SUM(total_amount) as revenue FROM Rentals WHERE status != 'Cancelled'");
        
        res.json({
            total_cars: cars.total_cars || 0,
            total_bookings: rentals.total_rentals || 0,
            revenue: rentals.revenue || 0
        });
    } catch(err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/customers', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [customers] = await pool.query("SELECT customer_id, name, email, phone_no as phone, license_no, is_active FROM Customers ORDER BY customer_id DESC");
        res.json(customers);
    } catch(e) { res.status(500).json({error:e.message}); }
});

app.put('/api/admin/customers/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        await pool.query("UPDATE Customers SET is_active=? WHERE customer_id=?", [req.body.is_active, req.params.id]);
        res.json({ message: 'Customer status updated' });
    } catch(e) { res.status(500).json({error:e.message}); }
});

// --- CATEGORIES ROUTES ---
app.get('/api/categories', async (req, res) => {
    try {
        const [categories] = await pool.query("SELECT * FROM Categories");
        res.json(categories);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- CARS ROUTES ---
app.get('/api/cars', async (req, res) => {
    try {
        const { search, brand, minPrice, maxPrice, status, category_id } = req.query;
        let query = "SELECT Cars.*, Categories.category_name FROM Cars LEFT JOIN Categories ON Cars.category_id = Categories.category_id WHERE 1=1";
        const params = [];
        
        if (search) { query += " AND (Cars.model LIKE ? OR Cars.brand LIKE ?)"; params.push(`%${search}%`, `%${search}%`); }
        if (brand) { query += " AND Cars.brand = ?"; params.push(brand); }
        if (minPrice) { query += " AND Cars.price_per_day >= ?"; params.push(parseInt(minPrice)); }
        if (maxPrice) { query += " AND Cars.price_per_day <= ?"; params.push(parseInt(maxPrice)); }
        if (status) { query += " AND Cars.car_status = ?"; params.push(status); }
        if (category_id) { query += " AND Cars.category_id = ?"; params.push(parseInt(category_id)); }
        
        const [cars] = await pool.query(query, params);
        res.json(cars);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/cars', verifyToken, verifyAdmin, async (req, res) => {
    const { model, brand, price_per_day, car_status, image_url, description } = req.body;
    try {
        await pool.query(
            "INSERT INTO Cars (model, brand, price_per_day, car_status, image_url, description) VALUES (?, ?, ?, ?, ?, ?)",
            [model, brand, price_per_day, car_status || 'Available', image_url, description || '']
        );
        res.json({ message: 'Car added successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- BULK OPERATIONS ---
app.post('/api/cars/bulk', verifyToken, verifyAdmin, async (req, res) => {
    const cars = req.body; // Array of car objects
    if (!Array.isArray(cars)) return res.status(400).json({ error: 'Input must be an array of cars' });
    
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        for (const car of cars) {
            await conn.query(
                "INSERT INTO Cars (model, brand, price_per_day, car_status, image_url, description) VALUES (?, ?, ?, ?, ?, ?)",
                [car.model, car.brand, car.price_per_day, car.car_status || 'Available', car.image_url, car.description || '']
            );
        }
        await conn.commit();
        res.json({ message: `Successfully added ${cars.length} cars` });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        conn.release();
    }
});

app.delete('/api/cars/bulk', verifyToken, verifyAdmin, async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'ids must be a non-empty array of integers' });
    }
    // Convert to integers to prevent type mismatch errors (Truncated DOUBLE)
    const intIds = ids.map(id => parseInt(id, 10)).filter(n => !isNaN(n));
    if (intIds.length === 0) return res.status(400).json({ error: 'No valid integer IDs provided' });

    try {
        // Use spread placement for mysql2 IN clause: WHERE car_id IN (1,2,3)
        const placeholders = intIds.map(() => '?').join(',');
        await pool.query(`DELETE FROM Cars WHERE car_id IN (${placeholders})`, intIds);
        res.json({ message: `Successfully deleted ${intIds.length} car(s)` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/cars/:id', verifyToken, verifyAdmin, async (req, res) => {
    const { model, brand, price_per_day, car_status, image_url, description } = req.body;
    try {
        await pool.query(
            "UPDATE Cars SET model=?, brand=?, price_per_day=?, car_status=?, image_url=?, description=? WHERE car_id=?",
            [model, brand, price_per_day, car_status, image_url, description, req.params.id]
        );
        res.json({ message: 'Car updated successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/cars/:id', verifyToken, verifyAdmin, async (req, res) => {
    try {
        await pool.query("DELETE FROM Cars WHERE car_id=?", [req.params.id]);
        res.json({ message: 'Car deleted successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- RENTALS ROUTES ---
app.post('/api/rentals', verifyToken, async (req, res) => {
    const { car_id, start_date, end_date } = req.body;
    try {
        const bDate = new Date(start_date);
        const rDate = new Date(end_date);
        
        if (bDate > rDate) return res.status(400).json({ error: 'Return date must be after pickup date.' });
        if (bDate < new Date().setHours(0,0,0,0)) return res.status(400).json({ error: 'Cannot book in the past.' });

        const days = Math.ceil((rDate - bDate) / (1000 * 60 * 60 * 24)) || 1;
        
        const [cars] = await pool.query("SELECT * FROM Cars WHERE car_id=?", [car_id]);
        if (cars.length === 0) return res.status(404).json({ error: 'Car not found' });
        if (cars[0].car_status !== 'Available') return res.status(400).json({ error: 'Car is currently ' + cars[0].car_status });
        
        const total_amount = days * cars[0].price_per_day;
        
        const conn = await pool.getConnection();
        await conn.beginTransaction();
        try {
            const [result] = await conn.query(
                "INSERT INTO Rentals (car_id, customer_id, start_date, end_date, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)",
                [car_id, req.user.id, start_date, end_date, total_amount, 'Confirmed']
            );
            
            await conn.query(
                "INSERT INTO Payments (rental_id, amount, payment_date, payment_status) VALUES (?, ?, CURDATE(), 'Paid')",
                [result.insertId, total_amount]
            );
            
            await conn.query("UPDATE Cars SET car_status='Rented' WHERE car_id=?", [car_id]);
            await conn.commit();
            res.json({ message: 'Booking successful', total_amount });
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/rentals/:id/return', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [rentals] = await pool.query("SELECT * FROM Rentals WHERE rental_id=?", [req.params.id]);
        if (rentals.length === 0) return res.status(404).json({ error: 'Booking not found' });
        
        const conn = await pool.getConnection();
        await conn.beginTransaction();
        try {
            await conn.query("UPDATE Rentals SET status='Completed' WHERE rental_id=?", [req.params.id]);
            await conn.query("UPDATE Cars SET car_status='Available' WHERE car_id=?", [rentals[0].car_id]);
            await conn.commit();
            res.json({ message: 'Car returned successfully' });
        } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/rentals/:id/cancel', verifyToken, async (req, res) => {
    try {
        const [rentals] = await pool.query("SELECT * FROM Rentals WHERE rental_id=? AND customer_id=?", [req.params.id, req.user.id]);
        if (rentals.length === 0) return res.status(404).json({ error: 'Booking not found or access denied.' });
        if (rentals[0].status !== 'Confirmed') return res.status(400).json({ error: 'Can only cancel active reservations.' });
        
        const conn = await pool.getConnection();
        await conn.beginTransaction();
        try {
            await conn.query("UPDATE Rentals SET status='Cancelled' WHERE rental_id=?", [req.params.id]);
            await conn.query("UPDATE Cars SET car_status='Available' WHERE car_id=?", [rentals[0].car_id]);
            await conn.commit();
            res.json({ message: 'Reservation terminated successfully.' });
        } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/rentals/my', verifyToken, async (req, res) => {
    try {
        const [rentals] = await pool.query(`
            SELECT b.*, c.model, c.brand, c.image_url 
            FROM Rentals b JOIN Cars c ON b.car_id = c.car_id
            WHERE b.customer_id = ? ORDER BY b.start_date DESC
        `, [req.user.id]);
        res.json(rentals);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/rentals', verifyToken, verifyAdmin, async (req, res) => {
    try {
        const [rentals] = await pool.query(`
            SELECT b.*, c.model, c.brand, u.name as customer_name, u.phone_no as phone, u.email
            FROM Rentals b
            JOIN Cars c ON b.car_id = c.car_id
            JOIN Customers u ON b.customer_id = u.customer_id
            ORDER BY b.start_date DESC
        `);
        res.json(rentals);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- REVIEWS ROUTES ---
app.get('/api/cars/:id/reviews', async (req, res) => {
    try {
        const [reviews] = await pool.query(`
            SELECT r.*, c.name as customer_name 
            FROM Reviews r 
            JOIN Rentals rent ON r.rental_id = rent.rental_id 
            JOIN Customers c ON r.customer_id = c.customer_id 
            WHERE rent.car_id = ?
            ORDER BY r.review_date DESC
        `, [req.params.id]);
        res.json(reviews);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reviews', verifyToken, async (req, res) => {
    const { rental_id, rating, comment } = req.body;
    try {
        const [rentals] = await pool.query("SELECT * FROM Rentals WHERE rental_id=? AND customer_id=?", [rental_id, req.user.id]);
        if (rentals.length === 0) return res.status(403).json({ error: 'Rental not found or access denied.' });
        if (rentals[0].status !== 'Completed') return res.status(400).json({ error: 'Can only review completed rentals.' });
        
        const [existing] = await pool.query("SELECT * FROM Reviews WHERE rental_id=?", [rental_id]);
        if (existing.length > 0) return res.status(400).json({ error: 'Review already submitted for this rental.' });
        
        await pool.query(
            "INSERT INTO Reviews (rental_id, customer_id, rating, comment, review_date) VALUES (?, ?, ?, ?, CURDATE())",
            [rental_id, req.user.id, rating, comment || '']
        );
        res.json({ message: 'Review submitted successfully.' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ──────────────────────────────────────────────────────────────
// GLOBAL HANDLERS — must be AFTER all routes
// ──────────────────────────────────────────────────────────────

// 404 handler: called when no route matched
// Always returns JSON so the frontend never gets an HTML page
app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// Global error handler: catches any unhandled errors thrown inside routes
// Ensures Express never sends an HTML error page (which breaks JSON.parse in fetch)
app.use((err, req, res, next) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));