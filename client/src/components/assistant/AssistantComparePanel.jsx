import { useState } from 'react';
import { ArrowRight, LoaderCircle, Search, X } from 'lucide-react';
import api from '../../api';
import { getError } from '../../utils';
import AssistantError from './AssistantError';

export default function AssistantComparePanel({ onCompare, loading }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const search = async event => {
    event.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError('');
    setSearched(false);
    try {
      const { data } = await api.get('/assistant/products', { params: { q: query.trim() } });
      const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      setResults((data.items || []).filter(product => {
        const searchable = `${product.name} ${product.brand} ${product.category}`.toLocaleLowerCase();
        return terms.every(term => searchable.includes(term));
      }));
      setSearched(true);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSearching(false);
    }
  };

  const addProduct = product => {
    setSelected(current => current.some(item => item._id === product._id) || current.length >= 4 ? current : [...current, product]);
  };

  return (
    <section className="assistant-tool-panel assistant-compare-panel">
      <header><span className="assistant-tool-icon"><Search size={18}/></span><div><h2>პროდუქტების შედარება</h2><p>მოძებნე კატალოგში და აირჩიე 2–4 რეალური პროდუქტი.</p></div></header>
      <form className="assistant-compare-search" onSubmit={search}>
        <input value={query} onChange={event => setQuery(event.target.value)} maxLength="80" placeholder="პროდუქტის სახელი ან ბრენდი"/>
        <button type="submit" className="btn btn-secondary" disabled={searching || !query.trim()}>{searching ? <LoaderCircle className="spin" size={16}/> : <Search size={16}/>} ძიება</button>
      </form>
      {error && <AssistantError>{error}</AssistantError>}
      {results.length > 0 && <div className="assistant-search-results">{results.map(product => (
        <button type="button" key={product._id} onClick={() => addProduct(product)} disabled={selected.length >= 4 || selected.some(item => item._id === product._id)}>
          <span>{product.name}<small>{product.brand} · {product.category} · {product.price} ₾</small></span><b>+</b>
        </button>
      ))}</div>}
      {searched && results.length === 0 && <p className="assistant-compare-empty">ზუსტი დამთხვევა ვერ მოიძებნა. სცადე პროდუქტის მოდელის ან ბრენდის სხვა სიტყვით ძიება.</p>}
      {selected.length > 0 && <div className="assistant-selected-products">{selected.map(product => (
        <span key={product._id}>{product.name}<button type="button" aria-label={`${product.name}-ის ამოშლა`} onClick={() => setSelected(current => current.filter(item => item._id !== product._id))}><X size={13}/></button></span>
      ))}</div>}
      <button className="btn btn-primary assistant-compare-submit" type="button" disabled={loading || selected.length < 2} onClick={() => onCompare(selected.map(product => product._id))}>
        {loading ? 'ვადარებ...' : 'შედარება'} <ArrowRight size={16}/>
      </button>
    </section>
  );
}
