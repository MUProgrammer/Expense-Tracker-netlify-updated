import { useState } from 'react';
import { api } from './api';

export default function Settings({ s }) {
  const { user, setUser, data: { accounts: acc }, run, toast, setData, logout } = s;
  const [p, setP] = useState({ name: user.name, email: user.email });
  const [pw, setPw] = useState({ cur: '', nw: '', cf: '' });
  const [ren, setRen] = useState(null);
  const [dp, setDp] = useState('');

  const saveP = () => run(async () => { setUser(await api('/auth/profile', { method: 'PUT', body: p })); toast('Profile update ho gaya ✓'); });
  const savePw = () => run(async () => {
    if (pw.nw !== pw.cf) throw new Error('Naya password match nahi karta');
    await api('/auth/password', { method: 'PUT', body: { current: pw.cur, next: pw.nw } });
    setPw({ cur: '', nw: '', cf: '' }); toast('Password badal gaya ✓');
  });
  const rename = (a) => run(async () => {
    const x = await api('/accounts/' + a.id, { method: 'PUT', body: { name: ren.v } });
    setData((d) => ({ ...d, accounts: d.accounts.map((q) => (q.id === x.id ? x : q)) }));
    setRen(null); toast('Account ka naam badal gaya');
  });
  const del = () => {
    if (!confirm('Pakka? Ye wapas nahi ho sakta.')) return;
    run(async () => { await api('/auth/delete', { method: 'POST', body: { password: dp } }); logout(true); });
  };

  return (
    <>
      <h2>Profile</h2>
      <div className="panel">
        <div className="grid">
          <label className="full">Name<input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
          <label className="full">Email<input type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></label>
        </div>
        <button className="go" onClick={saveP}>Save profile</button>
      </div>

      <h2>Change password</h2>
      <div className="panel">
        <div className="grid">
          <label className="full">Current password<input type="password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></label>
          <label>New password<input type="password" value={pw.nw} onChange={(e) => setPw({ ...pw, nw: e.target.value })} /></label>
          <label>Confirm new password<input type="password" value={pw.cf} onChange={(e) => setPw({ ...pw, cf: e.target.value })} /></label>
        </div>
        <button className="go" onClick={savePw}>Update password</button>
      </div>

      <h2>Account names</h2>
      <div className="panel">
        {acc.map((a) => (
          <div className="row" key={a.id}>
            {ren?.id === a.id
              ? <><input style={{ marginTop: 0 }} autoFocus value={ren.v} onChange={(e) => setRen({ id: a.id, v: e.target.value })} /><button className="edit" onClick={() => rename(a)}>Save</button></>
              : <><div>{a.name}</div><button className="edit" onClick={() => setRen({ id: a.id, v: a.name })}>Rename</button></>}
          </div>
        ))}
      </div>

      <h2>Delete my account</h2>
      <div className="panel">
        <div className="hint">Aap ka profile, saare accounts aur saari transactions hamesha ke liye hat jayengi.</div>
        <label>Password<input type="password" value={dp} onChange={(e) => setDp(e.target.value)} /></label>
        <button className="go" style={{ background: 'var(--out)', color: '#fff' }} onClick={del}>Delete account</button>
      </div>
    </>
  );
}
