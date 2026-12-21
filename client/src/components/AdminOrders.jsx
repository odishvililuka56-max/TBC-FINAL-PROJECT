import { useMemo, useState } from 'react';
import { Empty } from './States';
import { money } from '../utils';
import '../admin-orders.css';

const statuses = ['pending', 'accepted', 'processing', 'shipped', 'delivered', 'cancelled'];
const displayStatus = status => {
  if (status === 'completed' || status === 'delivered') return 'delivered';
  if (status === 'confirmed') return 'accepted';
  return status;
};

export default function AdminOrders({ orders, onStatusChange }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filteredOrders = useMemo(() => orders.filter(order => {
    const statusMatches = statusFilter === 'all' || displayStatus(order.status) === statusFilter;
    const createdAt = new Date(order.createdAt);
    const fromDate = from ? new Date(`${from}T00:00:00`) : null;
    const toDate = to ? new Date(`${to}T23:59:59.999`) : null;
    return statusMatches && (!fromDate || createdAt >= fromDate) && (!toDate || createdAt <= toDate);
  }), [orders, statusFilter, from, to]);

  return (
    <>
      <div className="admin-order-filters">
        <label>სტატუსი
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
            <option value="all">ყველა სტატუსი</option>
            {statuses.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label>დან<input type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
        <label>მდე<input type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
        <span>{filteredOrders.length} შეკვეთა</span>
      </div>
      {filteredOrders.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>შეკვეთა</th><th>მომხმარებელი</th><th>დეტალები</th><th>ჯამი</th><th>სტატუსი</th><th>სტატუსის შეცვლა</th></tr></thead>
            <tbody>
              {filteredOrders.map(order => (
                <tr key={order._id}>
                  <td>#{order._id.slice(-7).toUpperCase()}<small>{new Date(order.createdAt).toLocaleDateString('ka-GE')}</small></td>
                  <td>{order.customer?.name || order.user?.name || '—'}<small>{order.customer?.phone || '—'}</small></td>
                  <td>
                    <details className="admin-order-details">
                      <summary>მომხმარებელი და პროდუქტები</summary>
                      <div className="admin-order-details-content">
                        <p><b>ელფოსტა:</b> {order.customer?.email || order.user?.email || '—'}</p>
                        <p><b>მისამართი:</b> {[order.customer?.city, order.customer?.address].filter(Boolean).join(', ') || '—'}</p>
                        <ul>
                          {order.items.map((item, index) => (
                            <li key={`${item.product}-${index}`}>{item.name} × {item.quantity} — {money(item.unitPrice * item.quantity)}</li>
                          ))}
                        </ul>
                        <p><b>პროდუქტები:</b> {money(order.subtotal)} • <b>მიწოდება:</b> {money(order.deliveryFee)}</p>
                      </div>
                    </details>
                  </td>
                  <td>{money(order.total)}</td>
                  <td>{displayStatus(order.status)}</td>
                  <td>
                    <select
                      aria-label={`შეკვეთის ${order._id.slice(-7)} სტატუსი`}
                      value={displayStatus(order.status)}
                      disabled={order.status === 'cancelled'}
                      onChange={event => onStatusChange(order._id, event.target.value)}
                    >
                      {statuses.map(status => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title="ამ ფილტრებით შეკვეთები ვერ მოიძებნა" />}
    </>
  );
}
