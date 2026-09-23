require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

// Start Server immediately, then attempt DB connection
app.listen(PORT, () => {
  console.log(`[Backend API] Running on http://localhost:${PORT}`);
  connectDB();
});
