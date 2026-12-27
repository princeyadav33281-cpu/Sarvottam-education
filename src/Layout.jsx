import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { supabase } from './supabase.js';
import { useAuth } from './AuthContext.jsx';

export default function Layout() {
  const { session, profile } = useAuth();

  const role = profile?.approved ? profile.role : null;

  const links = role
    ? [
        ['school', 'School'],
        ['exams', 'Exams'],
        ['courses', 'Courses'],
        ['tests', 'Tests'],
        ['library', 'Library'],
        ['institute', 'Institute'],

        ...(['teacher', 'admin', 'super_admin'].includes(role)
          ? [['manage', 'Manage']]
          : []),

        ...(['admin', 'super_admin'].includes(role)
          ? [['panel', 'Admin']]
          : [])
      ]
    : [];

  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) return;

    supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'site_notice')
      .maybeSingle()
      .then(({ data }) => {
        setNotice(data?.value ?? '');
      });
  }, []);

  return (
    <>
      <header>
        <Link to="/" className="brand">
          <img src="/icons/icon-192.png" alt="" />
          Sarvottam
        </Link>

        <nav>
          <NavLink to="/" end>
            Home
          </NavLink>

          {session ? (
            <NavLink to="/dashboard">Dashboard</NavLink>
          ) : (
            <NavLink to="/login">Sign in</NavLink>
          )}

          {links.map(([to, label]) => (
            <NavLink key={to} to={`/${to}`}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main>
        {notice && (
          <p className="card noprint" role="status">
            {notice}
          </p>
        )}

        <Outlet />
      </main>

      <footer>
        Sarvottam Coaching Centre, since 2020
      </footer>
    </>
  );
}
