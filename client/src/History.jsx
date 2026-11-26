import { Fragment, useState } from 'react';
import { api } from './api';
import { ALLC, isLoan, nm, sorted } from './util';
import { Row, Scroll } from './ui';

const BLANK = { q: '', type: '', acc: '', cat: '', from: '', to: '' };

export default function History({ s }) {
  const { data: { accounts: acc, transactions: tx }, fmt, run, toast, setData, delTx } = s;
  const [f, setFl] = useState(BLANK);
  const [lim, setLim] = useState(50);
  const set = (k) => (e) => { setFl({ ...f, [k]: e.target.value }); setLim(50); };
  const q = f.q.trim().toLowerCase();
  const dirty = Object.values(f).some(Boolean);

  const L = sorted(tx).filter((t) =>
    (!f.type || t.type === f.type) && (!f.acc || t.acc === f.acc || t.to === f.acc) && (!f.cat || t.cat === f.cat) &&
    (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) &&
    (!q || (t.note + ' ' + t.cat + ' ' + nm(acc, t.acc)).toLowerCase().includes(q)));
  let sp = 0, er = 0;
  L.forEach((t) => { if (isLoan(t)) return; if (t.type === 'expense') sp += t.amt; if (t.type === 'income') er += t.amt; });

  const delAll = () => {
    if (!confirm(dirty ? `Ye ${L.length} transactions delete karni hain?` : 'Saari history delete karni hai?')) return;
    run(async () => {
      const gone = new Set(L.map((t) => t.id));
      await api('/transactions/delete-many', { method: 'POST', body: { ids: dirty ? [...gone] : null } });
      setData((d) => ({ ...d, transactions: dirty ? d.transactions.filter((t) => !gone.has(t.id)) : [] }));
      toast('History delete ho gayi');
    });
  };
  const sel = (k, o) => <select value={f[k]} onChange={set(k)}><option value="">All</option>{o.map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</select>;

  let last = '';
  return (
    <>
      <h2>Transaction history</h2>
      <div className="panel">
        <div className="grid">
          <label className="full">Search<input type="text" placeholder="note, category ya account" value={f.q} onChange={set('q')} /></label>
          <label>Type{sel('type', [['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer']])}</label>
          <label>Account{sel('acc', acc.map((a) => [a.id, a.name]))}</label>
          <label>Category{sel('cat', ALLC.map((c) => [c, c]))}</label>
          <span></span>
          <label>From<input type="date" value={f.from} onChange={set('from')} /></label>
          <label>To<input type="date" value={f.to} onChange={set('to')} /></label>
        </div>
        {dirty && <div style={{ paddingTop: 10 }}><button className="link" onClick={() => setFl(BLANK)}>Clear filters</button></div>}
      </div>
      <div className="stats">
        <div className="stat"><span>Transactions</span><b style={{ color: 'var(--ink)' }}>{L.length}</b><small>{dirty ? 'filter ke mutabiq' : 'total'}</small></div>
        <div className="stat"><span>Spent</span><b>PKR {fmt(sp)}</b><small>in list</small></div>
        <div className="stat"><span>Earned</span><b style={{ color: 'var(--in)' }}>PKR {fmt(er)}</b><small>in list</small></div>
      </div>
      <div className="panel" style={{ marginTop: 10 }}>
        {L.length ? <Scroll total={L.length} lim={lim} more={() => setLim(lim + 50)} max="min(68vh, 560px)">
          {L.slice(0, lim).map((t) => {
            const head = t.date !== last ? <div className="hint datehead">{t.date}</div> : null;
            last = t.date;
            return <Fragment key={t.id}>{head}<Row t={t} mode="hist" acc={acc} fmt={fmt} onDel={() => delTx(t.id)} /></Fragment>;
          })}
        </Scroll> : <div className="empty">{dirty ? 'Is filter mein koi transaction nahi mili.' : 'Abhi koi transaction nahi hai.'}</div>}
        {L.length > 0 && (
          <div style={{ paddingTop: 16, textAlign: 'center', borderTop: '1px solid var(--line)', marginTop: 10 }}>
            <button className="danger" onClick={delAll}>{dirty ? 'Delete these ' + L.length + ' transactions' : 'Delete all history'}</button>
            <div className="hint" style={{ paddingTop: 6 }}>Balance wahi rahega, sirf history hategi.</div>
          </div>
        )}
      </div>
    </>
  );
}
