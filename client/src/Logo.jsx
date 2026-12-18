import { Link } from 'react-router-dom';
export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo">
      <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true">
        <path d="M0 15a15 15 0 0 1 30 0v19H0z" fill="#123c32" /><circle cx="21" cy="21" r="3.2" fill="#f2b632" />
      </svg>
      FlatMatch
    </Link>
  );
}
