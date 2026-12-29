import { Link } from 'react-router-dom';
import Logo from '../Logo';
import Footer from '../Footer';

const Door = ({ cls, initial, name, where }) => (
  <div className={'door ' + cls}>
    <div className="door-face">{initial}</div>
    <b>{name}</b><span>{where}</span>
    <ul><li>Sleeps at 11 PM</li><li>Vegetarian</li><li>Non-smoker</li></ul>
  </div>
);
const steps = [
  ['Tell us how you live', 'Your city, budget, food, bedtime, pets and daily habits.'],
  ['Swipe on people who fit', 'Everyone comes with a compatibility score. Like them or pass.'],
  ['Match and talk', 'If they like you back, chat right away and go see the flat.'],
];

export default function Landing() {
  return (
    <div className="landing">
      <header>
        <Logo />
        <div className="row"><Link className="btn ghost" to="/login">Log in</Link><Link className="btn primary" to="/signup">Sign up</Link></div>
      </header>
      <section className="hero">
        <div>
          <h1>Find a flatmate you can actually live with</h1>
          <p>Same bedtime, same budget, same idea of a clean kitchen. FlatMatch introduces you to people whose daily life fits yours.</p>
          <div className="cta"><Link className="btn primary big" to="/signup">Create your profile</Link><Link className="btn big" to="/login">I have an account</Link></div>
        </div>
        <div className="doors" aria-hidden="true">
          <Door cls="one" initial="R" name="Rahul, 25" where="HSR Layout, Bangalore" />
          <Door cls="two" initial="A" name="Amit, 24" where="Koramangala, Bangalore" />
          <div className="seal"><b>92%</b>match</div>
        </div>
      </section>
      <section className="steps">
        <h2>How it works</h2>
        <ol>{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>
      <Footer note="FlatMatch is for finding flatmates. It is not a dating app." />
    </div>
  );
}
