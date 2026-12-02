require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// MySQL Connection Pool (Works locally AND on Aiven/Render via Environment Variables)
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "bliss_flowers",
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    waitForConnections: true,
    connectionLimit: 10
});

// Verify MySQL Connection on Startup
db.getConnection((err, connection) => {
    if (err) {
        console.error("❌ MySQL Connection Error:", err.message);
    } else {
        console.log(`✅ Connected to MySQL Database (${process.env.DB_NAME || "bliss_flowers"})`);
        connection.release();
    }
});

// ==========================================
// 1. ORDERS & TRACKING APIs
// ==========================================

// API 1: Place a New Order (Customer Checkout + Payment Txn ID)
app.post("/api/orders", (req, res) => {
    const { customer_name, delivery_address, phone, payment_method, payment_txn_id, items, total_amount } = req.body;

    if (!customer_name || !delivery_address || !phone || !items || items.length === 0) {
        return res.status(400).json({ success: false, message: "Please fill all delivery details and add items to cart." });
    }

    const txnId = payment_txn_id || (payment_method === "Cash on Delivery" ? "COD-ON-DELIVERY" : "TXN-" + Date.now());
    const sql = `
        INSERT INTO orders (customer_name, delivery_address, phone, payment_method, payment_txn_id, items_json, total_amount)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [customer_name, delivery_address, phone, payment_method, txnId, JSON.stringify(items), total_amount], (err, result) => {
        if (err) {
            console.error("Error saving order:", err);
            return res.status(500).json({ success: false, message: "Database error while placing order." });
        }
        res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            orderId: result.insertId,
            txnId
        });
    });
});

// API 2: Get All Orders (Admin Dashboard)
app.get("/api/orders", (req, res) => {
    db.query("SELECT * FROM orders ORDER BY created_at DESC", (err, rows) => {
        if (err) {
            console.error("Error fetching orders:", err);
            return res.status(500).json({ success: false, message: "Failed to load orders." });
        }
        res.json(rows);
    });
});

// API 2B: Track Order by Order ID or Phone Number (Customer Storefront)
app.get("/api/orders/track/:query", (req, res) => {
    const q = req.params.query.trim().replace(/^#/, "");
    const sql = `
        SELECT id, customer_name, delivery_address, payment_method, payment_txn_id, items_json, total_amount, order_status, created_at
        FROM orders
        WHERE id = ? OR phone = ?
        ORDER BY created_at DESC
    `;
    db.query(sql, [q, q], (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: "Database error." });
        res.json({ success: true, orders: rows });
    });
});

// API 3: Update Order Status (Admin Dashboard)
app.patch("/api/orders/:id/status", (req, res) => {
    const { id } = req.params;
    const { order_status } = req.body;

    db.query("UPDATE orders SET order_status = ? WHERE id = ?", [order_status, id], (err) => {
        if (err) {
            console.error("Error updating status:", err);
            return res.status(500).json({ success: false, message: "Failed to update order status." });
        }
        res.json({ success: true, message: `Order #${id} updated to "${order_status}"` });
    });
});

// API 4: Delete an Order (Admin Dashboard)
app.delete("/api/orders/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM orders WHERE id = ?", [id], (err) => {
        if (err) {
            console.error("Error deleting order:", err);
            return res.status(500).json({ success: false, message: "Failed to delete order." });
        }
        res.json({ success: true, message: `Order #${id} deleted.` });
    });
});

// ==========================================
// 2. CONTACT FORM APIs
// ==========================================

// API 5: Submit Contact Message
app.post("/api/contact", (req, res) => {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: "Name, email, and message are required." });
    }

    const sql = "INSERT INTO contact_messages (name, email, phone, message) VALUES (?, ?, ?, ?)";
    db.query(sql, [name, email, phone || "", message], (err, result) => {
        if (err) {
            console.error("Error saving contact message:", err);
            return res.status(500).json({ success: false, message: "Database error saving message." });
        }
        res.status(201).json({
            success: true,
            message: "Message sent! Our florist team will reach out shortly.",
            messageId: result.insertId
        });
    });
});

// API 6: Get All Contact Messages (Admin Dashboard)
app.get("/api/contact", (req, res) => {
    db.query("SELECT * FROM contact_messages ORDER BY created_at DESC", (err, rows) => {
        if (err) {
            console.error("Error fetching messages:", err);
            return res.status(500).json({ success: false, message: "Failed to load messages." });
        }
        res.json(rows);
    });
});

// ==========================================
// 3. CUSTOMER AUTH & PROFILE APIs
// ==========================================

// API 7: Register New Customer
app.post("/api/auth/register", async (req, res) => {
    const { full_name, email, phone, password, default_address } = req.body;

    if (!full_name || !email || !phone || !password) {
        return res.status(400).json({ success: false, message: "All required fields must be filled." });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = "INSERT INTO users (full_name, email, phone, password_hash, default_address) VALUES (?, ?, ?, ?, ?)";

        db.query(sql, [full_name, email.toLowerCase(), phone, hashedPassword, default_address || ""], (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({ success: false, message: "Email is already registered. Please login." });
                }
                console.error("Register Error:", err);
                return res.status(500).json({ success: false, message: "Database error during registration." });
            }

            res.status(201).json({
                success: true,
                message: "Account created successfully!",
                user: {
                    id: result.insertId,
                    full_name,
                    email: email.toLowerCase(),
                    phone,
                    default_address: default_address || ""
                }
            });
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error hashing password." });
    }
});

// API 8: Customer Login
app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Please enter email and password." });
    }

    db.query("SELECT * FROM users WHERE email = ?", [email.toLowerCase()], async (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: "Database error." });
        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        res.json({
            success: true,
            message: `Welcome back, ${user.full_name}!`,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                default_address: user.default_address
            }
        });
    });
});

// API 9: Update Customer Profile (Address & Phone)
app.put("/api/auth/profile/:id", (req, res) => {
    const { id } = req.params;
    const { full_name, phone, default_address } = req.body;

    const sql = "UPDATE users SET full_name = ?, phone = ?, default_address = ? WHERE id = ?";
    db.query(sql, [full_name, phone, default_address, id], (err) => {
        if (err) return res.status(500).json({ success: false, message: "Could not update profile." });
        res.json({ success: true, message: "Profile updated!" });
    });
});

// API 10: Get Logged-in Customer's Order History by Phone
app.get("/api/users/:phone/orders", (req, res) => {
    const { phone } = req.params;
    db.query("SELECT * FROM orders WHERE phone = ? ORDER BY created_at DESC", [phone], (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: "Error fetching order history." });
        res.json({ success: true, orders: rows });
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`🌸 Bliss Flower Shop running at http://localhost:${PORT}`);
});