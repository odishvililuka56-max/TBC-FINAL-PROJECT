import { useState } from 'react';
import { Cpu, Sparkles } from 'lucide-react';

const initialForm = { budget: '', useCase: 'gaming', preferredCpu: '', preferredGpu: '', ramGb: '16', storageGb: '500' };

export default function AssistantBuildForm({ onSubmit, loading }) {
  const [form, setForm] = useState(initialForm);
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const submit = event => {
    event.preventDefault();
    onSubmit({
      ...form,
      budget: Number(form.budget),
      ramGb: Number(form.ramGb),
      storageGb: Number(form.storageGb),
    });
  };

  return (
    <form className="assistant-tool-panel assistant-build-form" onSubmit={submit}>
      <header><span className="assistant-tool-icon"><Cpu size={18}/></span><div><h2>PC კონფიგურატორი</h2><p>თავსებადობა ხელმისაწვდომი მონაცემებით მოწმდება; ჯამი ბიუჯეტს არ გადააჭარბებს.</p></div></header>
      <label>ბიუჯეტი (₾)<input name="budget" type="number" min="1" max="500000" step="1" required value={form.budget} onChange={change} placeholder="მაგ. 3000"/></label>
      <label>გამოყენება<select name="useCase" value={form.useCase} onChange={change}><option value="gaming">Gaming</option><option value="video-editing">ვიდეომონტაჟი</option><option value="streaming">Streaming</option><option value="programming">პროგრამირება</option><option value="workstation">Workstation</option><option value="office">ოფისი / ყოველდღიური</option></select></label>
      <label>CPU ბრენდი ან მოდელი<input name="preferredCpu" value={form.preferredCpu} onChange={change} maxLength="100" placeholder="არასავალდებულო"/></label>
      <label>GPU ბრენდი ან მოდელი<input name="preferredGpu" value={form.preferredGpu} onChange={change} maxLength="100" placeholder="არასავალდებულო"/></label>
      <label>RAM მინიმუმ (GB)<input name="ramGb" type="number" min="4" max="512" step="1" value={form.ramGb} onChange={change}/></label>
      <label>საცავი მინიმუმ (GB)<input name="storageGb" type="number" min="32" max="100000" step="1" value={form.storageGb} onChange={change}/></label>
      <button className="btn btn-primary" type="submit" disabled={loading}><Sparkles size={16}/>{loading ? 'ვარჩევ კონფიგურაციას...' : 'ააწყვე კონფიგურაცია'}</button>
    </form>
  );
}
