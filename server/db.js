const mongoose = require('mongoose');

let pending = null;

module.exports = function connect() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI set nahi hai');
  if (!pending) {
    pending = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .catch((e) => { pending = null; throw e; });
  }
  return pending;
};
