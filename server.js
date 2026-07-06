require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // allows us to read JSON data sent in requests

// Serve frontend files from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// Routes (we'll build these next)
app.use('/api/leads', require('./routes/leads'));
app.use('/api/auth', require('./routes/auth'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});