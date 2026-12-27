import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

const columns = ['subject', 'topic', 'kind', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'answer', 'explanation'];
const names = { daily: 'Daily practice', chapter: 'Chapter tests', weekly: 'Weekly tests', monthly: 'Monthly tests', mock: 'Full mock tests' };

async function readRows(file) {
  if (file.name.toLowerCase().endsWith('.xlsx')) return (await import('read-excel-file')).default(file);
  const Papa = (await import('papaparse')).default;
  return Papa.parse(await file.text(), { skipEmptyLines: true }).data;
}

function AdminTools({ tests }) {
  const [message, setMessage] = useState('');
  async function importFile(e) {
    const input = e.target;
    if (!input.files[0]) return;
    try {
      const [head, ...rows] = await readRows(input.files[0]);
      const keys = head.map((h) => String(h).trim().toLowerCase());
      const missing = columns.filter((c) => !keys.includes(c));
      if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`);
      const data = rows.map((r) => Object.fromEntries(columns.map((c) => [c, String(r[keys.indexOf(c)] ?? '').trim() || null])));
      const { error } = await supabase.from('questions').insert(data);
      if (error) throw error;
      setMessage(`Imported ${data.length} questions`);
    } catch (err) { setMessage(`Nothing imported. ${err.message}`); }
    input.value = '';
  }
  async function add(e) {
    e.preventDefault();
    const { data, error } = await supabase.rpc('add_questions', Object.fromEntries(new FormData(e.currentTarget)));
    setMessage(error ? error.message : `Added ${data} questions`);
  }
  return <div className="card">
    <h2>Question import</h2>
    <p>CSV or .xlsx with these column headings: {columns.join(', ')}</p>
    <input type="file" accept=".csv,.xlsx" onChange={importFile} />
    <form onSubmit={add}>
      <h2>Add random questions to a test</h2>
      <label className="field">Test<select name="p_test" required>{tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
      <Field label="Subject" name="p_subject" />
      <Field label="Topic" name="p_topic" required={false} />
      <Field label="How many" name="p_count" type="number" min="1" />
      <Field label="Marks each" name="p_marks" type="number" step="any" defaultValue="1" />
      <Field label="Negative marks" name="p_negative" type="number" step="any" min="0" defaultValue="0" />
      <Button>Add questions</Button>
    </form>
    {message && <p role="status">{message}</p>}
  </div>;
}

function Evaluate() {
  const [queue, setQueue] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('evaluation_queue');
    if (error) setError(error.message); else setQueue(data);
  }, []);
  useEffect(() => { load(); }, [load]);
  async function save(e, item) {
    e.preventDefault();
    const { marks, feedback } = Object.fromEntries(new FormData(e.currentTarget));
    const { error } = await supabase.rpc('grade_answer', { p_attempt: item.attempt_id, p_question: item.question_id, p_marks: Number(marks), p_feedback: feedback });
    if (error) setError(error.message); else load();
  }
  return <>
    <h2>Answers to evaluate</h2>
    {error && <p className="error" role="alert">{error}</p>}
    {!queue.length && <p>Nothing waiting.</p>}
    {queue.map((x) => <form className="card" key={x.attempt_id + x.question_id} onSubmit={(e) => save(e, x)}>
      <strong>{x.title}: {x.question}</strong>
      <p className="pre">{x.response}</p>
      {x.model && <p className="pre">Model answer: {x.model}</p>}
      <Field label={`Marks out of ${x.max_marks}`} name="marks" type="number" step="any" min="0" max={x.max_marks} />
      <Field label="Feedback" name="feedback" required={false} />
      <Button>Save marks</Button>
    </form>)}
  </>;
}

export default function Tests() {
  const { profile } = useAuth();
  const isStudent = profile.role === 'student';
  const [data, setData] = useState({ tests: [], attempts: [], stats: [] });
  const [error, setError] = useState('');
  const go = useNavigate();
  useEffect(() => {
    Promise.all([
      supabase.from('tests').select('*').order('opens_at', { ascending: false }).limit(500),
      isStudent ? supabase.rpc('my_attempts') : { data: [] },
      isStudent ? supabase.rpc('my_analytics') : { data: [] },
    ]).then((res) => {
      const failed = res.find((r) => r.error);
      if (failed) setError(failed.error.message);
      const [tests, attempts, stats] = res.map((r) => r.data ?? []);
      setData({ tests, attempts, stats });
    });
  }, [isStudent]);
  async function start(id) {
    const { data: attempt, error } = await supabase.rpc('start_test', { p_test: id });
    if (error) setError(error.message); else go(`/tests/${attempt}`);
  }
  const now = Date.now();
  return <>
    <h1>Tests</h1>
    {error && <p className="error" role="alert">{error}</p>}
    {Object.entries(names).map(([key, label]) => {
      const list = data.tests.filter((t) => t.category === key && t.status === 'published');
      return list.length > 0 && <section key={key}><h2>{label}</h2>{list.map((t) => {
        const mine = data.attempts.find((a) => a.test_id === t.id);
        const open = new Date(t.opens_at) <= now && (!t.closes_at || new Date(t.closes_at) > now);
        return <div className="card row" key={t.id}><span>{t.title}<br />{t.minutes} minutes</span>
          {mine ? <Link to={`/tests/${mine.id}`}>{mine.submitted ? 'View result' : 'Resume'}</Link>
            : isStudent && open ? <Button onClick={() => window.confirm('Start now? The timer cannot be paused.') && start(t.id)}>Start</Button>
            : <span>{open ? 'Open' : new Date(t.opens_at) > now ? `Opens ${new Date(t.opens_at).toLocaleString()}` : 'Closed'}</span>}
        </div>;
      })}</section>;
    })}
    {data.stats.length > 0 && <><h2>My performance</h2>{data.stats.map((s) => <p key={s.subject}>{s.subject}: {s.correct} of {s.total} correct, {s.attempted} attempted
      <progress value={s.correct} max={s.total} /></p>)}</>}
    {['admin', 'super_admin'].includes(profile.role) && <AdminTools tests={data.tests} />}
    {!isStudent && profile.role !== 'parent' && <Evaluate />}
  </>;
}
