const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes

// Get all pets (with optional filtering)
app.get('/api/pets', (req, res) => {
    const { type } = req.query;
    let sql = "SELECT * FROM pets";
    let params = [];

    if (type && type !== 'all') {
        sql += " WHERE type = ?";
        params.push(type);
    }

    db.all(sql, params, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({
            message: "success",
            data: rows
        });
    });
});

// Submit Adoption Application
app.post('/api/adopt', (req, res) => {
    const { pet_id, applicant_name, email, message } = req.body;
    const sql = "INSERT INTO applications (pet_id, applicant_name, email, message) VALUES (?,?,?,?)";
    const params = [pet_id, applicant_name, email, message];

    db.run(sql, params, function (err, result) {
        if (err) {
            res.status(400).json({ error: err.message });
            return;
        }
        res.json({
            message: "Application submitted successfully!",
            id: this.lastID
        });
    });
});

// Newsletter Subscription (Mock)
app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;
    // In a real app, save to DB
    console.log(`New subscriber: ${email}`);
    res.json({ message: "Subscribed successfully!" });
});

// Serve frontend for any other route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
