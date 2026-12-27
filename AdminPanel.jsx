import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

// name: [table, select, search column, filter column, filter values]
const reports = {
  Users: ['profiles', 'full_name,email,phone,role,approved', 'full_name', 'role', ['student', 'teacher', 'parent', 'admin', 'super_admin']],
  'Student records': ['student_records', 'admission_no,father_name,dob,admitted_on,profiles(full_name,email)', 'admission_no'],
  Admissions: ['admissions', 'student_name,class_sought,guardian_name,phone,status,created_at', 'student_name', 'status', ['new', 'contacted', 'admitted', 'rejected']],
  Fees: ['fee_dues', 'title,amount,due_date,profiles(full_name)', 'title'],
  Payments: ['payments', 'receipt_no,amount,method,reference,received_on,status,fee_dues(title,profiles(full_name))', 'reference', 'status', ['pending', 'verified', 'rejected']],
  Attendance: ['attendance', 'day,status,profiles(full_name),batches(name)', null, 'status', ['present', 'absent', 'late']],
  'Audit log': ['audit_logs', 'at,actor,action,table_name,row_id,changes', 'table_name', 'action', ['INSERT', 'UPDATE', 'DELETE']],
};
// Turns nested rows into flat columns
const flat = (row, prefix = '') => Object.entries(row).reduce((out, [k, v]) => Object.assign(out,
  v && typeof v === 'object' && k !== 'changes' ? flat(v, `${prefix}${k}.`) : { [prefix + k]: v && typeof v === 'object' ? JSON.stringify(v) : v ?? '' }), {});
// Leading = + - @ would run as a formula in spreadsheets
const csvCell = (v) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

