import { useState } from 'react';

export default function Auth({ onAuth, toast }) {
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const r = mode === 'register';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onAuth(r ? '/auth/register' : '/auth/login', r ? f : { email: f.email, password: f.password });
      toast(r ? 'Account ban gaya. Khush aamdeed!' : 'Wapas aane ka shukriya!');
    } catch (er) {
      toast(er.message, 'err');
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <h1 className="brand"><img src="/logo.svg" alt="" className="logo" />Kharcha</h1>
      <p className="hint">{r ? 'Apna account banayein. Aap ka data sirf aap ko nazar aayega.' : 'Apne account mein login karein.'}</p>
      <form className="panel" onSubmit={submit} aria-busy={busy}>
        <fieldset className="fs" disabled={busy}>
          {r && <label>Name<input value={f.name} onChange={set('name')} autoComplete="name" required /></label>}
          <label style={{ marginTop: r ? 10 : 0 }}>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></label>
          <label style={{ marginTop: 10 }}>Password<input type="password" value={f.password} onChange={set('password')} autoComplete={r ? 'new-password' : 'current-password'} minLength={r ? 6 : undefined} required /></label>
        </fieldset>
        <button className={'go' + (busy ? ' busy' : '')} style={{ marginTop: 14 }} disabled={busy}>
          {busy ? <><span className="spin" aria-hidden="true"></span>{r ? 'Account ban raha hai…' : 'Login ho raha hai…'}</> : r ? 'Create account' : 'Log in'}
        </button>
      </form>
      <p className="hint" style={{ textAlign: 'center', marginTop: 14 }}>
        {r ? 'Pehle se account hai?' : 'Naya account chahiye?'}{' '}
        <button type="button" className="link" disabled={busy} onClick={() => setMode(r ? 'login' : 'register')}>{r ? 'Log in' : 'Sign up'}</button>
      </p>
    </main>
  );
}
