// Sirf local development ke liye (Netlify par netlify/functions/api.js chalta hai)
require('dotenv').config();
const app = require('./app');
const connect = require('./db');

const port = process.env.PORT || 5000;
connect()
  .then(() => app.listen(port, () => console.log(`API ready: http://localhost:${port}/api/health`)))
  .catch((e) => { console.error('MongoDB connect nahi hua:', e.message); process.exit(1); });
