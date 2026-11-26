import { cs, nm } from './util';

export const Trash = ({ onClick }) => (
  <button className="trash" onClick={onClick} aria-label="Delete" title="Delete">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" /><path d="M10 11v6M14 11v6" />
    </svg>
  </button>
);

export const Eye = ({ hide, onClick }) => {
  const l = hide ? 'Amounts dikhayein' : 'Amounts chupayein';
  return (
    <button className="eye" onClick={onClick} aria-pressed={hide} aria-label={l} title={l}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {hide ? (<>
          <path d="M9.9 4.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2" /><path d="M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
          <path d="M3 3l18 18" /><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" />
        </>) : (<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>)}
      </svg>
    </button>
  );
};

// mode: 'list' (recent), 'hist' (history), 'acc' (ek account ki transactions)
export function Row({ t, mode, a, acc, fmt, onDel }) {
  const n = (id) => nm(acc, id);
  const tr = t.type === 'transfer';
  let c = t.type === 'expense' ? 'out' : t.type === 'income' ? 'in' : '';
  let sign = t.type === 'expense' ? '-' : t.type === 'income' ? '+' : '';
  let sub = tr ? n(t.acc) + ' → ' + n(t.to) : t.cat + ' · ' + n(t.acc);
  if (mode === 'acc') {
    const d = t.type === 'income' || (tr && t.to === a.id) ? 'in' : 'out';
    c = d; sign = d === 'in' ? '+' : '-';
    sub = (tr ? n(t.acc) + ' → ' + n(t.to) : t.cat) + ' · ' + t.date;
  } else if (mode === 'list') sub += ' · ' + t.date;
  const ic = cs(tr ? 'Transfer' : t.cat);
  const left = <div>{t.note || (tr ? 'Transfer' : t.cat)}<small>{sub}</small></div>;
  return (
    <div className="row">
      {mode === 'list' ? left : <div className="rowl"><em className="ic" style={{ '--c': ic[1] }}>{ic[0]}</em>{left}</div>}
      <div className="rowr"><div className={'amt ' + c}>{sign}PKR {fmt(t.amt)}</div><Trash onClick={onDel} /></div>
    </div>
  );
}

// lambi list ke liye scroll box + "Show more"
export function Scroll({ total, lim, more, max, children }) {
  return (
    <div className="scrollbox" style={{ maxHeight: max || 'min(60vh, 440px)' }}
      onScroll={(e) => { const el = e.currentTarget; if (total > lim && el.scrollHeight - el.scrollTop - el.clientHeight < 80) more(); }}>
      {children}
      {total > lim && <div className="more"><button className="edit" onClick={more}>Show more ({total - lim} baqi)</button></div>}
    </div>
  );
}
