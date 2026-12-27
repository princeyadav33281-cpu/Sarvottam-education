import { Link } from 'react-router-dom';

export default function NotFound() {
  // Supabase reports expired email links as #error=...
  const expired = window.location.hash.includes('error');
  return <><h1>{expired ? 'This link has expired' : 'Page not found'}</h1>
    <p>{expired && <Link to="/forgot">Request a new password link</Link>}</p><Link to="/">Go to the home page</Link></>;
}
