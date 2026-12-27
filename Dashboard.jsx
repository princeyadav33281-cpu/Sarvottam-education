import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Card } from '../components/ui.jsx';

const titles = { student: 'Student', teacher: 'Teacher', parent: 'Parent', admin: 'Admin', super_admin: 'Super Admin' };

function Children() {
  const { profile } = useAuth();
  const [list, setList] = useState(null);
  useEffect(() => {
    supabase.from('parent_students').select('student_id, profiles!parent_students_student_id_fkey(full_name)').eq('parent_id', profile.id)
      .then(({ data }) => setList(data ?? []));
  }, [profile.id]);
  if (!list) return <p>Loading…</p>;
  return list.length
    ? <ul>{list.map((c) => <li key={c.student_id}>{c.profiles?.full_name}</li>)}</ul>
    : <p>No children linked yet. Ask an admin to link your child's account.</p>;
}

function Announcements() {
  const [list, setList] = useState([]);
  useEffect(() => {
    supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(5).then(({ data }) => setList(data ?? []));
  }, []);
  return list.map((a) => <p key={a.id}><strong>{a.title}</strong><br />{a.body}</p>);
}

function Notifications() {
  const [list, setList] = useState([]);
  useEffect(() => {
    supabase.from('notifications').select('*').is('read_at', null).order('created_at', { ascending: false }).limit(20).then(({ data }) => setList(data ?? []));
  }, []);
  async function read(id) {
    const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
    if (!error) setList((l) => l.filter((n) => n.id !== id));
  }
  return list.map((n) => <div className="card row" key={n.id}><span><strong>{n.title}</strong><br />{n.body}</span><button onClick={() => read(n.id)}>Mark read</button></div>);
}

export default function Dashboard() {
  const { profile } = useAuth();
  return (
    <Card title={`${titles[profile.role]} dashboard`}>
      <p>Welcome, {profile.full_name || profile.email}</p>
      <Notifications />
      <Announcements />
      {profile.role === 'parent' && <Children />}
      <p><Link to="/institute">Attendance, fees, homework, doubts and documents</Link></p>
      <p><Link to="/school">School: timetable, homework and lessons</Link></p>
      {['teacher', 'admin', 'super_admin'].includes(profile.role) && <p><Link to="/manage">Manage content</Link></p>}
      <p><Link to="/exams">Competitive exam preparation</Link></p>
      <p><Link to="/courses">Courses and live classes</Link></p>
      <p><Link to="/tests">Tests and results</Link></p>
      <p><Link to="/library">Digital library</Link></p>
      <p><Link to="/profile">Edit my profile</Link></p>
      {['admin', 'super_admin'].includes(profile.role) && <p><Link to="/panel">Admin panel</Link></p>}
      <Button onClick={() => supabase.auth.signOut()}>Sign out</Button>
    </Card>
  );
}
