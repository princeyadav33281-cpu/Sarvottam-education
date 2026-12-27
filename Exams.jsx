import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { Button } from '../components/ui.jsx';

const kinds = { course: 'Courses', pyq: 'Previous year questions', plan: 'Preparation plans', note: 'Notes' };
const safeLink = (url, label) => url?.startsWith('https://') && <a href={url} target="_blank" rel="noreferrer">{label}</a>;

function Quiz({ quiz }) {
  const [questions, setQuestions] = useState(null);
  const [picked, setPicked] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function open(e) {
    if (!e.currentTarget.open || questions) return;
    const { data, error } = await supabase.rpc('get_questions', { q: quiz.id });
    if (error) setError(error.message); else setQuestions(data);
  }
  async function submit(e) {
    e.preventDefault();
    const { data, error } = await supabase.rpc('submit_quiz', { q: quiz.id, answers: picked });
    if (error) return setError(error.message);
    setResult(Object.fromEntries(data.map((r) => [r.id, r])));
  }
  const score = result && Object.values(result).filter((r) => r.correct).length;

  return (
    <details className="card" onToggle={open}>
      <summary>{quiz.title}</summary>
      {error && <p className="error" role="alert">{error}</p>}
      {questions?.length === 0 && <p>No questions added yet.</p>}
      {questions?.length > 0 && <form onSubmit={submit}>
        {questions.map((q, i) => (
          <fieldset key={q.id} disabled={Boolean(result)}>
            <legend>{i + 1}. {q.question}</legend>
            {['A', 'B', 'C', 'D'].map((k) => (
              <label className="option" key={k}><input type="radio" name={q.id} checked={picked[q.id] === k} onChange={() => setPicked({ ...picked, [q.id]: k })} /> {k}. {q[`option_${k.toLowerCase()}`]}</label>
            ))}
            {result?.[q.id] && <p>{result[q.id].correct ? 'Correct.' : `Answer: ${result[q.id].answer}.`} {result[q.id].explanation}</p>}
          </fieldset>
        ))}
        {result ? <><p role="status">Score: {score} of {questions.length}</p>
          <button type="button" onClick={() => { setResult(null); setPicked({}); }}>Try again</button></>
          : <Button>Submit answers</Button>}
      </form>}
    </details>
  );
}

function Exam({ id }) {
  const [exam, setExam] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    supabase.from('exams').select('*,exam_patterns(*),exam_subjects(*,exam_topics(*)),exam_resources(*),mock_categories(*),quizzes(*)').eq('id', id).single()
      .then(({ data, error }) => (error ? setError(error.message) : setExam(data)));
  }, [id]);
  if (!exam) return <p role="status">{error || 'Loading…'}</p>;

  const groups = [{ id: null, name: 'Quizzes' }, ...exam.mock_categories.map((c) => ({ ...c, name: `Mock tests: ${c.name}` }))];
  return (
    <>
      <Link to="/exams">All exams</Link>
      <h1>{exam.name}</h1>
      <p>{exam.conducting_body}</p>
      {safeLink(exam.official_url, 'Official website')}
      <h2>Syllabus</h2>
      <p className="pre">{exam.syllabus || 'Not added yet.'}</p>
      {exam.exam_subjects.map((s) => (
        <details className="card" key={s.id}><summary>{s.name}</summary><p className="pre">{s.syllabus}</p>
          <ul>{s.exam_topics.map((t) => <li key={t.id}>{t.name}{t.syllabus && `: ${t.syllabus}`}</li>)}</ul>
        </details>
      ))}
      <h2>Exam pattern</h2>
      {exam.exam_patterns.length === 0 && <p>Not added yet.</p>}
      {exam.exam_patterns.map((p) => (
        <div className="card" key={p.id}><strong>{p.stage}: {p.paper}</strong><br />
          {[p.questions && `${p.questions} questions`, p.marks && `${p.marks} marks`, p.minutes && `${p.minutes} minutes`].filter(Boolean).join(', ')}
          {p.negative_marking && <><br />Negative marking: {p.negative_marking}</>}
        </div>
      ))}
      {Object.entries(kinds).map(([kind, title]) => {
        const list = exam.exam_resources.filter((r) => r.kind === kind).sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
        return list.length > 0 && <section key={kind}><h2>{title}</h2>
          {list.map((r) => <details className="card" key={r.id}><summary>{r.title}{r.year && ` (${r.year})`}</summary><p className="pre">{r.body}</p>{safeLink(r.url, 'Open material')}</details>)}
        </section>;
      })}
      {groups.map((g) => {
        const list = exam.quizzes.filter((q) => q.category_id === g.id);
        return <section key={g.id ?? 'quiz'}><h2>{g.name}</h2>{list.length ? list.map((q) => <Quiz key={q.id} quiz={q} />) : <p>None added yet.</p>}</section>;
      })}
    </>
  );
}

export default function Exams() {
  const { id } = useParams();
  const [exams, setExams] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    supabase.from('exams').select('id,name').order('name').limit(1000)
      .then(({ data, error }) => (error ? setError(error.message) : setExams(data)));
  }, []);
  if (id) return <Exam key={id} id={id} />;
  return (
    <>
      <h1>Competitive exams</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <label className="field">Search exams<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      {exams.filter((x) => x.name.toLowerCase().includes(search.toLowerCase())).map((x) => <p className="card" key={x.id}><Link to={`/exams/${x.id}`}>{x.name}</Link></p>)}
    </>
  );
}
