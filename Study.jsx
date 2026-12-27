import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const byPosition = (list) => [...list].sort((a, b) => a.position - b.position);

export default function Study() {
  const { profile } = useAuth();
  const isStudent = profile.role === 'student';
  const [base, setBase] = useState({ classes: [], students: [], timetable: [], homework: [] });
  const [classId, setClassId] = useState('');
  const [student, setStudent] = useState(isStudent ? profile.id : '');
  const [subjects, setSubjects] = useState([]);
  const [done, setDone] = useState(new Set());
  const [error, setError] = useState('');
  const check = (r) => { if (r.error) setError(r.error.message); return r.data ?? []; };

  useEffect(() => {
    Promise.all([
      supabase.from('classes').select('id,name,grade,boards(name)').order('grade'),
      supabase.from('profiles').select('id,full_name').eq('role', 'student'),
      supabase.from('timetable').select('*,subjects(name),batches(name)').order('day').order('starts'),
      supabase.from('homework').select('*,subjects(name),batches(name)').order('due_date', { ascending: false }).limit(30),
      supabase.from('batch_students').select('batches(class_id)').eq('student_id', profile.id),
    ]).then((res) => {
      const [classes, students, timetable, homework, mine] = res.map(check);
      setBase({ classes, students, timetable, homework });
      if (mine[0]) setClassId(mine[0].batches.class_id);
    });
  }, [profile.id]);

  useEffect(() => {
    setSubjects([]);
    if (classId) supabase.from('subjects').select('id,name,chapters(id,title,position,topics(id,title,position,lessons(id,title,content,video_url)))')
      .eq('class_id', classId).order('name').then((r) => setSubjects(check(r)));
  }, [classId]);

  useEffect(() => {
    setDone(new Set());
    if (student) supabase.from('progress').select('topic_id').eq('student_id', student)
      .then((r) => setDone(new Set(check(r).map((p) => p.topic_id))));
  }, [student]);

  async function toggle(topic_id, on) {
    const table = supabase.from('progress');
    const { error } = on ? await table.insert({ student_id: profile.id, topic_id }) : await table.delete().match({ student_id: profile.id, topic_id });
    if (error) return setError(error.message);
    setDone((old) => { const next = new Set(old); on ? next.add(topic_id) : next.delete(topic_id); return next; });
  }

  return (
    <>
      <h1>School</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <h2>Timetable</h2>
      {base.timetable.length === 0 && <p>No periods scheduled.</p>}
      <ul>{base.timetable.map((t) => <li key={t.id}>{days[t.day - 1]} {t.starts.slice(0, 5)} to {t.ends.slice(0, 5)}: {t.subjects?.name}, {t.batches?.name}</li>)}</ul>
      <h2>Homework</h2>
      {base.homework.length === 0 && <p>No homework yet.</p>}
      {base.homework.map((h) => <div className="card" key={h.id}><strong>{h.title}</strong><br />{h.subjects?.name}, {h.batches?.name}, due {h.due_date}<p className="pre">{h.details}</p></div>)}
      <h2>Lessons and progress</h2>
      <label className="field">Class
        <select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Choose class</option>
          {base.classes.map((c) => <option key={c.id} value={c.id}>{c.boards?.name} {c.name}</option>)}
        </select>
      </label>
      {!isStudent && <label className="field">Show progress for
        <select value={student} onChange={(e) => setStudent(e.target.value)}><option value="">Choose student</option>
          {base.students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      </label>}
      {classId && subjects.length === 0 && <p>No subjects added for this class yet.</p>}
      {subjects.map((s) => {
        const ids = s.chapters.flatMap((c) => c.topics.map((t) => t.id));
        return (
          <details className="card" key={s.id}>
            <summary>{s.name}{student && ` (${ids.filter((i) => done.has(i)).length} of ${ids.length} topics done)`}</summary>
            {byPosition(s.chapters).map((c) => (
              <div key={c.id}><h3>{c.title}</h3>
                {byPosition(c.topics).map((t) => (
                  <div key={t.id}>
                    <label><input type="checkbox" checked={done.has(t.id)} disabled={!isStudent} onChange={(e) => toggle(t.id, e.target.checked)} /> {t.title}</label>
                    {t.lessons.map((l) => <details key={l.id}><summary>{l.title}</summary><p className="pre">{l.content}</p>
                      {l.video_url?.startsWith('https://') && <a href={l.video_url} target="_blank" rel="noreferrer">Watch video</a>}</details>)}
                  </div>
                ))}
              </div>
            ))}
          </details>
        );
      })}
    </>
  );
}
