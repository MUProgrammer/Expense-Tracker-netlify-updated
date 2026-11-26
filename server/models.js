const mongoose = require('mongoose');
const { Schema, model, models } = mongoose;

// _id -> id, aur private fields response se hata do
const opts = {
  versionKey: false,
  toJSON: { transform: (_, r) => { r.id = String(r._id); delete r._id; delete r.user; delete r.password; return r; } },
};
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });

const User = models.User || model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  theme: { type: String, default: 'teal' },
}, opts));

const Account = models.Account || model('Account', new Schema({
  user: { ...ref('User'), index: true },
  name: { type: String, required: true, trim: true },
  start: { type: Number, default: 0 },
}, opts));

const Transaction = models.Transaction || model('Transaction', new Schema({
  user: { ...ref('User'), index: true },
  type: { type: String, enum: ['expense', 'income', 'transfer'], required: true },
  amt: { type: Number, required: true, min: 0 },
  acc: ref('Account'),
  to: { ...ref('Account'), default: null },
  cat: { type: String, default: '' },
  note: { type: String, default: '' },
  date: { type: String, required: true }, // YYYY-MM-DD
}, opts));

const Receivable = models.Receivable || model('Receivable', new Schema({
  user: { ...ref('User'), index: true },
  name: { type: String, required: true, trim: true },
  kind: { type: String, enum: ['udhaar', 'salary'], required: true },
  amt: { type: Number, required: true, min: 0 },   // total amount
  paid: { type: Number, default: 0 },              // ab tak wapas mila
  acc: { ...ref('Account'), default: null },       // udhaar jis account se diya (wapsi isi mein)
  due: { type: String, default: '' },
  note: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'received'], default: 'pending' },
  rdate: { type: String, default: '' },
}, opts));

module.exports = { User, Account, Transaction, Receivable };
