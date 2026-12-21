import { Link } from 'react-router-dom';
export default function Logo({ light = false, full = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''} ${full ? 'brand-full' : ''}`} aria-label="DevShop მთავარი გვერდი">
      {full ? (
        <img className="brand-full-logo" src="/images/devshop-logo.png" alt="DevShop — Build Your Setup" />
      ) : (
        <>
          <span className="brand-mark"><img src="/images/devshop-mark.png" alt="" /></span>
          <span className="brand-name">Dev<span>Shop</span><small>BUILD YOUR SETUP</small></span>
        </>
      )}
    </Link>
  );
}
