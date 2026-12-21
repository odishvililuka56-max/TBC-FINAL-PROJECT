import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import { money } from '../utils';
import { Loading, Empty, ErrorState } from '../components/States';

export default function OrdersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [params] = useSearchParams();
  const requestedOrderId = params.get('success');

  useEffect(() => {
    let active = true;
    api.get('/orders/my')
      .then(response => {
        if (!active) return;
        const orders = response.data.items;
        setItems(orders);
        const confirmed = orders.find(order => order._id === requestedOrderId);
        if (confirmed) setConfirmedOrder(confirmed);
      })
      .catch(requestError => {
        if (active) setError(requestError.userMessage || 'შეკვეთების ჩატვირთვა ვერ მოხერხდა.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [requestedOrderId]);

  return (
    <main className="container page-shell">
      <div className="page-heading">
        <div><span className="eyebrow">ORDER HISTORY</span><h1>ჩემი შეკვეთები</h1><p>შეამოწმე შენი შეკვეთების სტატუსი და დეტალები.</p></div>
      </div>
      {confirmedOrder && !loading && !error && (
        <div className="success-banner" role="status">
          შეკვეთა წარმატებით შეიქმნა. ნომერი: {confirmedOrder._id.slice(-7).toUpperCase()} • {money(confirmedOrder.total)}
        </div>
      )}
      {loading ? <Loading /> : error ? <ErrorState message={error} /> : items.length ? (
        <div className="orders-list">
          {items.map(order => (
            <article className="order-card" key={order._id}>
              <div className="order-row">
                <div><b>შეკვეთა #{order._id.slice(-7).toUpperCase()}</b><small>{new Date(order.createdAt).toLocaleString('ka-GE')}</small></div>
                <span className={`status status-${order.status}`}>{order.status}</span>
                <strong>{money(order.total)}</strong>
              </div>
              <div className="order-products">{order.items.map(item => <span key={item.product}>{item.name} × {item.quantity}</span>)}</div>
            </article>
          ))}
        </div>
      ) : (
        <><Empty title="შეკვეთები ჯერ არ გაქვს" /><Link to="/shop" className="btn btn-primary">კატალოგში გადასვლა</Link></>
      )}
    </main>
  );
}
