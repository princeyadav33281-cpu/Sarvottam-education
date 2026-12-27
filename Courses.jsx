import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui.jsx';

const sorted = (l) => [...l].sort((a, b) => a.position - b.position);

function youtubeApi() {
  window.ytReady ??= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });
  return window.ytReady;
}

// Downloads a calendar entry with a 30 minute reminder
function calendarLink(c) {
  const stamp = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const end = new Date(c.starts_at).getTime() + c.minutes * 60000;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sarvottam//LMS//EN', 'BEGIN:VEVENT', `UID:${c.id}@sarvottam`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(c.starts_at)}`, `DTEND:${stamp(end)}`, `SUMMARY:${c.title.replace(/[\r\n,;\\]/g, ' ')}`, `URL:${c.meeting_url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Live class', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

function LiveClasses({ list }) {
  const upcoming = list.filter((c) => new Date(c.starts_at).getTime() + c.minutes * 60000 > Date.now()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  return <>
    <h2>Live classes</h2>
    {!upcoming.length && <p>None scheduled.</p>}
    {upcoming.map((c) => <div className="card" key={c.id}><strong>{c.title}</strong><br />{new Date(c.starts_at).toLocaleString()}<br />
      <a href={c.meeting_url} target="_blank" rel="noreferrer">Join class</a>{' | '}<a href={calendarLink(c)} download="class.ics">Add reminder to calendar</a></div>)}
  </>;
}

function Player({ lesson, saved, save }) {
  const frame = useRef(null);
  const [start] = useState(saved?.completed ? 0 : saved?.seconds ?? 0);
  const template = lesson.video_providers.embed_template;
  const youtube = template.includes('youtube');
  const src = template.replace('{id}', lesson.video_id) + (youtube && start ? `&start=${start}` : '');

  useEffect(() => {
    save({});
    if (!youtube) return;
    let player, timer, stopped = false;
    youtubeApi().then(() => {
      if (stopped) return;
      player = new window.YT.Player(frame.current);
      timer = setInterval(() => {
        if (player.getPlayerState?.() !== 1) return;
        const t = player.getCurrentTime();
        save({ seconds: Math.floor(t), ...(t > player.getDuration() * 0.9 && { completed: true }) });
      }, 15000);
    });
    return () => { stopped = true; clearInterval(timer); };
  }, []);

  return <iframe ref={frame} className="video" src={src} title={lesson.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}

function Course({ id }) {
  const { profile } = useAuth();
  const isStudent = profile.role === 'student';
  const [params, setParams] = useSearchParams();
  const [course, setCourse] = useState(null);
  const [progress, setProgress] = useState({});
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([
      supabase.from('courses').select('*,enrollments(student_id),live_classes(*),course_chapters(*,course_lessons(*,video_providers(embed_template)))').eq('id', id).single(),
      supabase.from('lesson_progress').select('*').eq('student_id', profile.id),
    ]);
    if (c.error || p.error) return setError((c.error || p.error).message);
    setProgress(Object.fromEntries(p.data.map((r) => [r.lesson_id, r])));
    setCourse(c.data);
  }, [id, profile.id]);
  useEffect(() => { load(); }, [load]);

  if (!course) return <p role="status">{error || 'Loading…'}</p>;
  const lessons = sorted(course.course_chapters).flatMap((c) => sorted(c.course_lessons));
  const index = lessons.findIndex((l) => l.id === params.get('lesson'));
  const lesson = lessons[index];
  const enrolled = course.enrollments.some((e) => e.student_id === profile.id);
  const done = lessons.filter((l) => progress[l.id]?.completed).length;
  const open = (l) => setParams({ lesson: l.id });

  async function save(lessonId, patch) {
    if (!isStudent) return;
    const row = { student_id: profile.id, lesson_id: lessonId, watched_at: new Date().toISOString(), ...patch };
    const { error } = await supabase.from('lesson_progress').upsert(row);
    if (error) return setError(error.message);
    setProgress((old) => ({ ...old, [lessonId]: { ...old[lessonId], ...row } }));
  }
  async function enroll() {
    const { error } = await supabase.from('enrollments').insert({ course_id: id, student_id: profile.id });
    if (error) setError(error.message); else load();
  }

  return <>
    <Link to="/courses">All courses</Link>
    <h1>{course.title}</h1>
    <p className="pre">{course.description}</p>
    {error && <p className="error" role="alert">{error}</p>}
    {isStudent && !enrolled && (Number(course.price) === 0
      ? <Button onClick={enroll}>Enroll for free</Button>
      : <p>Price: ₹{course.price}. Pay at the coaching centre; an admin will then enroll you.</p>)}
    {isStudent && enrolled && lessons.length > 0 && <p role="status">{done === lessons.length ? 'Course completed' : `${done} of ${lessons.length} lessons completed`}</p>}
    {lesson && <div className="card">
      <h2>{lesson.title}</h2>
      <Player key={lesson.id} lesson={lesson} saved={progress[lesson.id]} save={(patch) => save(lesson.id, patch)} />
      <p className="pre">{lesson.notes}</p>
      <div className="row">
        <button disabled={index === 0} onClick={() => open(lessons[index - 1])}>Previous</button>
        {isStudent && <>
          <button onClick={() => save(lesson.id, { bookmarked: !progress[lesson.id]?.bookmarked })}>{progress[lesson.id]?.bookmarked ? 'Remove bookmark' : 'Bookmark'}</button>
          <button onClick={() => save(lesson.id, { completed: true })}>{progress[lesson.id]?.completed ? 'Completed' : 'Mark completed'}</button>
        </>}
        <button disabled={index === lessons.length - 1} onClick={() => open(lessons[index + 1])}>Next</button>
      </div>
    </div>}
    <LiveClasses list={course.live_classes} />
    <h2>Lessons</h2>
    {sorted(course.course_chapters).map((c) => <details className="card" key={c.id} open><summary>{c.title}</summary>
      {sorted(c.course_lessons).map((l) => <p key={l.id}><button onClick={() => open(l)}>{l.title}</button> {progress[l.id]?.completed && 'Completed'}</p>)}
      {!c.course_lessons.length && <p>{enrolled || !isStudent ? 'No lessons available.' : 'Enroll to see lessons.'}</p>}
    </details>)}
  </>;
}

function CourseList() {
  const { profile } = useAuth();
  const [data, setData] = useState({ courses: [], live: [], history: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([
      supabase.from('courses').select('id,title,price').order('title'),
      supabase.from('live_classes').select('*').gte('starts_at', new Date(Date.now() - 86400000).toISOString()),
      supabase.from('lesson_progress').select('lesson_id,bookmarked,course_lessons(title,course_chapters(course_id))').eq('student_id', profile.id).order('watched_at', { ascending: false }).limit(200),
    ]).then((res) => {
      const failed = res.find((r) => r.error);
      if (failed) setError(failed.error.message);
      const [courses, live, history] = res.map((r) => r.data ?? []);
      setData({ courses, live, history });
    });
  }, [profile.id]);

  const links = (title, list) => list.length > 0 && <><h2>{title}</h2><ul>{list.map((h) => <li key={h.lesson_id}>
    <Link to={`/courses/${h.course_lessons?.course_chapters?.course_id}?lesson=${h.lesson_id}`}>{h.course_lessons?.title}</Link></li>)}</ul></>;
  return <>
    <h1>Courses</h1>
    {error && <p className="error" role="alert">{error}</p>}
    {data.courses.map((c) => <p className="card" key={c.id}><Link to={`/courses/${c.id}`}>{c.title}</Link><br />{Number(c.price) ? `₹${c.price}` : 'Free'}</p>)}
    <LiveClasses list={data.live} />
    {links('Bookmarks', data.history.filter((h) => h.bookmarked && h.course_lessons))}
    {links('Watch history', data.history.filter((h) => h.course_lessons).slice(0, 20))}
  </>;
}

export default function Courses() {
  const { id } = useParams();
  return id ? <Course key={id} id={id} /> : <CourseList />;
}
