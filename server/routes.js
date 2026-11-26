const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Account, Transaction, Receivable } = require('./models');

const THEMES = ['teal', 'blue', 'purple', 'orange', 'pink'];
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const today = () => new Date().toISOString().slice(0, 10);
const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
const owns = async (uid, ids) => (await Account.countDocuments({ _id: { $in: ids }, user: uid })) === ids.length;

const auth = (req, res, next) => {
  try {
    req.uid = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET).id;
    next();
  } catch {
    next(bad('Session khatam ho gaya, dobara login karein', 401));
  }
};

router.get('/health', (req, res) => res.json({ ok: true }));

/* ---------------- auth ---------------- */
router.post('/auth/register', h(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6)
    throw bad('Naam, sahi email aur kam az kam 6 character ka password zaroori hai');
  if (await User.findOne({ email: email.toLowerCase().trim() })) throw bad('Is email se account pehle se bana hua hai');
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  await Account.insertMany(['Wallet (Cash)', 'Bank Account', 'JazzCash / Easypaisa'].map((n) => ({ user: u.id, name: n, start: 0 })));
  res.json({ token: sign(u), user: u });
}));

router.post('/auth/login', h(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw bad('Email aur password likhein');
  const u = await User.findOne({ email: email.toLowerCase().trim() });
  if (!u || !(await bcrypt.compare(password, u.password))) throw bad('Email ya password ghalat hai', 401);
  res.json({ token: sign(u), user: u });
}));

router.put('/auth/profile', auth, h(async (req, res) => {
  const u = await User.findById(req.uid);
  if (!u) throw bad('User nahi mila', 401);
  const { name, email, theme } = req.body;
  if (name !== undefined) { if (!name.trim()) throw bad('Naam khali nahi ho sakta'); u.name = name.trim(); }
  if (email !== undefined) { if (!/^\S+@\S+\.\S+$/.test(email)) throw bad('Sahi email likhein'); u.email = email; }
  if (theme !== undefined) { if (!THEMES.includes(theme)) throw bad('Theme sahi nahi'); u.theme = theme; }
  await u.save();
  res.json(u);
}));

router.put('/auth/password', auth, h(async (req, res) => {
  const { current, next } = req.body;
  const u = await User.findById(req.uid);
  if (!u || !(await bcrypt.compare(current || '', u.password))) throw bad('Maujooda password ghalat hai');
  if ((next || '').length < 6) throw bad('Naya password kam az kam 6 character ka ho');
  u.password = await bcrypt.hash(next, 10);
  await u.save();
  res.json({ ok: true });
}));

router.post('/auth/delete', auth, h(async (req, res) => {
  const u = await User.findById(req.uid);
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password))) throw bad('Password ghalat hai');
  const q = { user: req.uid };
  await Promise.all([Transaction.deleteMany(q), Receivable.deleteMany(q), Account.deleteMany(q), User.deleteOne({ _id: req.uid })]);
  res.json({ ok: true });
}));

/* ---------------- all data in one go ---------------- */
router.get('/data', auth, h(async (req, res) => {
  const q = { user: req.uid };
  const [user, accounts, transactions, receivables] = await Promise.all([
    User.findById(req.uid), Account.find(q).sort('_id'), Transaction.find(q).sort('_id'), Receivable.find(q).sort('-_id'),
  ]);
  if (!user) throw bad('User nahi mila', 401);
  res.json({ user, accounts, transactions, receivables });
}));

/* ---------------- accounts ---------------- */
router.post('/accounts', auth, h(async (req, res) => {
  if (!req.body.name?.trim()) throw bad('Account ka naam likhein');
  res.json(await Account.create({ user: req.uid, name: req.body.name, start: Number(req.body.start) || 0 }));
}));

router.put('/accounts/:id', auth, h(async (req, res) => {
  const a = await Account.findOne({ _id: req.params.id, user: req.uid });
  if (!a) throw bad('Account nahi mila', 404);
  const { name, balance } = req.body;
  if (name !== undefined) { if (!name.trim()) throw bad('Naam khali nahi ho sakta'); a.name = name.trim(); }
  if (balance !== undefined) {
    const b = Number(balance);
    if (!Number.isFinite(b)) throw bad('Sahi amount likhein');
    const txs = await Transaction.find({ user: req.uid, $or: [{ acc: a.id }, { to: a.id }] });
    let flow = 0;
    txs.forEach((t) => {
      const mine = String(t.acc) === a.id, dest = t.to && String(t.to) === a.id;
      if (t.type === 'income' && mine) flow += t.amt;
      if (t.type === 'expense' && mine) flow -= t.amt;
      if (t.type === 'transfer') { if (mine) flow -= t.amt; if (dest) flow += t.amt; }
    });
    a.start = b - flow; // balance = start + flow
  }
  await a.save();
  res.json(a);
}));