function Reports() {
  const [name, setName] = useState('Users');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ rows: [], count: 0 });
  const [message, setMessage] = useState('');
  const [table, select, searchCol, filterCol, options] = reports[name];

  const query = useCallback((from, to) => {
    let q = supabase.from(table).select(select, { count: 'exact' }).order(table === 'audit_logs' ? 'id' : table === 'payments' ? 'receipt_no' : 'id', { ascending: table !== 'audit_logs' }).range(from, to);
    if (search && searchCol) q = q.ilike(searchCol, `%${search}%`);
    if (filter) q = q.eq(filterCol, filter);
    return q;
  }, [table, select, search, filter, searchCol, filterCol]);
  useEffect(() => {
    let stale = false;
    query(page * 25, page * 25 + 24).then(({ data, count, error }) => {
      if (stale) return;
      setMessage(error?.message ?? '');
      setData({ rows: (data ?? []).map((r) => flat(r)), count: count ?? 0 });
    });
    return () => { stale = true; };
  }, [query, page]);

  async function exportFile(type) {
    const all = [];
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await query(from, from + 999);
      if (error) return setMessage(error.message);
      all.push(...data.map((r) => flat(r)));
      if (data.length < 1000) break;
    }
    if (!all.length) return setMessage('Nothing to export');
    const head = [...new Set(all.flatMap(Object.keys))];
    if (type === 'xlsx') {
      const write = (await import('write-excel-file')).default;
      const rows = [head, ...all.map((r) => head.map((h) => r[h] ?? ''))];
      return write(rows.map((r) => r.map((v) => ({ type: String, value: String(v).slice(0, 32000) }))), { fileName: `${name}.xlsx` });
    }
    const csv = [head, ...all.map((r) => head.map((h) => r[h] ?? ''))].map((r) => r.map(csvCell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv' }));
    a.download = `${name}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const head = Object.keys(data.rows[0] ?? {});
  return <section>
    <div className="noprint">
      <h2>Reports</h2>
      <label className="field">Report<select value={name} onChange={(e) => { setName(e.target.value); setFilter(''); setSearch(''); setPage(0); }}>{Object.keys(reports).map((n) => <option key={n}>{n}</option>)}</select></label>
      {searchCol && <label className="field">Search {searchCol.replace('_', ' ')}<input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></label>}
      {filterCol && <label className="field">Filter {filterCol}<select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(0); }}><option value="">All</option>{options.map((o) => <option key={o}>{o}</option>)}</select></label>}
      <div className="row"><button onClick={() => exportFile('csv')}>Export CSV</button><button onClick={() => exportFile('xlsx')}>Export Excel</button><button onClick={() => window.print()}>Print this page to PDF</button></div>
      {message && <p role="status">{message}</p>}
    </div>
    <div className="scroll"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{data.rows.map((r, i) => <tr key={i}>{head.map((h) => <td key={h}>{String(r[h] ?? '').slice(0, 200)}</td>)}</tr>)}</tbody></table></div>
    <div className="row noprint"><button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page + 1}, {data.count} records</span><button disabled={(page + 1) * 25 >= data.count} onClick={() => setPage(page + 1)}>Next</button></div>
  </section>;
}

export default function AdminPanel() {
  const { profile } = useAuth();
  const isSuper = profile.role === 'super_admin';
  const [d, setD] = useState({ stats: {}, perms: [], settings: [], doubts: [], work: [] });
  const [message, setMessage] = useState('');
  const load = useCallback(async () => {
    const res = await Promise.all([
      supabase.rpc('admin_stats'), supabase.from('admin_permissions').select('*').order('area'), supabase.from('app_settings').select('*').order('key'),
      supabase.from('doubts').select('id,question,answer').order('created_at', { ascending: false }).limit(20),
      supabase.from('homework_submissions').select('id,answer').limit(20),
    ]);
    const failed = res.find((r) => r.error);
    if (failed) setMessage(failed.error.message);
    const [stats, perms, settings, doubts, work] = res.map((r) => r.data ?? []);
    setD({ stats, perms, settings, doubts, work });
  }, []);
  useEffect(() => { load(); }, [load]);
  async function run(request) {
    const { error } = await request;
    setMessage(error ? error.message : 'Saved');
    load();
  }
  const remove = (table, id) => window.confirm('Remove this permanently?') && run(supabase.from(table).delete().eq('id', id).select().single());

  return <>
    <div className="noprint">
      <h1>{isSuper ? 'Super Admin' : 'Admin'} panel</h1>
      <p><Link to="/admin">Users, roles and parent links</Link><br /><Link to="/manage">Courses, classes, batches, exams, content, fees, admissions, announcements</Link><br /><Link to="/institute">Payments and documents</Link><br /><Link to="/library">Library moderation</Link></p>
      {message && <p role="status">{message}</p>}
      <h2>Analytics</h2>
      {Object.entries(d.stats).map(([title, series]) => {
        const max = Math.max(1, ...Object.values(series ?? {}).map(Number));
        return <div className="card" key={title}><h3>{title}</h3>{series ? Object.entries(series).map(([k, v]) => <label key={k} className="field">{k}: {v}<progress value={v} max={max} /></label>) : <p>No data yet.</p>}</div>;
      })}
      <h2>Send notification</h2>
      <form className="card" onSubmit={(e) => { e.preventDefault(); run(supabase.rpc('send_notification', Object.fromEntries(new FormData(e.currentTarget)))); e.currentTarget.reset(); }}>
        <Field label="Title" name="p_title" /><Field label="Message" name="p_body" />
        <label className="field">Send to<select name="p_role"><option value="">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="parent">Parents</option></select></label>
        <Button>Send</Button></form>
      {isSuper && <>
        <h2>Admin permissions</h2>
        {d.perms.map((p) => <label className="option" key={p.area}><input type="checkbox" checked={p.enabled} onChange={() => run(supabase.from('admin_permissions').update({ enabled: !p.enabled }).eq('area', p.area))} /> Admins can change {p.area}</label>)}
        <h2>App settings</h2>
        {d.settings.map((s) => <form key={`${s.key}-${s.value}`} onSubmit={(e) => { e.preventDefault(); run(supabase.from('app_settings').update({ value: new FormData(e.currentTarget).get('value') }).eq('key', s.key)); }}>
          <Field label={s.key === 'admissions_open' ? 'Admissions open (yes or no)' : 'Notice shown on every page'} name="value" required={false} defaultValue={s.value} /><Button>Save</Button></form>)}
      </>}
      <h2>Moderation</h2>
      {d.doubts.map((x) => <div className="card row" key={x.id}><span>Doubt: {x.question} {x.answer}</span><button onClick={() => remove('doubts', x.id)}>Remove</button></div>)}
      {d.work.map((x) => <div className="card row" key={x.id}><span>Submission: {x.answer.slice(0, 200)}</span><button onClick={() => remove('homework_submissions', x.id)}>Remove</button></div>)}
    </div>
    <Reports />
  </>;
}
