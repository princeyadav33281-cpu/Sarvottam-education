import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { Button } from '../components/ui.jsx';

function Result({ id }) {
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { supabase.rpc('get_result', { p_attempt: id }).then(({ data, error }) => (error ? setError(error.message) : setR(data))); }, [id]);
  if (!r) return <p role="status">{error || 'Loading…'}</p>;
  if (!r.released) return <><h1>Submitted</h1><p>Results have not been released yet.</p><Link to="/tests">All tests</Link></>;
  return <>
    <Link to="/tests">All tests</Link>
    <h1>Score: {r.score}</h1>
    {r.pending > 0 && <p>{r.pending} written answers are waiting for evaluation. Score and rank may change.</p>}
    <h2>Rank list</h2>
    <ul>{r.ranks?.map((x, i) => <li key={i}>{x.rank}. {x.name}{x.me && ' (you)'}: {x.score}</li>)}</ul>
    <h2>Answers</h2>
    {r.rows?.map((q) => <div className="card" key={q.id}><strong>{q.question}</strong>
      <p className="pre">Your answer: {q.given || 'Not answered'}<br />{q.answer && `Correct answer: ${q.answer}`}<br />Marks: {q.marks ?? 'Pending'} of {q.max}</p>
      <p className="pre">{q.explanation}</p><p>{q.feedback}</p></div>)}
  </>;
}

function Paper({ id }) {
  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef({});
  const queue = useRef(Promise.resolve());
  const deadline = useRef(0);
  const busy = useRef(false);

  // Saves run one at a time so an older answer never overwrites a newer one
  const save = () => (queue.current = queue.current.then(async () => {
    const { error } = await supabase.rpc('save_answers', { p_attempt: id, p_responses: latest.current });
    setError(error ? `Not saved: ${error.message}` : '');
  }));

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    await save();
    const { error } = await supabase.rpc('submit_test', { p_attempt: id });
    busy.current = false;
    if (error) setError(`Not submitted, check your connection: ${error.message}`); else setDone(true);
  }

  useEffect(() => {
    supabase.rpc('get_paper', { p_attempt: id }).then(({ data, error }) => {
      if (error) return setError(error.message);
      if (data.submitted) return setDone(true);
      latest.current = data.responses;
      setAnswers(data.responses);
      deadline.current = Date.now() + data.seconds * 1000;
      setLeft(Number(data.seconds));
      setPaper(data.questions);
    });
  }, [id]);

  useEffect(() => {
    if (!paper || done) return;
    const tick = setInterval(() => setLeft(Math.max(0, Math.round((deadline.current - Date.now()) / 1000))), 1000);
    const autosave = setInterval(save, 20000);
    return () => { clearInterval(tick); clearInterval(autosave); };
  }, [paper, done]);
  useEffect(() => { if (left === 0 && !done) submit(); }, [left]);

  if (done) return <Result id={id} />;
  if (!paper) return <p role="status">{error || 'Loading…'}</p>;
  const q = paper[i];
  const value = answers[q.id] ?? '';
  const marked = answers._marked ?? [];
  const update = (key, v, now = true) => {
    latest.current = { ...latest.current, [key]: v };
    setAnswers(latest.current);
    if (now) save();
  };
  const choose = (k) => update(q.id, q.kind === 'multi'
    ? (value.includes(k) ? value.replace(k, '') : [...value, k].sort().join(''))
    : k);

  return <>
    <p className="timer" role="timer">Time left {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <fieldset disabled={left === 0}>
      <legend>Question {i + 1} of {paper.length} ({q.marks} marks, {q.negative} negative)</legend>
      <p className="pre">{q.question}</p>
      {q.kind === 'text'
        ? <textarea rows="6" value={value} onChange={(e) => update(q.id, e.target.value, false)} onBlur={save} aria-label="Your answer" />
        : q.options.map((text, n) => text && <label className="option" key={n}>
            <input type={q.kind === 'multi' ? 'checkbox' : 'radio'} name={q.id} checked={value.includes('ABCD'[n])} onChange={() => choose('ABCD'[n])} /> {text}</label>)}
    </fieldset>
    <div className="row">
      <button disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
      <button onClick={() => update(q.id, '')}>Clear</button>
      <button onClick={() => update('_marked', marked.includes(q.id) ? marked.filter((m) => m !== q.id) : [...marked, q.id])}>{marked.includes(q.id) ? 'Unmark' : 'Mark for review'}</button>
      <button disabled={i === paper.length - 1} onClick={() => setI(i + 1)}>Next</button>
    </div>
    <nav className="palette" aria-label="Question palette">{paper.map((p, n) => {
      const status = marked.includes(p.id) ? 'review' : answers[p.id] ? 'answered' : '';
      return <button key={p.id} className={status} aria-label={`Question ${n + 1} ${status || 'not answered'}`} aria-current={n === i} onClick={() => setI(n)}>{n + 1}</button>;
    })}</nav>
    <p>Green: answered. Red: marked for review.</p>
    <Button onClick={() => window.confirm('Submit the test? You cannot change answers after this.') && submit()}>Submit test</Button>
  </>;
}

export default function Attempt() {
  const { id } = useParams();
  return <Paper key={id} id={id} />;
}