/* ---------------- transactions ---------------- */
router.post('/transactions', auth, h(async (req, res) => {
  const { type, acc, to, cat, note, date } = req.body;
  const amt = Number(req.body.amt);
  if (!['expense', 'income', 'transfer'].includes(type) || !(amt > 0) || !acc) throw bad('Transaction ka data sahi nahi');
  if (type === 'transfer' && (!to || to === acc)) throw bad('Do alag accounts chunein');
  const ids = type === 'transfer' ? [acc, to] : [acc];
  if (!(await owns(req.uid, ids))) throw bad('Account nahi mila', 404);
  res.json(await Transaction.create({
    user: req.uid, type, amt, acc, to: type === 'transfer' ? to : null,
    cat: type === 'transfer' ? '' : cat || '', note: (note || '').trim(), date: date || today(),
  }));
}));

router.post('/transactions/delete-many', auth, h(async (req, res) => {
  const { ids } = req.body; // array => sirf yeh, null => saari history
  const q = Array.isArray(ids) ? { user: req.uid, _id: { $in: ids } } : { user: req.uid };
  const r = await Transaction.deleteMany(q);
  res.json({ deleted: r.deletedCount });
}));

router.delete('/transactions/:id', auth, h(async (req, res) => {
  await Transaction.deleteOne({ _id: req.params.id, user: req.uid });
  res.json({ ok: true });
}));

/* ---------------- receivables (udhaar / salary) ---------------- */
router.post('/receivables', auth, h(async (req, res) => {
  const { name, kind, due, note, acc, date } = req.body;
  const amt = Number(req.body.amt);
  if (!name?.trim()) throw bad('Naam likhein');
  if (!(amt > 0)) throw bad('Enter an amount greater than 0.');
  if (!['udhaar', 'salary'].includes(kind)) throw bad('Kind sahi nahi');
  const loan = kind === 'udhaar';
  if (loan && (!acc || !(await owns(req.uid, [acc])))) throw bad('Wo account chunein jis se udhaar diya', 404);
  const receivable = await Receivable.create({ user: req.uid, name: name.trim(), kind, amt, due: due || '', note: (note || '').trim(), acc: loan ? acc : null });
  // udhaar dene par us account se paise kam ho jate hain
  const transaction = loan ? await Transaction.create({
    user: req.uid, type: 'expense', amt, acc, to: null, cat: 'Udhaar', note: 'Udhaar diya: ' + receivable.name, date: date || today(),
  }) : null;
  res.json({ receivable, transaction });
}));

// poora ya partial amount wapas aaya
router.post('/receivables/:id/receive', auth, h(async (req, res) => {
  const r = await Receivable.findOne({ _id: req.params.id, user: req.uid, status: 'pending' });
  if (!r) throw bad('Entry nahi mili', 404);
  const rem = r.amt - (r.paid || 0);
  const amt = req.body.amt === undefined ? rem : Number(req.body.amt);
  if (!(amt > 0) || amt > rem + 0.001) throw bad('Amount sahi nahi, baqi sirf PKR ' + rem + ' hain');
  const acc = r.acc ? String(r.acc) : req.body.acc; // udhaar usi account mein wapas jahan se diya tha
  if (!acc || !(await owns(req.uid, [acc]))) throw bad('Account nahi mila', 404);
  const date = req.body.date || today();
  r.paid = (r.paid || 0) + amt;
  if (r.paid >= r.amt - 0.001) { r.status = 'received'; r.rdate = date; }
  await r.save();
  const transaction = await Transaction.create({
    user: req.uid, type: 'income', amt, acc, to: null,
    cat: r.kind === 'salary' ? 'Salary' : 'Udhaar',
    note: (r.kind === 'salary' ? 'Salary: ' : 'Udhaar wapas: ') + r.name, date,
  });
  res.json({ receivable: r, transaction });
}));

router.delete('/receivables/:id', auth, h(async (req, res) => {
  await Receivable.deleteOne({ _id: req.params.id, user: req.uid });
  res.json({ ok: true });
}));

module.exports = router;
