import { Link } from 'react-router-dom';
import { ShoppingCart, ArrowUpRight, Tag } from 'lucide-react';
import ProductVisual from './ProductVisual';
import { money } from '../utils';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { add } = useCart();
  const discounted = Boolean(product.isOnSale && Number(product.oldPrice) > Number(product.price));
  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className="product-card-image">
        <ProductVisual product={product}/>
        {discounted && <span className="sale-tag"><Tag size={12}/> -{product.discountPercent || Math.round((1 - product.price / product.oldPrice) * 100)}%</span>}
        {product.isFeatured && <span className="featured-tag">რჩეული</span>}
        <span className={`stock-tag ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>{product.stock > 0 ? 'მარაგშია' : 'არ არის მარაგში'}</span>
      </Link>
      <div className="product-card-body">
        <div className="product-meta"><span>{product.brand}</span><span>{product.category}</span></div>
        <Link to={`/product/${product.slug}`} className="product-title">{product.name}</Link>
        <p className="product-summary">{product.summary || 'კომპიუტერული კომპონენტი მაღალი ხარისხით.'}</p>
        <div className="product-card-bottom">
          <div className="product-price-stack">
            <strong className={discounted ? 'sale-price' : ''}>{money(product.price)}</strong>
            {discounted && <del>{money(product.oldPrice)}</del>}
          </div>
          <button disabled={product.stock <= 0} className="add-cart-btn" onClick={() => add(product)} aria-label="კალათაში დამატება"><ShoppingCart size={17}/></button>
          <Link className="quick-link" to={`/product/${product.slug}`} aria-label="პროდუქტის ნახვა"><ArrowUpRight size={17}/></Link>
        </div>
      </div>
    </article>
  );
}
