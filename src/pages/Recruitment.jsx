import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, LogOut, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { QRCode } from 'react-qrcode-logo';
import './Recruitment.css';

async function request(path, data) {
  const response = await fetch(`/api/membership/${path}`, { credentials: 'same-origin', ...(data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}) });
  const result = await response.json().catch(() => ({ error: 'Membership service is unavailable.' }));
  if (!response.ok) throw Object.assign(new Error(result.error || 'Please try again.'), { status: response.status });
  return result;
}

export default function Recruitment() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: '', roll: '', branch: '', section: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); if (step === 2) { const timer = setTimeout(() => navigate('/'), 3500); return () => clearTimeout(timer); } }, [step, navigate]);
  const field = (key, title, props = {}) => <label key={key}>{title}<input required name={key} value={values[key]} onChange={e => setValues({ ...values, [key]: e.target.value })} {...props} /></label>;
  async function submit(e) {
    e.preventDefault(); setError('');
    if (step === 0) { setStep(1); return; }
    setBusy(true);
    try { await request('register', values); setStep(2); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <main className="dq-join">
    <header className="dq-join-header"><Link to="/" aria-label="DQ home"><img src="/logo.png" alt="VJ Data Questers" /></Link><span>NEW MEMBER RECRUITMENT</span><Link to="/">Back to home</Link></header>
    <div className="dq-join-body">
      <div className="dq-join-title"><p>YOUR NEXT CHAPTER</p><h1>Find your people.<br />Join Data Questers.</h1><p>Curiosity belongs here.</p></div>
      <section className="dq-form-panel">
        {step === 2 ? <div className="dq-success" role="status"><CheckCircle2 size={64} /><h2>You&apos;re part of DQ!</h2><p>Your membership is confirmed. Taking you home...</p><Link to="/">Let&apos;s go <ArrowRight size={18} /></Link></div> : <>
          <div className="dq-progress" aria-label={`Step ${step + 1} of 2`}><span className="active">01 / Your campus</span><span className={step === 1 ? 'active' : ''}>02 / Stay connected</span></div>
          <h2 ref={heading} tabIndex={-1}>{step === 0 ? 'First, a little about you.' : `Nice to meet you${values.name ? `, ${values.name.split(' ')[0]}` : ''}!`}</h2>
          <form onSubmit={submit}>
            {step === 0 ? <div className="dq-fields">
              {field('name', 'Full name', { autoComplete: 'name', minLength: 2, maxLength: 100 })}
              {field('roll', 'Roll number', { autoCapitalize: 'characters', pattern: '[A-Za-z0-9-]{5,24}', maxLength: 24 })}
              <label>Branch<select required value={values.branch} onChange={e => setValues({ ...values, branch: e.target.value })}><option value="">Choose your branch</option>{['DS', 'CyS', 'AI&DS'].map(b => <option key={b}>{b}</option>)}</select></label>
              {field('section', 'Section', { maxLength: 10, pattern: '[A-Za-z0-9-]{1,10}', placeholder: 'A' })}
            </div> : <div className="dq-fields">
              {field('email', 'Email address', { type: 'email', autoComplete: 'email', maxLength: 254 })}
              {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', pattern: '\\+?[0-9 ()-]{10,20}', maxLength: 20 })}
              <p className="dq-privacy">DQ admins will use these details to manage your membership and contact you about club activities. Your details are not publicly listed.</p>
              <label className="dq-consent"><input type="checkbox" required /> I agree to share these details with DQ for my membership.</label>
            </div>}
            {error && <p className="dq-error" role="alert">{error}</p>}
            <div className="dq-form-actions">{step === 1 && <button type="button" className="dq-secondary" disabled={busy} onClick={() => setStep(0)}><ArrowLeft size={18} />Back</button>}<button disabled={busy}>{busy ? 'Joining...' : step === 0 ? 'Continue' : 'Join the club'}<ArrowRight size={18} /></button></div>
          </form>
        </>}
      </section>
      <p className="dq-join-note">A community for ideas, experiments, and the people behind them.</p>
    </div>
  </main>;
}

export function AdminMembers() {
  const [members, setMembers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [branch, setBranch] = useState('');
  const [qr, setQr] = useState(false);
  async function refresh() {
    setLoading(true); setError('');
    try { setMembers((await request('members')).members); } catch (err) { if (err.status === 401) setMembers(null); else setError(err.message); } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);
  async function login(e) { e.preventDefault(); setBusy(true); setError(''); try { await request('login', { email, password }); setPassword(''); await refresh(); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  const filtered = (members || []).filter(m => (!year || String(m.joining_year) === year) && (!branch || m.branch === branch) && `${m.name} ${m.roll} ${m.email} ${m.section}`.toLowerCase().includes(query.toLowerCase()));
  function exportCsv() {
    const columns = ['name', 'roll', 'branch', 'section', 'email', 'phone', 'joining_year'];
    const quote = value => `"${String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
    const url = URL.createObjectURL(new Blob([[columns.join(','), ...filtered.map(m => columns.map(c => quote(m[c])).join(','))].join('\r\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'dq-members.csv'; a.click(); URL.revokeObjectURL(url);
  }
  const joinUrl = `${window.location.origin}/join`;
  return <main className="dq-admin">
    {members === null ? <section className="dq-login"><ShieldCheck size={34} /><p>ADMINS ONLY</p><h1>Welcome back.</h1><form onSubmit={login}><label>Email<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>{error && <p className="dq-error" role="alert">{error}</p>}<button disabled={busy || loading}>{loading ? 'Checking session...' : busy ? 'Signing in...' : 'Sign in'}<ArrowRight size={18} /></button></form></section> : <>
      <div className="dq-admin-heading"><div><p>DQ / MEMBERSHIP</p><h1>Club members <span>{members.length}</span></h1></div><div className="dq-toolbar"><button className="dq-secondary" onClick={() => setQr(!qr)}>Recruitment QR</button><button title="Refresh members" aria-label="Refresh members" onClick={refresh} disabled={loading}><RefreshCw size={18} /></button><button title="Download filtered members" aria-label="Download filtered members" onClick={exportCsv}><Download size={18} /></button><button className="dq-secondary" onClick={async () => { try { await request('logout', {}); setMembers(null); } catch (err) { setError(err.message); } }}><LogOut size={18} />Sign out</button></div></div>
      {qr && <section className="dq-qr"><QRCode id="dq-recruitment-qr" value={joinUrl} size={200} quietZone={16} /><div><h2>Join Data Questers</h2><a href={joinUrl}>{joinUrl}</a>{/localhost|127\.0\.0\.1/.test(window.location.hostname) && <p>Local preview only. This QR is not accessible on other phones until the website is published.</p>}<button onClick={() => { const a = document.createElement('a'); a.href = document.getElementById('dq-recruitment-qr').toDataURL(); a.download = 'dq-recruitment-qr.png'; a.click(); }}><Download size={18} />Download QR</button></div></section>}
      <div className="dq-filters"><label><Search size={18} /><input aria-label="Search members" placeholder="Search name, roll, email or section" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Joining year" value={year} onChange={e => setYear(e.target.value)}><option value="">All joining years</option>{[...new Set(members.map(m => m.joining_year))].sort((a,b) => b-a).map(y => <option key={y}>{y}</option>)}</select><select aria-label="Branch" value={branch} onChange={e => setBranch(e.target.value)}><option value="">All branches</option>{['DS', 'CyS', 'AI&DS'].map(b => <option key={b}>{b}</option>)}</select></div>
      {error && <p className="dq-error" role="alert">{error}</p>}
      <p>{filtered.length} members {loading && '/ Refreshing...'}</p><div className="dq-table-wrap"><table><thead><tr>{['Name', 'Roll number', 'Branch', 'Section', 'Email', 'Phone', 'Joining year'].map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>{filtered.map(m => <tr key={m.id}>{['name','roll','branch','section','email','phone','joining_year'].map(c => <td key={c}>{m[c]}</td>)}</tr>)}</tbody></table>{!filtered.length && <p className="dq-empty">{members.length ? 'No members match these filters.' : 'No registrations yet. Your next club chapter starts here.'}</p>}</div>
    </>}
  </main>;
}
