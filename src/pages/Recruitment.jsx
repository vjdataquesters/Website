import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Instagram, Pause, Play } from 'lucide-react';
import { api } from '../utils/api';
import './Recruitment.css';
import { domains, wordCount, validateAnswers } from '../data/recruitment';
import { motion, useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import RecruitmentScene from '../components/RecruitmentScene';

export default function Recruitment() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: '', roll: '', branch: '', section: '', email: '', phone: '', domain: '', domainReason: '', dqReason: '', expectations: '' });
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [paused, setPaused] = useState(false);
  const still = reduced || paused;
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
    if (step !== 4 || still) return;
    const panel = heading.current.parentElement;
    const animation = gsap.context(() => {
      gsap.from('.dq-badge', { scale: 0.3, rotate: -25, duration: 0.65, ease: 'back.out(2)' });
      gsap.from('.dq-badge i', { x: 0, y: 0, scale: 0, duration: 0.7, ease: 'power3.out' });
      gsap.from('.dq-success > :not(.dq-badge)', { y: 12, opacity: 0, stagger: 0.09, duration: 0.4 });
    }, panel);
    return () => animation.revert();
  }, [step, still]);
  const field = (key, title, props = {}) => <label key={key}>{title}<input required name={key} value={values[key]} onChange={e => setValues({ ...values, [key]: e.target.value })} {...props} /></label>;
  async function submit(e) {
    e.preventDefault(); setError('');
    if (step < 2) { setStep(step + 1); return; }
    if (step === 2) { if (!domains.includes(values.domain) || wordCount(values.domainReason) < 50) { setError('Choose a domain and tell us about it in at least 50 words.'); return; } setStep(3); return; }
    const validation = validateAnswers(values);
    if (validation) { setError(validation); return; }
    setBusy(true);
    try {
      const { data } = await api.post('/membership', { ...values, consent: e.currentTarget.elements.consent.checked });
      if (data?.success) setStep(4);
      else setError('Registration was not confirmed. Please try again.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to join right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const answer = (key, title, minimum = 0) => <label className="dq-answer">{title}<textarea required={minimum > 0} maxLength={5000} rows={6} value={values[key]} onChange={e => setValues({ ...values, [key]: e.target.value })} aria-describedby={`${key}-count`} /><span id={`${key}-count`} className={wordCount(values[key]) >= minimum ? 'dq-count-ready' : ''}>{wordCount(values[key])} words{minimum > 0 && ` / ${minimum} minimum`}{minimum > 0 && wordCount(values[key]) >= minimum ? ' - Looking good!' : ''}</span>{minimum > 0 && <progress max={minimum} value={Math.min(minimum, wordCount(values[key]))} aria-label={`${title} word progress`} />}</label>;
  return <main className="dq-join" data-still={!!still}>
    <RecruitmentScene paused={still} />
    <header className="dq-join-header"><Link to="/" aria-label="DQ home"><img src="/logo.png" alt="VJ Data Questers" /></Link>{!reduced && <button type="button" className="dq-motion" onClick={() => setPaused(!paused)}>
        {paused ? <Play size={14} /> : <Pause size={14} />}{paused ? 'Play' : 'Pause'} motion
      </button>}<Link to="/">Back to home</Link></header>
    <div className="dq-join-body">
      <div className="dq-join-title">
        <p>VJ DATA QUESTERS</p>
        <h1>{step === 4 ? <>Welcome to<br /><em>the club!</em></> : <>Find your people.<br /><em>Join Data Questers.</em></>}</h1>
        <div className="dq-photos" aria-hidden="true">
          <figure><img src="/home-6.jpg" alt="" /><figcaption>DQ TEAM</figcaption></figure>
          <figure><img src="/events/HIT-5.0-2K26/hit-3.jpeg" alt="" /><figcaption>HIT 5.0</figcaption></figure>
        </div>
      </div>
      <section className="dq-form-panel">
        {step === 4 ? <div className="dq-success" role="status">
          <div className="dq-badge" aria-hidden="true">
            <CheckCircle2 size={58} />
            {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 360 / 14}deg) translateY(-58px)` }} />)}
          </div>
          <h2 ref={heading} tabIndex={-1}>You’re part of Data Questers now!</h2>
          <p>Follow us on Instagram for upcoming events, workshops and your first chance to meet the team.</p>
          <a href="https://www.instagram.com/vjdataquesters.club/" target="_blank" rel="noopener noreferrer">
            <Instagram size={20} /> @vjdataquesters.club
          </a>
          <Link className="dq-secondary" to="/">Go to home <ArrowRight size={16} /></Link>
        </div> : <>
          <div className="dq-progress" aria-label={`Step ${step + 1} of 4`}>{['Your campus', 'Connect', 'Your domain', 'Your voice'].map((label, i) => <span key={label} className={i <= step ? 'active' : ''}>{i + 1} / {label}</span>)}</div>
          <h2 ref={heading} tabIndex={-1}>{['First, a little about you.', `Nice to meet you, ${values.name.split(' ')[0]}!`, 'Where would you love to contribute?', 'Bring your voice to DQ.'][step]}</h2>
          <motion.form key={step} initial={still ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }} onSubmit={submit}>
            {step === 0 ? <div className="dq-fields">
              {field('name', 'Full name', { autoComplete: 'name', minLength: 2, maxLength: 100 })}
              {field('roll', 'Roll number', { autoCapitalize: 'characters', pattern: '[A-Za-z0-9\\-]{5,24}', maxLength: 24 })}
              <label>Branch<select required value={values.branch} onChange={e => setValues({ ...values, branch: e.target.value })}><option value="">Choose your branch</option>{['DS', 'CyS', 'AI&DS'].map(b => <option key={b}>{b}</option>)}</select></label>
              <label>Section
                <select required name="section" value={values.section} onChange={e => setValues({ ...values, section: e.target.value })}>
                  <option value="">Choose your section</option>
                  {['A', 'B', 'C'].map(section => <option key={section}>{section}</option>)}
                </select>
              </label>
            </div> : step === 1 ? <div className="dq-fields">
              {field('email', 'Email address', { type: 'email', autoComplete: 'email', maxLength: 254 })}
              {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', pattern: '\\+?[0-9 \\(\\)\\-]{10,20}', maxLength: 20 })}
            </div> : step === 2 ? <div className="dq-fields">
              <label className="dq-answer">Which domain are you interested in?<select required value={values.domain} onChange={e => setValues({ ...values, domain: e.target.value })}><option value="">Find your domain</option>{domains.map(d => <option key={d}>{d}</option>)}</select></label>
              {answer('domainReason', 'Why are you interested in this domain?', 50)}
            </div> : <div className="dq-fields">
              {answer('dqReason', 'Why are you interested in DQ?', 30)}
              {answer('expectations', 'What are your expectations from DQ? (Optional)')}
              <p className="dq-privacy">DQ admins will use these details and answers to manage your membership and contact you about club activities. They are not publicly listed.</p>
              <label className="dq-consent"><input type="checkbox" name="consent" required /> I agree to share these details with DQ for my membership.</label>
            </div>}
            {error && <p className="dq-error" role="alert">{error}</p>}
            <div className="dq-form-actions">{step > 0 && <button type="button" className="dq-secondary" disabled={busy} onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={18} />Back</button>}<button disabled={busy}>{busy ? 'Joining...' : step < 3 ? 'Continue' : 'Join the club'}<ArrowRight size={18} /></button></div>
          </motion.form>
        </>}
      </section>

    </div>
  </main>;
}
