import { Link } from 'react-router-dom';
import { assistantMoney } from './formatMoney';

export default function ProductComparison({ items }) {
  return (
    <div className="assistant-comparison">
      {items.map(({ product, specs, advantages, disadvantages, intendedUse }) => (
        <article className="assistant-compare-card" key={product._id}>
          <span className="assistant-kicker">{product.category} · {product.brand}</span>
          <Link to={`/product/${product.slug}`}><h3>{product.name}</h3></Link>
          <strong>{assistantMoney(product.price)}</strong>
          <p className={product.stock > 0 ? 'available' : 'unavailable'}>{product.stock > 0 ? `მარაგშია · ${product.stock} ც.` : 'მარაგში არ არის'}</p>
          {(product.priceIsEstimate || product.stockIsDemo) && (
            <p className="compare-data-warning">
              {product.priceIsEstimate && 'სავარაუდო ფასის მონაცემი. '}
              {product.stockIsDemo && 'სატესტო მარაგის მონაცემი.'}
            </p>
          )}
          <dl>{specs.map(({ key, value }) => <div key={key}><dt>{key}</dt><dd>{Array.isArray(value) ? value.join(', ') : String(value)}</dd></div>)}</dl>
          {advantages.map(item => <p className="compare-advantage" key={item}>+ {item}</p>)}
          {disadvantages.map(item => <p className="compare-disadvantage" key={item}>− {item}</p>)}
          <p className="compare-use">{intendedUse}</p>
        </article>
      ))}
    </div>
  );
}
