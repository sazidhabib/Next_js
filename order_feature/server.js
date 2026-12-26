require('dotenv').config();
const path = require('path');
const express = require('express');
const { getDbStatus, getPool } = require('./src/db');
const orderService = require('./src/services/orderService');

const app = express();
const PORT = Number.parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Health & DB status
app.get('/api/health', async (_req, res) => {
  await getPool();
  res.json({ ok: true, db: getDbStatus() });
});

// Get available tables
app.get('/api/tables', async (_req, res) => {
  try {
    const data = await orderService.getTables();
    res.json(data);
  } catch (err) {
    console.error('GET /api/tables failed:', err);
    res.status(500).json({ error: 'Failed to load dining tables.' });
  }
});

// Get available drinks with prices
app.get('/api/drinks', async (_req, res) => {
  try {
    const data = await orderService.getDrinks();
    res.json(data);
  } catch (err) {
    console.error('GET /api/drinks failed:', err);
    res.status(500).json({ error: 'Failed to load drinks menu.' });
  }
});

// Create order & generate invoice
app.post('/api/orders', async (req, res) => {
  try {
    const { tableNumber, items } = req.body || {};
    const parsedTable = Number.parseInt(tableNumber, 10);

    if (!Number.isInteger(parsedTable) || parsedTable <= 0) {
      return res.status(422).json({ error: 'Please select a valid table number.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(422).json({ error: 'Please select at least one drink before placing an order.' });
    }

    const order = await orderService.createOrder(parsedTable, items);
    res.status(201).json(order);
  } catch (err) {
    const status = err.statusCode || 500;
    if (status === 500) {
      console.error('POST /api/orders failed:', err);
    }
    res.status(status).json({ error: err.message || 'Failed to save order.' });
  }
});

// Get recent orders
app.get('/api/orders', async (req, res) => {
  try {
    const data = await orderService.getRecentOrders(req.query.limit);
    res.json(data);
  } catch (err) {
    console.error('GET /api/orders failed:', err);
    res.status(500).json({ error: 'Failed to load recent orders.' });
  }
});

// Fallback to index.html for root
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Drinks Ordering System running at http://localhost:${PORT}`);
  getPool();
});
