import { useState } from 'react';
import { api } from './api';
import { OUT, INC, THEMES, SC, D, ds, cs, accSt, bal, nm, sorted, isLoan } from './util';
import { Row, Trash, Eye, Scroll } from './ui';

export default function Home({ s }) {
  const { user, data: { accounts: acc, transactions: tx, receivables: rec }, fmt, run, toast, setData, delTx } = s;
  const [open, setOpen] = useState(null);
  const [per, setPer] = useState('month');
  const [type, setType] = useState('expense');
  const [rt, setRt] = useState('pending');
  const [lim, setLim] = useState({ acc: 30, list: 30 });
  const [eb, setEb] = useState(null); // set-balance edit
  const [F, setF] = useState({ amt: '', date: D(0), acc: acc[0]?.id || '', to: acc[1]?.id || acc[0]?.id || '', cat: 'Food', note: '' });
  const [RF, setRF] = useState({ kind: 'udhaar', name: '', amt: '', due: '', note: '', in: acc[1]?.id || acc[0]?.id || '', from: acc[0]?.id || '' });
  const [rp, setRp] = useState(null); // partial wapsi input
  const fs = (k) => (e) => setF({ ...F, [k]: e.target.value });
  const rs = (k) => (e) => setRF({ ...RF, [k]: e.target.value });
  const opts = acc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>);

  /* ---------- actions ---------- */
  const addTx = () => run(async () => {
    const n = parseFloat(F.amt);
    if (!(n > 0)) return toast('Enter an amount greater than 0.', 'err');
    if (type === 'transfer' && F.acc === F.to) return toast('Pick two different accounts.', 'err');
    const t = await api('/transactions', { method: 'POST', body: { type, amt: n, acc: F.acc, to: type === 'transfer' ? F.to : null, cat: type === 'transfer' ? '' : F.cat, note: F.note, date: F.date || D(0) } });
    setData((d) => ({ ...d, transactions: [...d.transactions, t] }));
    setF({ ...F, amt: '', note: '' });
    toast('Transaction save ho gayi');
  });
  const addAcc = () => {
    const name = prompt('Naye account ka naam?');
    if (name?.trim()) run(async () => {
      const a = await api('/accounts', { method: 'POST', body: { name } });
      setData((d) => ({ ...d, accounts: [...d.accounts, a] }));
      toast('Naya account ban gaya');
    });
  };
  const saveBal = (a) => run(async () => {
    const x = await api('/accounts/' + a.id, { method: 'PUT', body: { balance: eb.v } });
    setData((d) => ({ ...d, accounts: d.accounts.map((q) => (q.id === x.id ? x : q)) }));
    setEb(null); toast('Balance set ho gaya');
  });
  const addRec = () => run(async () => {
    const n = parseFloat(RF.amt);
    if (!RF.name.trim()) return toast('Naam likhein', 'err');
    if (!(n > 0)) return toast('Enter an amount greater than 0.', 'err');
    const loan = RF.kind === 'udhaar';
    const x = await api('/receivables', { method: 'POST', body: { name: RF.name, kind: RF.kind, amt: n, due: RF.due, note: RF.note, acc: loan ? RF.from : null, date: D(0) } });
    setData((d) => ({ ...d, receivables: [x.receivable, ...d.receivables], transactions: x.transaction ? [...d.transactions, x.transaction] : d.transactions }));
    setRF({ ...RF, name: '', amt: '', due: '', note: '' });
    toast(loan ? 'Udhaar add hua, ' + nm(acc, RF.from) + ' se PKR ' + fmt(n) + ' kam ho gaye' : 'Lena hai mein add ho gaya');
  });
  const recv = (r) => run(async () => {
    const n = parseFloat(rp.v), rem = r.amt - (r.paid || 0), to = r.acc || RF.in;
    if (!(n > 0)) return toast('Enter an amount greater than 0.', 'err');
    if (n > rem) return toast('Baqi sirf PKR ' + fmt(rem) + ' hain', 'err');
    const x = await api(`/receivables/${r.id}/receive`, { method: 'POST', body: { acc: to, amt: n, date: D(0) } });
    setData((d) => ({ ...d, receivables: d.receivables.map((q) => (q.id === r.id ? x.receivable : q)), transactions: [...d.transactions, x.transaction] }));
    setRp(null);
    toast('PKR ' + fmt(n) + ' ' + nm(acc, to) + ' mein add ho gaye' + (x.receivable.status === 'pending' ? ' · baqi PKR ' + fmt(rem - n) : ''));
  });
  const delRec = (id) => run(async () => {
    await api('/receivables/' + id, { method: 'DELETE' });
    setData((d) => ({ ...d, receivables: d.receivables.filter((r) => r.id !== id) }));
    toast('Hata diya');
  });
  const pickTheme = (k) => { s.setUser({ ...user, theme: k }); api('/auth/profile', { method: 'PUT', body: { theme: k } }).catch(() => {}); };

  /* ---------- derived numbers ---------- */
  const now = new Date(), td = D(0), m = td.slice(0, 7), ws = D((now.getDay() + 6) % 7);
  const pm = ds(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7);
  let sp = 0, inc = 0, tdy = 0, wk = 0, lm = 0;
  tx.forEach((t) => {
    if (isLoan(t)) return;
    if (t.type === 'income' && t.date.slice(0, 7) === m) inc += t.amt;
    if (t.type !== 'expense') return;
    if (t.date.slice(0, 7) === m) sp += t.amt;
    if (t.date.slice(0, 7) === pm) lm += t.amt;
    if (t.date === td) tdy += t.amt;
    if (t.date >= ws && t.date <= td) wk += t.amt;
  });
  const dif = lm ? Math.round(((sp - lm) / lm) * 100) : null;
  const stat = (l, v, sub, g) => <div className="stat" style={{ borderTop: '4px solid ' + SC[l] }}><span>{l}</span><b style={g ? { color: 'var(--in)' } : null}>PKR {fmt(v)}</b><small>{sub}</small></div>;

  const dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], d7 = []; let mx = 1;
  for (let k = 6; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k), key = ds(d);
    const v = tx.reduce((a, t) => (t.type === 'expense' && !isLoan(t) && t.date === key ? a + t.amt : a), 0);
    d7.push([key, v, dn[d.getDay()]]); if (v > mx) mx = v;
  }
  const cm = {};
  tx.forEach((t) => { if (t.type === 'expense' && !isLoan(t) && (per === 'all' || (per === 'month' && t.date.slice(0, 7) === m) || (per === 'week' && t.date >= ws && t.date <= td))) cm[t.cat] = (cm[t.cat] || 0) + t.amt; });
  const ck = Object.keys(cm).sort((a, b) => cm[b] - cm[a]), cmx = ck.length ? cm[ck[0]] : 1;

  const L = sorted(tx), total = acc.reduce((a, x) => a + bal(x, tx), 0);
  const sel = acc.find((a) => a.id === open);
  const P = rec.filter((r) => r.status === 'pending'), Rd = rec.filter((r) => r.status === 'received');
  const rsum = (k) => P.filter((r) => !k || r.kind === k).reduce((a, r) => a + (r.amt - (r.paid || 0)), 0);
  const rlist = rt === 'pending' ? P : Rd, sl = RF.kind === 'salary';

  let accList = [], inn = 0, out = 0;
  if (sel) {
    accList = L.filter((t) => t.acc === sel.id || t.to === sel.id);
    accList.forEach((t) => (t.type === 'income' || (t.type === 'transfer' && t.to === sel.id) ? (inn += t.amt) : (out += t.amt)));
  }

  const item = (r) => {
    const pend = r.status === 'pending', rem = pend ? r.amt - (r.paid || 0) : 0;
    const late = pend && r.due && r.due < D(0), to = r.acc || RF.in;
    return (
      <div className="row wrap" key={r.id}>
        <div className="rowl">
          <em className="ic" style={{ '--c': r.kind === 'salary' ? '#22c55e' : '#f59e0b' }}>{r.kind === 'salary' ? '💼' : '🤝'}</em>
          <div>{r.name}<small>{r.kind === 'salary' ? 'Salary' : 'Udhaar'}
            {r.kind === 'udhaar' && r.acc ? ' · ' + nm(acc, r.acc) + ' se diye' : ''}
            {pend && r.due ? <> · {late && <><b style={{ color: 'var(--out)' }}>dair ho gayi</b> · </>}due {r.due}</> : null}
            {r.note ? ' · ' + r.note : ''}
            {pend && r.paid > 0 ? ' · total PKR ' + fmt(r.amt) + ', wapas PKR ' + fmt(r.paid) : ''}
            {!pend ? ' · mil gaye ' + r.rdate : ''}</small></div>
        </div>
        <div className="amt in">{pend ? 'Baqi ' : ''}PKR {fmt(pend ? rem : r.amt)}</div>
        <div className="ract">
          {pend && (rp?.id === r.id
            ? <>
                <span className="hint" style={{ padding: 0, marginRight: 'auto', alignSelf: 'center' }}>{nm(acc, to)} mein</span>
                <input style={{ width: 110, marginTop: 0 }} type="number" inputMode="decimal" autoFocus value={rp.v} onChange={(e) => setRp({ id: r.id, v: e.target.value })} />
                <button className="edit" onClick={() => recv(r)}>Save</button>
                <button className="edit" onClick={() => setRp(null)} aria-label="Cancel">✕</button>
              </>
            : <button className="edit" onClick={() => setRp({ id: r.id, v: String(rem) })}>Mil gaye</button>)}
          <Trash onClick={() => delRec(r.id)} />
        </div>
      </div>
    );
  };

  return (
    <>
      <h1>Total across all accounts</h1>
      <div className="total"><small>PKR</small>{fmt(total)}<Eye hide={s.hide} onClick={s.toggleHide} /></div>
      <div className="stats">
        {stat('Spent today', tdy, 'so far today')}
        {stat('Spent this week', wk, 'since Monday')}
        {stat('Spent this month', sp, dif === null ? 'no data for last month' : (dif >= 0 ? dif + '% more' : -dif + '% less') + ' than last month')}
        {stat('Earned this month', inc, 'income', 1)}
      </div>
      <div className="themes"><span className="hint" style={{ padding: '0 4px 0 0', alignSelf: 'center' }}>Color scheme</span>
        {Object.keys(THEMES).map((k) => <button key={k} className={'sw' + (user.theme === k ? ' on' : '')} style={{ '--c': THEMES[k][0] }} aria-label={k + ' color scheme'} onClick={() => pickTheme(k)} />)}
      </div>
      <div className="hint" style={{ marginTop: 8 }}>Saved to your account ✓</div>

      <h2>Accounts</h2>
      <div className="accs">
        {acc.map((a) => { const [ic, c] = accSt(a.name); return (
          <button key={a.id} className={'acc' + (open === a.id ? ' on' : '')} aria-expanded={open === a.id} onClick={() => { setOpen(open === a.id ? null : a.id); setLim({ ...lim, acc: 30 }); }}>
            <em className="ic" style={{ '--c': c }}>{ic}</em><span>{a.name}</span><b>{fmt(bal(a, tx))}</b>
          </button>); })}
        <button className="acc add" onClick={addAcc}>+ New account</button>
      </div>
      {sel ? (() => { const [ic, c] = accSt(sel.name); return (
        <div className="panel acctx">
          <div className="acchead">
            <div className="rowl"><em className="ic" style={{ '--c': c }}>{ic}</em><div><b>{sel.name}</b><small>Balance: PKR {fmt(bal(sel, tx))} · {accList.length} transactions</small></div></div>
            <button className="edit" onClick={() => setOpen(null)}>Close</button>
          </div>
          <div className="mini"><span>Aaya <b style={{ color: 'var(--in)' }}>+PKR {fmt(inn)}</b></span><span>Gaya <b style={{ color: 'var(--out)' }}>-PKR {fmt(out)}</b></span></div>
          {accList.length ? <Scroll total={accList.length} lim={lim.acc} more={() => setLim({ ...lim, acc: lim.acc + 30 })}>
            {accList.slice(0, lim.acc).map((t) => <Row key={t.id} t={t} mode="acc" a={sel} acc={acc} fmt={fmt} onDel={() => delTx(t.id)} />)}
          </Scroll> : <div className="empty">Is account mein abhi koi transaction nahi hai.</div>}
        </div>); })()
        : <div className="hint" style={{ paddingTop: 8 }}>Kisi account par tap karein, us ki saari transactions yahin nazar aayengi.</div>}
      <div className="panel" style={{ marginTop: 10 }}>
        <div className="hint">Wallet ya kisi account mein abhi jitne paise hain woh yahan set karein.</div>
        {acc.map((a) => (
          <div className="row" key={a.id}>
            <div>{a.name}<small>Abhi: PKR {fmt(bal(a, tx))}</small></div>
            {eb?.id === a.id
              ? <div className="rowr"><input style={{ width: 120, marginTop: 0 }} type="number" inputMode="decimal" autoFocus value={eb.v} onChange={(e) => setEb({ id: a.id, v: e.target.value })} /><button className="edit" onClick={() => saveBal(a)}>Save</button></div>
              : <button className="edit" onClick={() => setEb({ id: a.id, v: String(Math.round(bal(a, tx))) })}>Set balance</button>}
          </div>
        ))}
      </div>

      <h2>Lena hai (Udhaar &amp; Salary)</h2>
      <div className="panel">
        <div className="mini"><span>Total lena hai <b>PKR {fmt(rsum())}</b></span><span>Udhaar <b>PKR {fmt(rsum('udhaar'))}</b></span><span>Salary <b>PKR {fmt(rsum('salary'))}</b></span></div>
        <div className="seg" style={{ marginTop: 12 }}>{['udhaar', 'salary'].map((k) => <button key={k} className={RF.kind === k ? 'on' : ''} onClick={() => setRF({ ...RF, kind: k })}>{k === 'udhaar' ? 'Udhaar' : 'Salary'}</button>)}</div>
        <div className="grid">
          <label className="full">{sl ? 'Company / Employer' : 'Kis se lene hain'}<input value={RF.name} onChange={rs('name')} placeholder={sl ? 'e.g. ABC Traders' : 'e.g. Ahmed'} /></label>
          <label>Amount (PKR)<input type="number" inputMode="decimal" min="0" placeholder="0" value={RF.amt} onChange={rs('amt')} /></label>
          <label>Due date (optional)<input type="date" value={RF.due} onChange={rs('due')} /></label>
          {!sl && <label className="full">Kis account se diye?<select value={RF.from} onChange={rs('from')}>{opts}</select></label>}
          <label className="full">Note (optional)<input value={RF.note} onChange={rs('note')} /></label>
        </div>
        <button className="go" onClick={addRec}>Lena hai mein add karein</button>
        <div className="seg small" style={{ marginTop: 18 }}>
          <button className={rt === 'pending' ? 'on' : ''} onClick={() => setRt('pending')}>Baqi ({P.length})</button>
          <button className={rt === 'received' ? 'on' : ''} onClick={() => setRt('received')}>Mil gaye ({Rd.length})</button>
        </div>
        {rt === 'pending' && <label style={{ marginTop: 8 }}>Salary ke paise kis account mein aayenge? (udhaar usi account mein wapas aata hai jahan se diya)<select value={RF.in} onChange={rs('in')}>{opts}</select></label>}
        {rlist.length ? rlist.map(item) : <div className="empty">{rt === 'pending' ? 'Abhi kisi se kuch lena nahi hai.' : 'Abhi tak koi paise wapas nahi aaye.'}</div>}
      </div>

      <h2>Add transaction</h2>
      <div className="panel">
        <div className="seg">{['expense', 'income', 'transfer'].map((k) => <button key={k} className={type === k ? 'on' : ''} onClick={() => { setType(k); setF({ ...F, cat: k === 'income' ? 'Salary' : 'Food' }); }}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
        <div className="grid">
          <label>Amount (PKR)<input type="number" inputMode="decimal" min="0" placeholder="0" value={F.amt} onChange={fs('amt')} /></label>
          <label>Date<input type="date" value={F.date} onChange={fs('date')} /></label>
          <label>{type === 'transfer' ? 'From account' : 'Account'}<select value={F.acc} onChange={fs('acc')}>{opts}</select></label>
          {type === 'transfer'
            ? <label>To account<select value={F.to} onChange={fs('to')}>{opts}</select></label>
            : <label>Category<select value={F.cat} onChange={fs('cat')}>{(type === 'income' ? INC : OUT).map((c) => <option key={c}>{c}</option>)}</select></label>}
          <label className="full">Note (optional)<input type="text" placeholder="e.g. lunch, rickshaw" value={F.note} onChange={fs('note')} /></label>
        </div>
        <button className="go" onClick={addTx}>Save transaction</button>
      </div>

      <h2>Last 7 days</h2>
      <div className="panel"><div className="days">{d7.map((d) => (
        <div key={d[0]} className={'day' + (d[0] === D(0) ? ' today' : '')}><em>{d[1] ? fmt(d[1]) : ''}</em><i style={{ height: (d[1] / mx) * 80 + '%' }}></i>{d[2]}</div>
      ))}</div></div>

      <h2>Spending by category</h2>
      <div className="panel">
        <div className="seg small">{[['week', 'This week'], ['month', 'This month'], ['all', 'All time']].map(([k, l]) => <button key={k} className={per === k ? 'on' : ''} onClick={() => setPer(k)}>{l}</button>)}</div>
        {ck.length ? ck.map((c) => <div className="bar" key={c}><span>{c}</span><i style={{ width: Math.max(3, (cm[c] / cmx) * 100) + '%', background: cs(c)[1] }}></i><b>{fmt(cm[c])}</b></div>) : <div className="empty">No expenses in this period yet.</div>}
      </div>

      <h2>Recent transactions</h2>
      <div className="panel">
        {L.length ? <Scroll total={L.length} lim={lim.list} more={() => setLim({ ...lim, list: lim.list + 30 })}>
          {L.slice(0, lim.list).map((t) => <Row key={t.id} t={t} mode="list" acc={acc} fmt={fmt} onDel={() => delTx(t.id)} />)}
        </Scroll> : <div className="empty">Nothing here yet. Add your first transaction above.</div>}
        {L.length > 0 && <div style={{ paddingTop: 12, textAlign: 'center' }}><button className="link" onClick={() => { s.setView('history'); scrollTo(0, 0); }}>View full history</button></div>}
      </div>
    </>
  );
}
