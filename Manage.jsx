import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui.jsx';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => [i + 1, d]);
const cls = (c) => `${c?.boards?.name} ${c?.name}`;
const sub = (s) => `${cls(s?.classes)}, ${s?.name}`;
// Option sources: [table, select, label, filter]
const refs = {
  board_id: ['boards', '*', (r) => r.name], stream_id: ['streams', '*', (r) => r.name],
  class_id: ['classes', '*,boards(name)', cls], subject_id: ['subjects', '*,classes(name,boards(name))', sub],
  chapter_id: ['chapters', '*,subjects(name,classes(name,boards(name)))', (r) => `${sub(r.subjects)}: ${r.title}`],
  topic_id: ['topics', '*,chapters(title)', (r) => `${r.chapters?.title}: ${r.title}`],
  batch_id: ['batches', '*,classes(name,boards(name))', (r) => `${cls(r.classes)}, ${r.name}`],
  student_id: ['profiles', '*', (r) => `${r.full_name} (${r.email})`, 'student'],
  teacher_id: ['profiles', '*', (r) => `${r.full_name} (${r.email})`, 'teacher'],
  exam_id: ['exams', '*', (r) => r.name],
  exam_subject_id: ['exam_subjects', '*,exams(name)', (r) => `${r.exams?.name}: ${r.name}`],
  category_id: ['mock_categories', '*,exams(name)', (r) => `${r.exams?.name}: ${r.name}`],
  quiz_id: ['quizzes', '*,exams(name)', (r) => `${r.exams?.name}: ${r.title}`],
  course_id: ['courses', '*', (r) => r.title],
  course_chapter_id: ['course_chapters', '*,courses(title)', (r) => `${r.courses?.title}: ${r.title}`],
  provider_id: ['video_providers', '*', (r) => r.name],
  test_id: ['tests', '*', (r) => r.title],
  question_id: ['questions', '*', (r) => `${r.subject}: ${r.question.slice(0, 80)}`],
  evaluator_id: ['profiles', '*', (r) => r.full_name, 'teacher'],
};
// Field = "column" or "column:type"; "?" marks optional
const tables = {
  classes: ['board_id', 'stream_id?', 'grade:number', 'name'],
  subjects: ['class_id', 'name'],
  chapters: ['subject_id', 'title', 'position:number'],
  topics: ['chapter_id', 'title', 'position:number'],
  lessons: ['topic_id', 'title', 'content:area?', 'video_url:url?'],
  batches: ['class_id', 'name'],
  batch_students: ['batch_id', 'student_id'],
  batch_teachers: ['batch_id', 'subject_id', 'teacher_id'],
  timetable: ['batch_id', 'subject_id', 'day:day', 'starts:time', 'ends:time'],
  homework: ['batch_id', 'subject_id', 'title', 'details:area?', 'due_date:date'],
  exams: ['name', 'conducting_body?', 'syllabus:area?', 'official_url:url?'],
  exam_patterns: ['exam_id', 'stage', 'paper', 'questions:number?', 'marks:number?', 'minutes:number?', 'negative_marking?'],
  exam_subjects: ['exam_id', 'name', 'syllabus:area?'],
  exam_topics: ['exam_subject_id', 'name', 'syllabus:area?'],
  exam_resources: ['exam_id', 'exam_subject_id?', 'kind:course|pyq|plan|note', 'title', 'year:number?', 'body:area?', 'url:url?'],
  mock_categories: ['exam_id', 'name'],
  quizzes: ['exam_id', 'category_id?', 'title'],
  quiz_questions: ['quiz_id', 'position:number', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'answer:A|B|C|D', 'explanation:area?'],
  courses: ['title', 'description:area?', 'price:number', 'status:draft|published'],
  course_teachers: ['course_id', 'teacher_id'],
  course_chapters: ['course_id', 'title', 'position:number'],
  course_lessons: ['course_chapter_id', 'title', 'position:number', 'provider_id', 'video_id', 'notes:area?'],
  enrollments: ['course_id', 'student_id'],
  live_classes: ['course_id', 'title', 'starts_at:datetime-local', 'minutes:number', 'meeting_url:url'],
  video_providers: ['name', 'embed_template'],
  questions: ['subject', 'topic?', 'kind:mcq|multi|boolean|text', 'question', 'option_a?', 'option_b?', 'option_c?', 'option_d?', 'answer?', 'explanation:area?'],
  tests: ['title', 'category:daily|chapter|weekly|monthly|mock', 'minutes:number', 'opens_at:datetime-local', 'closes_at:datetime-local?', 'results_at:datetime-local?', 'status:draft|published', 'evaluator_id?'],
  test_questions: ['test_id', 'question_id', 'position:number', 'marks:number', 'negative:number'],
  admissions: ['student_name', 'dob:date', 'class_sought', 'guardian_name', 'phone', 'address?', 'status:new|contacted|admitted|rejected'],
  student_records: ['student_id', 'admission_no', 'father_name?', 'dob:date?', 'address?', 'admitted_on:date'],
  fee_dues: ['student_id', 'title', 'amount:number', 'due_date:date'],
  announcements: ['title', 'body:area?', 'audience:all|student|parent|teacher', 'batch_id?'],
};
const parse = (f) => { const [name, type] = f.replace('?', '').split(':'); return { name, type, required: !f.endsWith('?') }; };
const nice = (s) => s.replace('_id', '').replace('_', ' ');

