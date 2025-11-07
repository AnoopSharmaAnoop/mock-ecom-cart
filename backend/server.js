// Simple Express server with SQLite persistence
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DB_FILE = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(DB_FILE);

// Init tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, name TEXT, price REAL, description TEXT, image TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS cart (
    id TEXT PRIMARY KEY, productId TEXT, qty INTEGER
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS receipts (
    id TEXT PRIMARY KEY, data TEXT, total REAL, createdAt TEXT
  )`);

  // Seed products if empty
  db.get("SELECT COUNT(*) as c FROM products", (err, row) => {
    if(err) return console.error(err);
    if(row.c === 0){
      const items = [
        {id: 'p1', name: 'Vibe T-Shirt', price: 19.99, description: 'Soft cotton tee', image: ''},
        {id: 'p2', name: 'Vibe Hoodie', price: 39.99, description: 'Warm hoodie', image: ''},
        {id: 'p3', name: 'Vibe Cap', price: 12.49, description: 'Stylish cap', image: ''},
        {id: 'p4', name: 'Vibe Sneakers', price: 79.99, description: 'Comfort shoes', image: ''},
        {id: 'p5', name: 'Vibe Backpack', price: 49.50, description: 'Durable backpack', image: ''}
      ];
      const stmt = db.prepare("INSERT INTO products (id,name,price,description,image) VALUES (?,?,?,?,?)");
      items.forEach(it => stmt.run(it.id, it.name, it.price, it.description, it.image));
      stmt.finalize();
    }
  });
});

// GET /api/products
app.get('/api/products', (req, res) => {
  db.all("SELECT * FROM products", (err, rows) => {
    if(err) return res.status(500).json({error: err.message});
    res.json(rows);
  });
});

// GET /api/cart
app.get('/api/cart', (req, res) => {
  const sql = `SELECT c.id as id, c.productId as productId, c.qty as qty, p.name, p.price
               FROM cart c JOIN products p ON c.productId = p.id`;
  db.all(sql, (err, rows) => {
    if(err) return res.status(500).json({error: err.message});
    const total = rows.reduce((s,r)=> s + r.price * r.qty, 0);
    res.json({items: rows, total: parseFloat(total.toFixed(2))});
  });
});

// POST /api/cart  add {productId, qty}
app.post('/api/cart', (req, res) => {
  const {productId, qty} = req.body;
  if(!productId || !qty) return res.status(400).json({error:'productId and qty required'});
  // If item exists, update qty
  db.get("SELECT * FROM cart WHERE productId = ?", [productId], (err, row) => {
    if(err) return res.status(500).json({error: err.message});
    if(row){
      const newQty = row.qty + qty;
      db.run("UPDATE cart SET qty = ? WHERE id = ?", [newQty, row.id], function(err2){
        if(err2) return res.status(500).json({error: err2.message});
        res.json({id: row.id, productId, qty: newQty});
      });
    } else {
      const id = uuidv4();
      db.run("INSERT INTO cart (id,productId,qty) VALUES (?,?,?)", [id, productId, qty], function(err3){
        if(err3) return res.status(500).json({error: err3.message});
        res.status(201).json({id, productId, qty});
      });
    }
  });
});

// DELETE /api/cart/:id
app.delete('/api/cart/:id', (req, res) => {
  const id = req.params.id;
  db.run("DELETE FROM cart WHERE id = ?", [id], function(err){
    if(err) return res.status(500).json({error: err.message});
    res.json({deleted: this.changes});
  });
});

// PUT /api/cart/:id  update qty
app.put('/api/cart/:id', (req, res) => {
  const id = req.params.id;
  const {qty} = req.body;
  if(qty == null) return res.status(400).json({error:'qty required'});
  db.run("UPDATE cart SET qty = ? WHERE id = ?", [qty, id], function(err){
    if(err) return res.status(500).json({error: err.message});
    res.json({updated: this.changes});
  });
});

// POST /api/checkout {cartItems, name, email}
app.post('/api/checkout', (req, res) => {
  const {cartItems, name, email} = req.body;
  if(!cartItems || !Array.isArray(cartItems)) return res.status(400).json({error:'cartItems array required'});
  // compute total using product prices
  const placeholders = cartItems.map(_=>'?').join(',');
  const ids = cartItems.map(ci=>ci.productId);
  if(ids.length === 0) return res.status(400).json({error:'cart empty'});
  db.all(`SELECT id, price, name FROM products WHERE id IN (${placeholders})`, ids, (err, rows) => {
    if(err) return res.status(500).json({error: err.message});
    const priceMap = {};
    rows.forEach(r=> priceMap[r.id] = {price: r.price, name: r.name});
    let total = 0;
    cartItems.forEach(ci => {
      const p = priceMap[ci.productId];
      if(p) total += p.price * ci.qty;
    });
    total = parseFloat(total.toFixed(2));
    const receipt = {id: uuidv4(), name: name||'Guest', email: email||'', items: cartItems, total, timestamp: new Date().toISOString()};
    db.run("INSERT INTO receipts (id,data,total,createdAt) VALUES (?,?,?,?)", [receipt.id, JSON.stringify(receipt), total, receipt.timestamp]);
    // clear cart
    db.run("DELETE FROM cart", [], function(){});
    res.json({receipt});
  });
});

// Simple route to get receipts (admin)
app.get('/api/receipts', (req, res) => {
  db.all("SELECT * FROM receipts ORDER BY createdAt DESC", (err, rows) => {
    if(err) return res.status(500).json({error: err.message});
    res.json(rows.map(r => ({id:r.id, total:r.total, createdAt:r.createdAt, data: JSON.parse(r.data)})));
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log('Server running on port', PORT));