import { useEffect, useState } from 'react';

export default function Splash() {
  const [st, setSt] = useState('on');
  const end = () => setSt((x) => (x === 'on' ? 'leave' : x));
  useEffect(() => {
    const r = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(end, r ? 500 : 2600);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (st !== 'leave') return;
    const t = setTimeout(() => setSt('gone'), 600);
    return () => clearTimeout(t);
  }, [st]);
  if (st === 'gone') return null;
  return (
    <div className={'splash' + (st === 'leave' ? ' leave' : '')} onClick={end} role="presentation">
      <svg className="sp-logo" viewBox="60 60 420 370" aria-hidden="true">
        <g className="sp-coin"><circle cx="236" cy="166" r="74" fill="#ffb627" /><circle cx="236" cy="166" r="50" fill="none" stroke="#e08f00" strokeWidth="9" /></g>
        <g className="sp-wallet"><rect x="86" y="190" width="340" height="216" rx="42" fill="#ffffff" /><rect x="276" y="266" width="186" height="86" rx="43" fill="#0b5a54" /><circle className="sp-dot" cx="320" cy="309" r="17" fill="#ffb627" /></g>
      </svg>
      <div className="sp-name" aria-label="Kharcha">{[...'Kharcha'].map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</div>
      <p className="sp-tag">Apna paisa, apna hisaab</p>
    </div>
  );
}
