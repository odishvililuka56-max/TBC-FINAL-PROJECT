import { Link } from 'react-router-dom';
import { ArrowUpRight, ShoppingCart } from 'lucide-react';
import ProductVisual from '../ProductVisual';
import { useCart } from '../../context/CartContext';
import { assistantMoney } from './formatMoney';

export default function AssistantProductCard({ item }) {
  const { add } = useCart();
  const product = item.product;

  return (
    <article className="assistant-product-card">
      <Link to={`/product/${product.slug}`} className="assistant-product-image">
        <ProductVisual product={product}/>
      </Link>
      <div className="assistant-product-content">
        <div className="assistant-product-meta">{product.brand} <span>{product.category}</span></div>
        <Link className="assistant-product-name" to={`/product/${product.slug}`}>{product.name}</Link>
        <strong className="assistant-product-price">{assistantMoney(product.price)}</strong>
        <span className={`assistant-stock ${product.stock > 0 ? 'available' : 'unavailable'}`}>
          {product.stock > 0 ? `მარაგშია · ${product.stock} ც.` : 'მარაგში არ არის'}
        </span>
        {item.reasons?.length > 0 && (
          <ul className="assistant-reasons">{item.reasons.slice(0, 3).map(reason => <li key={reason}>{reason}</li>)}</ul>
        )}
        {item.limitedData && <p className="assistant-data-note">ტექნიკური მახასიათებლები შეზღუდულია.</p>}
        <div className="assistant-product-actions">
          <Link className="assistant-view-link" to={`/product/${product.slug}`}>პროდუქტის ნახვა <ArrowUpRight size={15}/></Link>
          <button type="button" className="assistant-cart-button" disabled={product.stock <= 0} onClick={() => add(product)}>
            <ShoppingCart size={15}/> კალათაში
          </button>
        </div>
      </div>
    </article>
  );
}
