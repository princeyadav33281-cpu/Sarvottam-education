import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, Field } from '../components/ui.jsx';

const extra = {
  student: [['class_name', 'Class'], ['school_name', 'School']],
  teacher: [['subject', 'Subject'], ['qualification', 'Qualification']],
  parent: [['occupation', 'Occupation'], ['address', 'Address']],
};

export default function Profile() {
  const { profile, reload } = useAuth();
  const fields = extra[profile.role];
  const [details, setDetails] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!fields) return setDetails({});
    supabase.from(`${profile.role}_profiles`).select('*').eq('id', profile.id).maybeSingle()
      .then(({ data, error }) => (error ? setMessage(error.message) : setDetails(data ?? {})));
  }, [profile.id, profile.role]);

  async function submit(e) {
    e.preventDefault();
    const { full_name, phone, ...rest } = Object.fromEntries(new FormData(e.currentTarget));
    let { error } = await supabase.from('profiles').update({ full_name, phone }).eq('id', profile.id);
    if (!error && fields) ({ error } = await supabase.from(`${profile.role}_profiles`).upsert({ id: profile.id, ...rest }));
    setMessage(error ? error.message : 'Profile saved');
    reload();
  }

  if (!details) return <p role="status">{message || 'Loading…'}</p>;
  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>My profile</h1>
      <Field label="Full name" name="full_name" defaultValue={profile.full_name ?? ''} />
      <Field label="Phone" name="phone" type="tel" required={false} defaultValue={profile.phone ?? ''} />
      {fields?.map(([name, label]) => <Field key={name} name={name} label={label} required={false} defaultValue={details[name] ?? ''} />)}
      {message && <p role="status">{message}</p>}
      <Button>Save profile</Button>
    </form>
  );
}