function Editor({ table }) {
  const fields = tables[table].map(parse);
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({});
  const [edit, setEdit] = useState({});
  const [limit, setLimit] = useState(50);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order('id').limit(limit);
    if (error) setMessage(error.message); else setRows(data);
  }, [table, limit]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fields.filter((f) => refs[f.name]).forEach(async ({ name }) => {
      const [from, select, label, role] = refs[name];
      let q = supabase.from(from).select(select);
      if (role) q = q.eq('role', role).eq('approved', true);
      const { data, error } = await q.limit(1000);
      if (error) return setMessage(error.message);
      setOptions((o) => ({ ...o, [name]: data.map((r) => [r.id, label(r)]).sort((a, b) => a[1].localeCompare(b[1], undefined, { numeric: true })) }));
    });
  }, [table]);

  const reset = () => { setEdit({}); setVersion((v) => v + 1); };
  async function save(e) {
    e.preventDefault();
    const values = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, v === '' ? null : v]));
    fields.filter((f) => f.type === 'datetime-local').forEach((f) => { if (values[f.name]) values[f.name] = new Date(values[f.name]).toISOString(); });
    const q = supabase.from(table);
    const { error } = await (edit.id ? q.update(values).eq('id', edit.id) : q.insert(values)).select().single();
    setMessage(error ? error.message : 'Saved');
    if (!error) { reset(); load(); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this? Everything inside it is deleted too.')) return;
    const { error } = await supabase.from(table).delete().eq('id', id).select().single();
    setMessage(error ? error.message : 'Deleted');
    load();
  }

  const choices = (f) => (f.type === 'day' ? days : f.type?.includes('|') ? f.type.split('|').map((v) => [v, v]) : options[f.name]);
  const show = (f, v) => choices(f)?.find(([id]) => id === v)?.[1] ?? (refs[f.name] && v ? '…' : v);

  return (
    <>
      <form className="card" key={`${edit.id}-${version}`} onSubmit={save}>
        {fields.map((f) => {
          const props = { name: f.name, required: f.required, defaultValue: f.type === 'datetime-local' && edit[f.name]
            ? new Date(new Date(edit[f.name]) - new Date(edit[f.name]).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
            : edit[f.name] ?? '' };
          return (
            <label className="field" key={f.name}>{nice(f.name)}
              {refs[f.name] || f.type === 'day' || f.type?.includes('|')
                ? <select {...props}><option value="">Choose</option>{choices(f)?.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
                : f.type === 'area' ? <textarea rows="4" {...props} /> : <input type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} {...props} />}
            </label>
          );
        })}
        <Button>{edit.id ? 'Save changes' : 'Add'}</Button> {edit.id && <button type="button" onClick={reset}>Cancel</button>}
      </form>
      {message && <p role="status">{message}</p>}
      {rows.map((r) => (
        <div className="card row" key={r.id}>
          <span>{fields.filter((f) => f.type !== 'area').map((f) => show(f, r[f.name])).filter(Boolean).join(', ')}</span>
          <span><button onClick={() => setEdit(r)}>Edit</button> <button onClick={() => remove(r.id)}>Delete</button></span>
        </div>
      ))}
      {rows.length === limit && <Button onClick={() => setLimit(limit + 50)}>Load more</Button>}
    </>
  );
}

export default function Manage() {
  const { profile } = useAuth();
  const names = profile.role === 'teacher' ? ['topics', 'lessons', 'homework', 'course_chapters', 'course_lessons', 'live_classes', 'announcements'] : Object.keys(tables);
  const [table, setTable] = useState(names[0]);
  return (
    <>
      <h1>Manage content</h1>
      <label className="field">Section
        <select value={table} onChange={(e) => setTable(e.target.value)}>{names.map((n) => <option key={n} value={n}>{nice(n)}</option>)}</select>
      </label>
      <Editor key={table} table={table} />
    </>
  );
}
