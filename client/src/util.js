export const ds = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const D = (a) => { const n = new Date(); return ds(new Date(n.getFullYear(), n.getMonth(), n.getDate() - a)); };
export const CI = { Food: ['🍔', '#f59e0b'], Transport: ['🚌', '#3b82f6'], Bills: ['💡', '#eab308'], Shopping: ['🛍️', '#ec4899'], Health: ['💊', '#ef4444'], Education: ['📚', '#8b5cf6'], Rent: ['🏠', '#14b8a6'], Other: ['📦', '#94a3b8'], Salary: ['💼', '#22c55e'], Gift: ['🎁', '#f472b6'], Business: ['🏪', '#06b6d4'], Transfer: ['🔁', '#64748b'], Udhaar: ['🤝', '#f59e0b'] };
export const OUT = ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Education', 'Rent', 'Other'];
export const INC = ['Salary', 'Gift', 'Business', 'Other'];
export const ALLC = [...new Set([...OUT, ...INC, 'Udhaar'])];
export const isLoan = (t) => t.cat === 'Udhaar'; // spending/earning stats mein nahi gina jata
export const THEMES = { teal: ['#0f766e', '#3fb8a8'], blue: ['#2b5be0', '#7da2ff'], purple: ['#7c3aed', '#b394ff'], orange: ['#d9600b', '#ffa05c'], pink: ['#d6336c', '#ff8fb3'] };
export const SC = { 'Spent today': '#f59e0b', 'Spent this week': '#ef4444', 'Spent this month': '#8b5cf6', 'Earned this month': '#22c55e' };
export const cs = (c) => CI[c] || CI.Other;
export const accSt = (n) => /wallet|cash/i.test(n) ? ['👛', '#f59e0b'] : /bank|hbl/i.test(n) ? ['🏦', '#3b82f6'] : /jazz|easy/i.test(n) ? ['📱', '#ec4899'] : ['💳', '#8b5cf6'];
export const nm = (acc, id) => (acc.find((a) => a.id === id) || {}).name || 'Deleted account';
export const makeFmt = (hide) => (n) => (hide ? '••••' : Math.round(n).toLocaleString('en-PK'));
export const sorted = (tx) => [...tx].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
export const bal = (a, tx) => {
  let b = a.start;
  tx.forEach((t) => {
    if (t.type === 'income' && t.acc === a.id) b += t.amt;
    if (t.type === 'expense' && t.acc === a.id) b -= t.amt;
    if (t.type === 'transfer') { if (t.acc === a.id) b -= t.amt; if (t.to === a.id) b += t.amt; }
  });
  return b;
};
