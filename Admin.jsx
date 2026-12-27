import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui.jsx';

export default function Admin() {
  const { profile: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');
  const isSuper = me.role === 'super_admin';
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(0);
  const [everyone, setEveryone] = useState([]);

  const load = useCallback(async () => {
    let q = supabase.from('profiles').select('*').order('approved').order('full_name').order('id').range(page * 25, page * 25 + 24);
    const term = search.replace(/[,()%*\\"]/g, ' ').trim();
    if (term) q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
    if (role) q = q.eq('role', role);
    const { data, error } = await q;
    if (error) setMessage(error.message); else setUsers(data);
    const all = await supabase.from('profiles').select('id,full_name,email,role').in('role', ['parent', 'student']).limit(1000);
    setEveryone(all.data ?? []);
  }, [search, role, page]);
  useEffect(() => { load(); }, [load]);

  async function run(fn, args) {
    const { error } = await supabase.rpc(fn, args);
    setMessage(error ? error.message : 'Saved');
    load();
  }

  function link(e) {
    e.preventDefault();
    run('link_parent', Object.fromEntries(new FormData(e.currentTarget)));
  }

  const pick = (name, role) => (
    <label className="field">{role}
      <select name={name} required><option value="">Choose {role}</option>
        {everyone.filter((u) => u.role === role).map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
      </select>
    </label>
  );

  return (
    <>
      <h1>Manage users</h1>
      {message && <p role="status">{message}</p>}
      <label className="field">Search name or email<input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></label>
      <label className="field">Role<select value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }}><option value="">All</option>{['student', 'teacher', 'parent', 'admin', 'super_admin'].map((r) => <option key={r}>{r}</option>)}</select></label>
      {users.map((u) => {
        const locked = u.id === me.id || u.role === 'super_admin' || (u.role === 'admin' && !isSuper);
        return (
          <div className="card row" key={u.id}>
            <span><strong>{u.full_name || 'No name'}</strong><br />{u.email}<br />{u.role}{u.approved ? '' : ', waiting for approval'}</span>
            {!locked && <span className="row">
              <Button onClick={() => run('set_approval', { target: u.id, value: !u.approved })}>{u.approved ? 'Suspend' : 'Approve'}</Button>
              {isSuper && <select aria-label={`Role for ${u.email}`} value={u.role}
                onChange={(e) => window.confirm(`Make ${u.email} ${e.target.value}?`) && run('set_role', { target: u.id, new_role: e.target.value })}>
                {['student', 'teacher', 'parent', 'admin'].map((r) => <option key={r}>{r}</option>)}
              </select>}
            </span>}
          </div>
        );
      })}
      <div className="row"><button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><button disabled={users.length < 25} onClick={() => setPage(page + 1)}>Next</button></div>
      <form className="card" onSubmit={link}>
        <h2>Link parent to student</h2>
        {pick('parent', 'parent')}{pick('child', 'student')}
        <Button>Link accounts</Button>
      </form>
    </>
  );
}
