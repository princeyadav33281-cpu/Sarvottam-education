import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

const categories = { book: 'PDF books', ncert: 'NCERT materials', bihar_notes: 'Bihar Board notes', chapter_notes: 'Chapter notes', worksheet: 'Worksheets', model_paper: 'Model papers', previous_paper: 'Previous year papers', formula_sheet: 'Formula sheets', revision_notes: 'Revision notes', current_affairs: 'Current affairs', static_gk: 'Static GK' };
const grades = Array.from({ length: 12 }, (_, i) => i + 1);
const bucket = () => supabase.storage.from('library');

function Pick({ label, name, empty, options, ...props }) {
  return <label className="field">{label}<select name={name} {...props}>
    {empty && <option value="">{empty}</option>}
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select></label>;
}

function Upload({ onDone }) {
  const [courses, setCourses] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { profile } = useAuth();
  useEffect(() => { supabase.from('courses').select('id,title').order('title').then(({ data }) => setCourses(data ?? [])); }, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const { file, ...values } = Object.fromEntries(new FormData(form));
    Object.keys(values).forEach((k) => { values[k] = values[k] || null; });
    if (Boolean(file.size) === Boolean(values.external_url)) return setMessage('Choose a PDF or enter a link, not both.');
    setBusy(true);
    let path = null;
    if (file.size) {
      path = `${profile.id}/${crypto.randomUUID()}.pdf`;
      const { error } = await bucket().upload(path, file, { contentType: file.type });
      if (error) { setBusy(false); return setMessage(error.message); }
    }
    const status = profile.role === 'teacher' ? 'pending' : 'published';
    const { error } = await supabase.from('library_items').insert({ ...values, file_path: path, status });
    if (error && path) await bucket().remove([path]);
    setBusy(false);
    setMessage(error ? error.message : status === 'pending' ? 'Uploaded. Waiting for admin approval.' : 'Published');
    if (!error) { form.reset(); onDone(); }
  }

  return <details className="card"><summary>Upload material</summary>
    <form onSubmit={submit}>
      <Field label="Title" name="title" />
      <Pick label="Category" name="category" options={Object.entries(categories)} />
      <Pick label="Class" name="class_grade" empty="Any" options={grades.map((g) => [g, g])} />
      <Field label="Subject" name="subject" required={false} />
      <Field label="Chapter" name="chapter" required={false} />
      <Field label="Year" name="year" type="number" required={false} />
      <Pick label="Who can read" name="course_id" empty="All approved users" options={courses.map((c) => [c.id, `Course: ${c.title}`])} />
      <Field label="PDF file (up to 50 MB)" name="file" type="file" accept="application/pdf" required={false} />
      <Field label="Or official web link" name="external_url" type="url" pattern="https://.*" required={false} />
      <label><input type="checkbox" required /> I have the right to share this material</label>
      <p><Button disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</Button></p>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}

export default function Library() {
  const { profile } = useAuth();
  const isAdmin = ['admin', 'super_admin'].includes(profile.role);
  const [filter, setFilter] = useState({ search: '', category: '', grade: '', saved: false, pending: false });
  const [limit, setLimit] = useState(30);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const set = (patch) => { setFilter((f) => ({ ...f, ...patch })); setLimit(30); };

  const load = useCallback(async () => {
    let q = supabase.from('library_items').select(`*,library_bookmarks${filter.saved ? '!inner' : ''}(item_id)`).order('created_at', { ascending: false }).limit(limit);
    const term = filter.search.replace(/[,()%*\\"]/g, ' ').trim();
    if (term) q = q.or(`title.ilike.%${term}%,subject.ilike.%${term}%,chapter.ilike.%${term}%`);
    if (filter.category) q = q.eq('category', filter.category);
    if (filter.grade) q = q.eq('class_grade', filter.grade);
    if (filter.pending) q = q.eq('status', 'pending');
    const { data, error } = await q;
    setError(error?.message ?? '');
    setItems(data ?? []);
  }, [filter, limit]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function run(request) {
    const { error } = await request;
    if (error) setError(error.message); else await load();
    return !error;
  }
  async function download(item) {
    // The link expires after 60 seconds
    const { data, error } = await bucket().createSignedUrl(item.file_path, 60, { download: `${item.title.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '')}.pdf` });
    if (error) setError(error.message); else window.location.assign(data.signedUrl);
  }
  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    if (await run(supabase.from('library_items').delete().eq('id', item.id).select().single()) && item.file_path) await bucket().remove([item.file_path]);
  }

  return <>
    <h1>Digital library</h1>
    {(isAdmin || profile.role === 'teacher') && <Upload onDone={load} />}
    <label className="field">Search title, subject or chapter<input type="search" value={filter.search} onChange={(e) => set({ search: e.target.value })} /></label>
    <Pick label="Category" empty="All categories" options={Object.entries(categories)} value={filter.category} onChange={(e) => set({ category: e.target.value })} />
    <Pick label="Class" empty="All classes" options={grades.map((g) => [g, g])} value={filter.grade} onChange={(e) => set({ grade: e.target.value })} />
    <label className="option"><input type="checkbox" checked={filter.saved} onChange={(e) => set({ saved: e.target.checked })} /> My bookmarks</label>
    {isAdmin && <label className="option"><input type="checkbox" checked={filter.pending} onChange={(e) => set({ pending: e.target.checked })} /> Waiting for approval</label>}
    {error && <p className="error" role="alert">{error}</p>}
    {!items && <p role="status">Loading…</p>}
    {items?.length === 0 && <p>No materials found.</p>}
    {items?.map((item) => {
      const saved = item.library_bookmarks.length > 0;
      return <div className="card" key={item.id}>
        <strong>{item.title}</strong><br />
        {[categories[item.category], item.class_grade && `Class ${item.class_grade}`, item.subject, item.chapter, item.year].filter(Boolean).join(', ')}
        {item.status === 'pending' && <p>Waiting for approval</p>}
        <div className="row">
          {item.file_path ? <Button onClick={() => download(item)}>Download PDF</Button> : <a href={item.external_url} target="_blank" rel="noreferrer">Open link</a>}
          <button onClick={() => run(saved ? supabase.from('library_bookmarks').delete().eq('item_id', item.id) : supabase.from('library_bookmarks').insert({ item_id: item.id }))}>{saved ? 'Remove bookmark' : 'Bookmark'}</button>
          {isAdmin && item.status === 'pending' && <>
            {item.file_path && <span>Check the file before publishing.</span>}
            <button onClick={() => run(supabase.from('library_items').update({ status: 'published' }).eq('id', item.id))}>Publish</button></>}
          {(isAdmin || (item.uploaded_by === profile.id && item.status === 'pending')) && <button onClick={() => remove(item)}>Delete</button>}
        </div>
      </div>;
    })}
    {items?.length === limit && <Button onClick={() => setLimit(limit + 30)}>Load more</Button>}
  </>;
}
