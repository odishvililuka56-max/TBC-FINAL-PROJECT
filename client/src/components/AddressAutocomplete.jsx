import { useEffect, useState } from 'react';
import api from '../api';
import { getError } from '../utils';
import './address-autocomplete.css';

export default function AddressAutocomplete({ id, name = 'address', value, onChange, onSelect, required = true }) {
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState('idle');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const searchText = query.trim();
    if (searchText.length < 2) {
      setSuggestions([]);
      setStatus(searchText.length ? 'idle' : 'selected');
      setActiveIndex(-1);
      return undefined;
    }
    if (searchText.length > 100) {
      setSuggestions([]);
      setStatus('ძიებისთვის მაქსიმუმ 100 სიმბოლო გამოიყენე; მისამართის ველის სიგრძე მეტი შეიძლება იყოს.');
      return undefined;
    }

    setSuggestions([]);
    setStatus('loading');
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setActiveIndex(-1);
      try {
        const { data } = await api.get('/addresses/search', {
          params: { q: searchText },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setSuggestions(data.items);
        setStatus(data.items.length ? 'results' : 'empty');
      } catch (error) {
        if (controller.signal.aborted) return;
        setSuggestions([]);
        setStatus(getError(error));
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectSuggestion = suggestion => {
    setSuggestions([]);
    setStatus('selected');
    setActiveIndex(-1);
    setQuery('');
    onSelect(suggestion);
  };

  const handleChange = event => {
    setQuery(event.target.value);
    setActiveIndex(-1);
    onChange(event);
  };

  const handleKeyDown = event => {
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault();
      setActiveIndex(index => Math.min(index + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault();
      setActiveIndex(index => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    } else if (event.key === 'Escape') {
      setSuggestions([]);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="address-autocomplete">
      <input
        id={id}
        name={name}
        required={required}
        minLength={required ? 5 : undefined}
        maxLength="200"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-controls={`${id}-suggestions`}
        placeholder="უბანი, ქუჩა ან ქუჩის ნომერი"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />
      {status === 'loading' && <span className="address-search-status">თბილისის მისამართები იძებნება...</span>}
      {suggestions.length > 0 && (
        <div className="address-suggestions" id={`${id}-suggestions`} role="listbox" aria-label="თბილისის მისამართები">
          {suggestions.map((suggestion, index) => (
            <button
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={index === activeIndex ? 'active' : ''}
              key={suggestion.id}
              onMouseDown={event => event.preventDefault()}
              onClick={() => selectSuggestion(suggestion)}
            >
              <strong>{suggestion.label}</strong>
              <small>{suggestion.details}</small>
            </button>
          ))}
        </div>
      )}
      {status === 'empty' && <span className="address-search-status">თბილისში მისამართი ვერ მოიძებნა. სცადე ქართული ან ლათინური სახელით.</span>}
      {status !== 'idle' && status !== 'loading' && status !== 'results' && status !== 'selected' && status !== 'empty'
        && <span className="address-search-status error">{status}</span>}
      <span className="address-search-hint">
        ძიების ტექსტი მიეწოდება Photon-ს (OpenStreetMap-ის მონაცემები); ზოგი ქუჩის ნომერი შეიძლება არ იყოს მონიშნული.
        {' '}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">წყარო: OpenStreetMap</a>.
        {' '}ბინა ან სართული საჭიროებისამებრ ხელით დაამატე.
      </span>
    </div>
  );
}
