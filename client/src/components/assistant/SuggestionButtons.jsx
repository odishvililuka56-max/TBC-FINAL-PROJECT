import { ArrowRight, WandSparkles } from 'lucide-react';

export default function SuggestionButtons({ suggestions, onSelect, disabled }) {
  return (
    <div className="assistant-suggestions">
      {suggestions.map((suggestion, index) => (
        <button key={`${suggestion.label}-${index}`} type="button" disabled={disabled} onClick={() => onSelect(suggestion)}>
          <WandSparkles size={14}/><span>{suggestion.label}</span><ArrowRight size={13}/>
        </button>
      ))}
    </div>
  );
}
