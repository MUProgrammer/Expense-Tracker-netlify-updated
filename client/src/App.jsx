import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';
import { THEMES, makeFmt } from './util';
import Splash from './Splash';
import Auth from './Auth';
import Home from './Home';
import History from './History';
import Settings from './Settings';

const EMPTY = { accounts: [], transactions: [], receivables: [] };

export default function App() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [boot, setBoot] = useState(!!getToken());
  const [view, setView] = useState('home');
  const [hide, setHide] = useState(() => localStorage.getItem('kh_hide') === '1');
  const [toasts, setToasts] = useState([]);
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme:dark)').matches);

  const toast = (m, t) => {
    const id = Math.random();
    setToasts((x) => [...x, { id, m, t }]);
    setTimeout(() => setToasts((x) => x.filter((i) => i.id !== id)), 2800);
  };
  const run = async (fn) => { try { await fn(); } catch (e) { toast(e.message, 'err'); } };

  const load = async () => {
    try {
      const r = await api('/data');
      setUser(r.user);
      setData({ accounts: r.accounts, transactions: r.transactions, receivables: r.receivables });
    } catch { setToken(null); setUser(null); }
    setBoot(false);
  };
  const logout = (silent) => {
    setToken(null); setUser(null); setData(EMPTY); setView('home');
    if (silent !== 'quiet') toast(silent === true ? 'Account delete ho gaya' : 'Aap logout ho gaye');
  };
  const onAuth = async (path, body) => {
    const r = await api(path, { method: 'POST', body });
    setToken(r.token); setBoot(true);
    await load();
  };
  const delTx = (id) => run(async () => {
    await api('/transactions/' + id, { method: 'DELETE' });
    setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) }));
    toast('Transaction delete ho gayi');
  });

  useEffect(() => { if (getToken()) load(); }, []);
  useEffect(() => {
    const f = () => logout('quiet');
    window.addEventListener('kh-logout', f);
    const mq = matchMedia('(prefers-color-scheme:dark)');
    const m = () => setDark(mq.matches);
    mq.addEventListener('change', m);
    return () => { window.removeEventListener('kh-logout', f); mq.removeEventListener('change', m); };
  }, []);
  useEffect(() => {
    const s = document.documentElement.style, t = THEMES[user?.theme] || THEMES.teal;
    s.setProperty('--acc', t[dark ? 1 : 0]);
    s.setProperty('--accink', dark ? '#10131a' : '#fff');
  }, [user?.theme, dark]);

  const s = {
    user, setUser, data, setData, toast, run, logout, delTx, view, setView,
    hide, fmt: makeFmt(hide),
    toggleHide: () => setHide((h) => { localStorage.setItem('kh_hide', h ? '0' : '1'); return !h; }),
  };

  let body;
  if (boot) body = <main><div className="loader" role="status"><span className="spin lg"></span><span>Aap ka data load ho raha hai…</span></div></main>;
  else if (!user) body = <Auth onAuth={onAuth} toast={toast} />;
  else body = (
    <main>
      <div className="topbar">
        <span className="who"><img src="/logo.svg" alt="" className="logo sm" />Hi, {user.name.split(' ')[0]}</span>
        <button className="edit" onClick={() => logout()}>Log out</button>
      </div>
      <div className="seg">
        {[['home', 'Home'], ['history', 'History'], ['settings', 'Settings']].map(([k, l]) => (
          <button key={k} className={view === k ? 'on' : ''} onClick={() => { setView(k); scrollTo(0, 0); }}>{l}</button>
        ))}
      </div>
      {view === 'home' ? <Home s={s} /> : view === 'history' ? <History s={s} /> : <Settings s={s} />}
    </main>
  );

  return (
    <>
      <Splash />
      {body}
      <div className="tc" aria-live="polite">
        {toasts.map((t) => <div className="t" key={t.id}><i className={t.t === 'err' ? 'er' : ''}>{t.t === 'err' ? '!' : '✓'}</i>{t.m}</div>)}
      </div>
    </>
  );
}
