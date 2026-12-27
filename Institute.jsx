import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
const Pick = ({ label, name, list, ...props }) => <label className="field">{label}<select name={name} required {...props}><option value="">Choose</option>{list.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;

export default function Institute() {
  const { profile } = useAuth();
  const role = profile.role;
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isStaff = isAdmin || role === 'teacher';
  const [d, setD] = useState(null);
  const [message, setMessage] = useState('');
  const [batch, setBatch] = useState('');
  const [docs, setDocs] = useState([]);

  const load = useCallback(async () => {
    const q = (t, s = '*') => supabase.from(t).select(s).limit(500);
    const res = await Promise.all([
      q('batches', '*,classes(name,boards(name))'), q('batch_students', '*,profiles(full_name)'), q('attendance').order('day', { ascending: false }),
      q('fee_dues', '*,profiles(full_name),payments(*)').order('due_date', { ascending: false }),
      q('homework'), q('homework_submissions', '*,profiles(full_name)'), q('doubts', '*,profiles(full_name)').order('created_at', { ascending: false }),
      q('documents').order('issued_on', { ascending: false }),
    ]);
    const failed = res.find((r) => r.error);
    if (failed) setMessage(failed.error.message);
    const [batches, members, attendance, fees, homework, work, doubts, documents] = res.map((r) => r.data ?? []);
    setD({ batches, members, attendance, fees, homework, work, doubts, documents });
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(request, form) {
    const { error } = await request;
    setMessage(error ? error.message : 'Saved');
    if (!error) { form?.reset(); load(); }
  }
  async function preparePrint(e) {
    const { kind, title } = values(e);
    const list = d.documents.filter((x) => x.kind === kind && !x.revoked && x.title.includes(title));
    setDocs(await Promise.all(list.map(async (x) => ({ ...x, qr: await QRCode.toDataURL(`${window.location.origin}${window.location.pathname}#/verify/${x.id}`) }))));
    setMessage(`${list.length} documents ready`);
  }
  if (!d) return <p role="status">Loading…</p>;
  const batches = d.batches.map((b) => [b.id, `${b.classes?.boards?.name} ${b.classes?.name}, ${b.name}`]);
  const name = (x) => x.profiles?.full_name;

  return <>
    <div className="noprint">
      <h1>Institute</h1>
      {message && <p role="status">{message}</p>}

      <h2>Attendance</h2>
      {isStaff && <>
        <Pick label="Batch" list={batches} value={batch} onChange={(e) => setBatch(e.target.value)} />
        {batch && <form key={batch} onSubmit={(e) => {
          const { day, ...marks } = values(e);
          run(supabase.from('attendance').upsert(Object.entries(marks).map(([student_id, status]) => ({ batch_id: batch, student_id, day, status })), { onConflict: 'batch_id,student_id,day' }));
        }}>
          <Field label="Date" name="day" type="date" defaultValue={new Date().toLocaleDateString('en-CA')} />
          {d.members.filter((m) => m.batch_id === batch).map((m) => <label className="field" key={m.id}>{name(m)}
            <select name={m.student_id}><option>present</option><option>absent</option><option>late</option></select></label>)}
          <Button>Save attendance</Button>
        </form>}
      </>}
      <ul>{d.attendance.slice(0, 30).map((a) => <li key={a.id}>{a.day}: {name(d.members.find((m) => m.student_id === a.student_id) ?? {}) ?? 'Student'}, {a.status}</li>)}</ul>

      {role !== 'teacher' && <><h2>Fees</h2>
        {d.fees.map((f) => {
          const paid = f.payments.filter((p) => p.status === 'verified').reduce((s, p) => s + Number(p.amount), 0);
          return <div className="card" key={f.id}><strong>{name(f)}: {f.title}</strong><br />₹{f.amount}, paid ₹{paid}, due {f.due_date}
            {f.payments.map((p) => <p key={p.id}>₹{p.amount} by {p.method} {p.reference}: {p.status}
              {isAdmin && p.status === 'pending' && <> <button onClick={() => window.confirm('Money received and checked?') && run(supabase.rpc('verify_payment', { p_id: p.id, p_ok: true }))}>Verify</button> <button onClick={() => run(supabase.rpc('verify_payment', { p_id: p.id, p_ok: false }))}>Reject</button></>}</p>)}
            {isAdmin && paid < f.amount && <form onSubmit={(e) => { const v = values(e); run(supabase.from('payments').insert({ ...v, fee_id: f.id }), e.target); }}>
              <Field label="Amount" name="amount" type="number" min="1" step="0.01" />
              <Pick label="Method" name="method" list={['cash', 'upi', 'bank', 'cheque'].map((m) => [m, m])} />
              <Field label="Reference" name="reference" required={false} />
              <Button>Record payment</Button></form>}
          </div>;
        })}</>}

      <h2>Assignments and homework</h2>
      {role === 'student' && d.homework.map((h) => {
        const mine = d.work.find((w) => w.homework_id === h.id);
        return <form className="card" key={h.id} onSubmit={(e) => { const v = values(e); run(mine ? supabase.from('homework_submissions').update(v).eq('id', mine.id) : supabase.from('homework_submissions').insert({ ...v, homework_id: h.id })); }}>
          <strong>{h.title}</strong><p className="pre">{h.details}</p>
          <textarea name="answer" rows="4" required aria-label="Your answer" defaultValue={mine?.answer} disabled={mine?.marks != null} />
          {mine?.marks != null ? <p>Marks: {mine.marks}. {mine.feedback}</p> : <Button>{mine ? 'Update answer' : 'Submit answer'}</Button>}
        </form>;
      })}
      {role !== 'student' && d.work.map((w) => <form className="card" key={w.id} onSubmit={(e) => { const v = values(e); run(supabase.rpc('grade_submission', { p_id: w.id, p_marks: v.marks, p_feedback: v.feedback })); }}>
        <strong>{name(w)}: {d.homework.find((h) => h.id === w.homework_id)?.title}</strong><p className="pre">{w.answer}</p>
        {isStaff ? <><Field label="Marks" name="marks" type="number" min="0" step="any" defaultValue={w.marks ?? ''} /><Field label="Feedback" name="feedback" required={false} defaultValue={w.feedback ?? ''} /><Button>Save marks</Button></>
          : <p>{w.marks ?? 'Not checked'} {w.feedback}</p>}
      </form>)}

      <h2>Doubts</h2>
      {role === 'student' && <form onSubmit={(e) => { const v = values(e); run(supabase.from('doubts').insert(v), e.target); }}>
        <Pick label="Batch" name="batch_id" list={batches} /><Field label="Your question" name="question" /><Button>Ask</Button></form>}
      {d.doubts.map((x) => <div className="card" key={x.id}><strong>{name(x)}: {x.question}</strong><p className="pre">{x.answer || 'Not answered yet'}</p>
        {isStaff && !x.answer && <form onSubmit={(e) => { const v = values(e); run(supabase.rpc('answer_doubt', { p_id: x.id, p_answer: v.answer })); }}><Field label="Answer" name="answer" /><Button>Send answer</Button></form>}</div>)}

      {role !== 'teacher' && <><h2>Receipts, ID cards, admit cards, certificates</h2>
        {isAdmin && <form className="card" onSubmit={(e) => { const v = values(e); run(supabase.rpc('issue_documents', v)); }}>
          <h3>Issue to a whole batch</h3>
          <Pick label="Type" name="p_kind" list={[['id_card', 'ID card'], ['admit_card', 'Admit card'], ['certificate', 'Certificate']]} />
          <Pick label="Batch" name="p_batch" list={batches} /><Field label="Title" name="p_title" /><Field label="Details (exam date, venue, validity)" name="p_note" required={false} />
          <Button>Issue</Button></form>}
        <form onSubmit={preparePrint}>
          <Pick label="Print type" name="kind" list={[['receipt', 'Receipts'], ['id_card', 'ID cards'], ['admit_card', 'Admit cards'], ['certificate', 'Certificates']]} />
          <Field label="Title contains" name="title" required={false} /><Button>Prepare</Button></form>
        {docs.length > 0 && <Button onClick={() => window.print()}>Print or save as PDF ({docs.length})</Button>}
      </>}
    </div>
    {docs.map((x) => <article className={`doc ${x.kind}`} key={x.id}>
      <header><img src="./icons/icon-192.png" alt="" /><strong>Sarvottam Coaching Centre</strong></header>
      <h3>{x.title}</h3>
      {Object.entries(x.data).map(([k, v]) => v != null && <div key={k}>{k === 'name' ? <strong>{v}</strong> : `${k}: ${v}`}</div>)}
      <div>Issued on {x.issued_on}</div>
      <img className="qr" src={x.qr} alt="QR code to verify this document" />
      {isAdmin && <button className="noprint" onClick={() => window.confirm('Revoke this document?') && run(supabase.from('documents').update({ revoked: true }).eq('id', x.id))}>Revoke</button>}
    </article>)}
  </>;
}
