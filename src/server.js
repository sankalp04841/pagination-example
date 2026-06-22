require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const productsRouter = require('./routes/products');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Fatal Error: MONGODB_URI is not defined in the environment.');
  process.exit(1);
}

app.use(cors({
  origin: 'https://pagination-example-sigma.vercel.app'
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Simple logger middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} (${ms}ms)`);
  });
  next();
});

// Serve the static React frontend from 'src/public'
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
app.use('/products', productsRouter);

// For any other routes, fall back to index.html to support single page app routing if requested
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'An unexpected error occurred'
  });
});

// Connect to MongoDB and start Express server
async function startServer() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB successfully.');

    app.listen(PORT, () => {
      console.log(`=========================================`);
      console.log(`Server is running in production mode!`);
      console.log(`Address: http://localhost:${PORT}`);
      console.log(`=========================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
