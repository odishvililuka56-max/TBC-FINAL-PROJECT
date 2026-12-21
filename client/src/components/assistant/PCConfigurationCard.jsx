import { Link } from 'react-router-dom';
import { BookmarkPlus, CheckCircle2, ShoppingCart, TriangleAlert } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { assistantMoney } from './formatMoney';

export default function PCConfigurationCard({ configuration, buildInput, canSave, saving, onSave }) {
  const { add } = useCart();
  return (
    <section className="assistant-build-card">
      <header><div><span className="assistant-kicker">PC CONFIGURATION</span><h3>შერჩეული კომპონენტები</h3></div><strong>{assistantMoney(configuration.total)}</strong></header>
      <p className="assistant-build-budget">ბიუჯეტი: {assistantMoney(configuration.budget)} <span>დარჩა {assistantMoney(configuration.remainingBudget)}</span></p>
      {configuration.estimatedPowerW !== null && <p className="assistant-power">სავარაუდო მოხმარება: {configuration.estimatedPowerW} W · რეკომენდებული PSU: {configuration.recommendedPsuW} W</p>}
      <ul className="assistant-build-parts">
        {configuration.parts.map(({ role, product }) => (
          <li key={product._id}>
            <span>{role}</span><Link to={`/product/${product.slug}`}>{product.name}</Link><strong>{assistantMoney(product.price)}</strong>
            <button type="button" className="assistant-build-cart" disabled={product.stock <= 0} onClick={() => add(product)} aria-label={`${product.name} კალათაში დამატება`}><ShoppingCart size={13}/></button>
          </li>
        ))}
      </ul>
      {configuration.compatibilityVerified
        ? <p className="assistant-build-verified"><CheckCircle2 size={16}/> თავსებადობა არსებული ტექნიკური მონაცემებით დადასტურდა.</p>
        : <div className="assistant-warning-list">{configuration.compatibilityWarnings.map(warning => <p key={warning}><TriangleAlert size={14}/>{warning}</p>)}</div>}
      {configuration.dataWarnings.map(warning => <p className="assistant-data-note" key={warning}>{warning}</p>)}
      <p className="assistant-build-disclaimer">მონიტორი, პერიფერია, აწყობა და მიწოდება ჯამში არ შედის.</p>
      {buildInput && (
        canSave
          ? <button type="button" className="assistant-save-build" disabled={saving} onClick={() => onSave(buildInput)}><BookmarkPlus size={14}/>{saving ? 'ინახება...' : 'Build-ის შენახვა'}</button>
          : <Link className="assistant-save-build" to="/login">შესასვლელად და Build-ის შესანახად</Link>
      )}
    </section>
  );
}
