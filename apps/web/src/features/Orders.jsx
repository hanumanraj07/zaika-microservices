import { useEffect, useState } from 'react';
import { Check, ShoppingBag, RefreshCw, XCircle } from 'lucide-react';
import { apiRequest } from '../api';
import Tracking from './Tracking';

export const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));
export const stages = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'];
export const label = status => ({ PLACED: 'Order placed', ACCEPTED: 'Accepted', PREPARING: 'Cooking', READY: 'Ready for pickup', PICKED_UP: 'On the way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled', REJECTED: 'Declined' }[status] || status);

export default function Orders({ token, onBrowse }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  async function refresh() {
    try { const data = await apiRequest('/orders', { token }); setOrders(data.orders); setError(''); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); const timer = setInterval(refresh, 5000); return () => clearInterval(timer); }, [token]);
  async function cancel(id) {
    setBusy(id);
    try { await apiRequest(`/orders/${id}/cancel`, { token, method: 'PATCH', body: '{}' }); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setBusy(null); }
  }
  return <main className="page-container orders-page">
    <div className="workspace-heading"><div><span className="eyebrow">FROM THE FIRST BITE TO THE LAST MILE</span><h1>Your orders</h1><p>A little anticipation. A lot of flavour.</p></div><button className="soft-button" onClick={refresh}><RefreshCw size={17} /> Refresh</button></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {loading && <p role="status">Finding your orders…</p>}
    {!loading && !orders.length && <div className="workspace-empty"><ShoppingBag size={42} /><h2>Your next favourite is out there</h2><p>Discover a kitchen you love and we’ll take it from there.</p><button className="button-primary" onClick={onBrowse}>Find something delicious</button></div>}
    {orders.map(order => <article className="order-card" key={order.id}>
      <div className="order-card-top"><div><span className="eyebrow">ORDER #{order.id} · CASH ON DELIVERY</span><h2>{order.restaurant_name}</h2><p>{new Date(order.created_at).toLocaleString()}</p></div><span className={`status-tag status-${order.status.toLowerCase()}`}>{label(order.status)}</span></div>
      <div className="order-items-summary">{order.items.map(item => <span key={item.foodId}>{item.quantity} × {item.name}</span>)}</div>
      <div className="order-card-bottom"><span>Deliver to <strong>{order.delivery_address}</strong></span><strong>{money(order.total_amount)}</strong></div>
      {['CANCELLED', 'REJECTED'].includes(order.status) ? <p className="notice"><XCircle size={18} /> {order.status === 'REJECTED' ? 'The restaurant could not accept this order. You have not been charged.' : 'Your order was cancelled. You have not been charged.'}</p> : <div className="delivery-steps">{stages.map((stage, index) => <div className={index <= stages.indexOf(order.status) ? 'done' : ''} key={stage}><span>{index <= stages.indexOf(order.status) ? <Check size={14} /> : index + 1}</span><small>{label(stage)}</small></div>)}</div>}
      {['READY', 'PICKED_UP'].includes(order.status) && <Tracking order={order} token={token} />}
      {order.status === 'PLACED' && <button className="text-button" disabled={busy === order.id} onClick={() => cancel(order.id)}>Cancel before acceptance</button>}
    </article>)}
  </main>;
}
