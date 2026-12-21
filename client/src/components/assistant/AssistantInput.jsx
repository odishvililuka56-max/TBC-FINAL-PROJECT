import { Send } from 'lucide-react';

export default function AssistantInput({ value, onChange, onSubmit, disabled }) {
  return (
    <form className="assistant-input" onSubmit={onSubmit}>
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="მკითხე პროდუქტზე, ფასზე ან კომპონენტზე..."
        maxLength={1000}
        aria-label="შეიყვანე შეკითხვა"
      />
      <button type="submit" disabled={disabled || !value.trim()} aria-label="გაგზავნა"><Send size={18}/></button>
    </form>
  );
}
