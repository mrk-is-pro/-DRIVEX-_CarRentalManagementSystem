const jwt = require('jsonwebtoken');
require('dotenv').config();

const token = jwt.sign({ id: 1, role: 'customer' }, process.env.JWT_SECRET, { expiresIn: '1d' });

fetch('http://localhost:3000/api/rentals/7/cancel', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    }
}).then(res => res.json()).then(data => {
    console.log("Response:", data);
}).catch(err => {
    console.error("Error:", err);
});
