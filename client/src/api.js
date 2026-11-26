let token = localStorage.getItem('kh_token');
export const getToken = () => token;
export const setToken = (t) => {
  token = t;
  t ? localStorage.setItem('kh_token', t) : localStorage.removeItem('kh_token');
};

export async function api(path, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Server se rabta nahi ho saka');
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && token && !path.startsWith('/auth/login')) window.dispatchEvent(new Event('kh-logout'));
  if (!r.ok) throw new Error(j.message || 'Kuch ghalat ho gaya');
  return j;
}
