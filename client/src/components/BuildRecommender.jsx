import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Cpu, Sparkles } from 'lucide-react';
import api from '../api';
import { getError } from '../utils';
import './ai-build-recommender.css';

const categoryLabels = {
  CPU: 'პროცესორი',
  MOTHERBOARD: 'დედაპლატა',
  GPU: 'ვიდეობარათი',
  RAM: 'ოპერატიული მეხსიერება',
  STORAGE: 'საცავი',
  PSU: 'კვების ბლოკი',
  CASE: 'კორპუსი',
};

const money = value => new Intl.NumberFormat('ka-GE', {
  style: 'currency',
  currency: 'GEL',
  maximumFractionDigits: 2,
}).format(value);

export default function BuildRecommender() {
  const [budget, setBudget] = useState('');
  const [focus, setFocus] = useState('balanced');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const { data } = await api.post('/ai/builds', { budget: Number(budget), focus });
      setResult(data);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-build-recommender" aria-labelledby="ai-build-title">
      <div className="ai-build-heading">
        <span className="ai-build-icon"><Cpu size={21}/></span>
        <div>
          <span className="eyebrow">BUILD GENERATOR</span>
          <h2 id="ai-build-title">ააწყვე კომპიუტერი შენი ბიუჯეტით</h2>
          <p>შეთავაზებები შედგება კატალოგში არსებული პროდუქტებით და ჯამი ბიუჯეტს არ გადააჭარბებს.</p>
        </div>
      </div>

      <form className="ai-build-form" onSubmit={submit}>
        <label>
          ბიუჯეტი (₾)
          <input
            type="number"
            min="100"
            max="500000"
            step="1"
            required
            value={budget}
            onChange={event => setBudget(event.target.value)}
            placeholder="მაგ. 2500"
          />
        </label>
        <label>
          გამოყენება
          <select value={focus} onChange={event => setFocus(event.target.value)}>
            <option value="balanced">ყოველდღიური / დაბალანსებული</option>
            <option value="gaming">თამაშები</option>
            <option value="work">სამუშაო და სწავლა</option>
          </select>
        </label>
        <button className="btn btn-primary" type="submit" disabled={loading || !budget}>
          <Sparkles size={16}/>{loading ? 'ვარჩევ კომპონენტებს...' : 'შემირჩიე Build'}
        </button>
      </form>

      {error && <p className="ai-build-error" role="alert">{error}</p>}

      {result?.status === 'ready' && (
        <div className="ai-build-results" aria-live="polite">
          <h3><Bot size={18}/> შენთვის შერჩეული Builds</h3>
          {result.builds.map((build, index) => (
            <article className="ai-build-card" key={`${build.label}-${index}`}>
              <div className="ai-build-card-heading">
                <h4>{build.label}</h4>
                <strong>{money(build.total)}</strong>
              </div>
              <p className="ai-build-remaining">ბიუჯეტიდან დარჩება {money(build.remaining)}</p>
              <ul>
                {build.parts.map(part => (
                  <li key={`${part.category}-${part.slug || part.name}`}>
                    <span>{categoryLabels[part.category] || part.category}</span>
                    <Link to={part.slug ? `/product/${part.slug}` : '/shop'}>
                      {part.name}<ArrowRight size={13}/>
                    </Link>
                    <strong>{money(part.price)}</strong>
                  </li>
                ))}
              </ul>
              {build.compatibilityUnverified && (
                <p className="ai-build-warning">კატალოგის ზოგი ტექნიკური მახასიათებელი არასრულია; თავსებადობა გადაამოწმე შეკვეთამდე.</p>
              )}
            </article>
          ))}
          {result.builds.some(build => build.hasEstimatedPrices || build.hasDemoStock) && (
            <p className="ai-build-warning">
              ეს Build სატესტო ფასის ან მარაგის მონაცემებს ეყრდნობა და რეალურ შეთავაზებას არ ადასტურებს. ადმინისტრირების გვერდზე განაახლე პროდუქტის ფასი და მარაგი.
            </p>
          )}
          {result.compatibilityDataIncomplete && (
            <p className="ai-build-warning">კატალოგის ზოგი ტექნიკური მახასიათებელი არასრულია; თავსებადობა გადაამოწმე შეკვეთამდე.</p>
          )}
          <p className="ai-build-note">Build მოიცავს ძირითად კომპონენტებს; FPS/benchmark, მონიტორი, პერიფერია, აწყობა და მიწოდება ჯამში არ შედის.</p>
        </div>
      )}

      {result?.status === 'over_budget' && (
        <div className="ai-build-message" role="status">
          <strong>ამ ბიუჯეტში სრული Build ვერ თავსდება.</strong>
          <span>კატალოგში არსებული მარაგით ყველაზე იაფი სრული კონფიგურაცია {money(result.minimumTotal)} ღირს — ბიუჯეტს {money(result.shortfall)} აკლია.</span>
          {(result.hasEstimatedPrices || result.hasDemoStock) && (
            <span>შენიშვნა: კატალოგში ფასის ან მარაგის სატესტო მონაცემებია, ამიტომ ეს შეფასება რეალურ შეთავაზებას არ ადასტურებს.</span>
          )}
        </div>
      )}

      {result?.status === 'out_of_stock' && (
        <div className="ai-build-message" role="status">
          <strong>საჭირო კომპონენტებიდან ზოგი მარაგში არ არის.</strong>
          <span>{result.outOfStockCategories.map(category => categoryLabels[category] || category).join(', ')} ამჟამად ხელმისაწვდომი არ არის. სცადე მოგვიანებით ან მოგვწერე ალტერნატივის შესარჩევად.</span>
          {(result.hasEstimatedPrices || result.hasDemoStock) && (
            <span>შენიშვნა: მარაგის ნაწილი სატესტო მონაცემია; ხელმისაწვდომობა გადაამოწმე ადმინისტრირების გვერდზე ან მაღაზიასთან.</span>
          )}
        </div>
      )}

      {result?.status === 'catalog_incomplete' && (
        <div className="ai-build-message" role="status">
          <strong>კატალოგში სრული Build-ისთვის საჭირო კომპონენტები ვერ მოიძებნა.</strong>
          <span>{result.missingCategories.map(category => categoryLabels[category] || category).join(', ') || 'ზოგი კომპონენტის მონაცემები არასრულია'}.</span>
        </div>
      )}

      {(result?.status === 'no_compatible_build' || result?.status === 'compatibility_data_missing') && (
        <div className="ai-build-message" role="status">
          <strong>თავსებადი სრული Build ვერ შეირჩა.</strong>
          <span>{result.status === 'compatibility_data_missing' ? 'კატალოგის თავსებადობის ან კვების მონაცემები არასრულია.' : 'მარაგში არსებული ნაწილებით თავსებადი კონფიგურაცია ვერ მოიძებნა. გადაამოწმე კომპონენტების socket და კვების მახასიათებლები.'}</span>
        </div>
      )}
    </section>
  );
}
