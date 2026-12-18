import Logo from '../Logo';
export default function Shell({ title, sub, children }) {
  return (
    <div className="auth">
      <aside><p>Good flatmates are found before you sign the lease.</p></aside>
      <div className="auth-main">
        <div className="auth-box">
          <Logo />
          <div><h1>{title}</h1><p className="muted">{sub}</p></div>
          {children}
        </div>
      </div>
    </div>
  );
}
