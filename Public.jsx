import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { Button, Field } from '../components/ui.jsx';

export function Admission() {
  const [message, setMessage] = useState('');
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!supabase) return setMessage('Admission is not set up yet.');
    const { error } = await supabase.from('admissions').insert(Object.fromEntries(new FormData(form)));
    setMessage(error ? error.message : 'Application sent. The centre will contact you.');
    if (!error) form.reset();
  }
  return <form className="card narrow" onSubmit={submit}>
    <h1>Online admission</h1>
    <Field label="Student name" name="student_name" /><Field label="Date of birth" name="dob" type="date" />
    <Field label="Class or course wanted" name="class_sought" /><Field label="Guardian name" name="guardian_name" />
    <Field label="Phone" name="phone" type="tel" /><Field label="Address" name="address" />
    <p>These details are used only to process this admission.</p>
    <Button>Apply</Button>{message && <p role="status">{message}</p>}
  </form>;
}

export function Verify() {
  const { id } = useParams();
  const [result, setResult] = useState(supabase ? undefined : null);
  useEffect(() => { supabase?.rpc('verify_document', { p_id: id }).then(({ data, error }) => setResult(error ? { error: true } : data)); }, [id]);
  if (result === undefined) return <p role="status">Checking…</p>;
  if (result?.error) return <p role="alert">Could not check this document. Try again.</p>;
  if (!result) return <h1>No such document</h1>;
  return <div className="card"><h1>{result.valid ? 'Valid document' : 'Revoked document'}</h1>
    <p>{result.title}<br />{result.name}<br />Issued on {result.issued_on}</p></div>;
}
