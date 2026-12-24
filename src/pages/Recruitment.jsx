import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import RecruitmentScene from '../components/RecruitmentScene';
import './Recruitment.css';

export default function Recruitment() {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const still = reduced || paused;
  return <main className="dq-join" data-still={!!still}>
    <RecruitmentScene paused={still} />
    <header className="dq-join-header"><Link to="/" aria-label="DQ home"><img src="/logo.png" alt="VJ Data Questers" /></Link>{!reduced && <button type="button" className="dq-motion" onClick={() => setPaused(!paused)}>
        {paused ? <Play size={14} /> : <Pause size={14} />}{paused ? 'Play' : 'Pause'} motion
      </button>}<Link to="/">Back to home</Link></header>
    <div className="dq-join-body">
      <div className="dq-join-title">
        <p>VJ DATA QUESTERS</p>
        <h1>Just missed it.<br /><em>Stay connected.</em></h1>
        <div className="dq-photos" aria-hidden="true">
          <figure><img src="/home-6.jpg" alt="" /><figcaption>DQ TEAM</figcaption></figure>
          <figure><img src="/events/HIT-5.0-2K26/hit-3.jpeg" alt="" /><figcaption>HIT 5.0</figcaption></figure>
        </div>
      </div>
      <section className="dq-form-panel dq-closed" aria-labelledby="registration-closed">
        <p className="dq-closed-label">REGISTRATIONS CLOSED</p>
        <h2 id="registration-closed">Still interested?</h2>
        <p>Registrations are now closed. Contact our admins for further updates.</p>
        <div className="dq-admin-contacts">
          <a href="tel:+917989952046"><span>Manjula <small>Admin</small></span><span>+91 7989952046</span></a>
          <a href="tel:+917981547044"><span>Urjit <small>Admin</small></span><span>+91 7981547044</span></a>
        </div>
        <a className="dq-closed-instagram" href="https://www.instagram.com/vjdataquesters.club/" target="_blank" rel="noopener noreferrer"><Instagram size={20} /> Follow @vjdataquesters.club</a>
      </section>

    </div>
  </main>;
}
