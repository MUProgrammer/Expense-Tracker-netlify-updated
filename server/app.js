const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Local par /api, Netlify Function par /.netlify/functions/api - dono chalte hain
app.use(['/api', '/.netlify/functions/api'], require('./routes'));

app.use((req, res) => res.status(404).json({ message: 'Route nahi mila' }));
app.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = e.status || (e.code === 11000 || e.name === 'CastError' || e.name === 'ValidationError' ? 400 : 500);
  if (status === 500) console.error(e);
  res.status(status).json({
    message: e.code === 11000 ? 'Ye email pehle se istemal mein hai' : status === 500 ? 'Server error, dobara koshish karein' : e.message,
  });
});

module.exports = app;
