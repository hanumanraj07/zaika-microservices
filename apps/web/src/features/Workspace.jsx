import { useEffect, useRef, useState } from 'react';
import { Bike, ChefHat, Check, Clock3, LayoutDashboard, LogOut, MapPin, Plus, RefreshCw, ShieldCheck, ShoppingBag, Store, Users } from 'lucide-react';
import { apiRequest } from '../api';
import { label, money } from './Orders';

const names = { restaurant: 'Kitchen studio', rider: 'Rider workspace', admin: 'Operations' };
const nextStatus = { PLACED: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY', READY: 'PICKED_UP', PICKED_UP: 'DELIVERED' };
const actionLabel = { PLACED: 'Accept order', ACCEPTED: 'Start cooking', PREPARING: 'Ready for pickup', READY: 'Confirm pickup', PICKED_UP: 'Mark delivered · cash collected' };

export default function Workspace({ user, token, onLogout, onBrowse, onUser }) {
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(null);
  const [locationStatus, setLocationStatus] = useState('');
  const watch = useRef(null);
  const mounted = useRef(true);
  const lastSent = useRef(0);
  const request = (path, options = {}) => apiRequest(path, { token, ...options });
  async function refresh() {
    try {
      const current = await request('/auth/me'); if (!mounted.current) return; onUser(current.user);
      if (!current.user.approved) return;
      const data = await request('/orders'); setOrders(data.orders);
      if (user.role === 'rider') setJobs((await request('/orders/available')).orders);
      if (user.role === 'admin') setUsers((await request('/admin/users')).users);
      if (user.role === 'restaurant') setRestaurants((await request('/restaurants/mine')).restaurants);
      setError('');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { mounted.current = true; refresh(); const timer = setInterval(refresh, 7000); return () => { mounted.current = false; clearInterval(timer); }; }, [token]);
  useEffect(() => { if (selected) request(`/restaurants/${selected}/foods`).then(data => setFoods(data.foods)).catch(err => setError(err.message)); }, [selected, tab]);
  function stopSharing() { if (watch.current !== null) navigator.geolocation.clearWatch(watch.current); watch.current = null; setSharing(null); }
  useEffect(() => () => { if (watch.current !== null) navigator.geolocation.clearWatch(watch.current); }, []);
  useEffect(() => { if (sharing && !orders.some(order => order.id === sharing && ['READY', 'PICKED_UP'].includes(order.status))) stopSharing(); }, [orders]);
  function share(id) {
    if (!navigator.geolocation) { setError('Location sharing needs a supported browser on HTTPS or localhost.'); return; }
    stopSharing(); setSharing(id); setLocationStatus('Waiting for location permission…'); lastSent.current = 0;
    watch.current = navigator.geolocation.watchPosition(async ({ coords }) => {
      if (Date.now() - lastSent.current < 5000) return;
      lastSent.current = Date.now();
      try { await request(`/tracking/${id}`, { method: 'PUT', body: JSON.stringify({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }) }); setLocationStatus(`Location shared at ${new Date().toLocaleTimeString()}`); }
      catch (err) { setLocationStatus(err.message); }
    }, err => { setLocationStatus(err.code === 1 ? 'Permission denied. Enable location in your browser, then try again.' : 'GPS unavailable. Move to an open area and try again.'); stopSharing(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
  }
  async function action(path, body, method = 'PATCH') {
    setBusy(true); setError('');
    try { await request(path, { method, body: JSON.stringify(body) }); await refresh(); return true; }
    catch (err) { setError(err.message); return false; }
    finally { setBusy(false); }
  }
  const active = orders.filter(order => !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status));
  const completed = orders.filter(order => order.status === 'DELIVERED');
  const roleIcon = user.role === 'restaurant' ? <ChefHat size={22} /> : user.role === 'rider' ? <Bike size={22} /> : <ShieldCheck size={22} />;
  return <div className="workspace-shell">
    <aside className="workspace-sidebar"><button className="wordmark" onClick={onBrowse}>zaika<span>.</span></button><div className="workspace-role">{roleIcon}<span>{names[user.role]}</span></div>
      <nav><button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}><LayoutDashboard size={19} /> {user.role === 'rider' ? 'Deliveries' : 'Orders'}</button>
        {user.role === 'restaurant' && <button className={tab === 'menu' ? 'active' : ''} onClick={() => setTab('menu')}><Store size={19} /> Restaurant & menu</button>}
        {user.role === 'admin' && <button className={tab === 'partners' ? 'active' : ''} onClick={() => setTab('partners')}><Users size={19} /> Partner approvals</button>}
        <button onClick={onBrowse}><ShoppingBag size={19} /> Explore Zaika</button></nav>
      <div className="workspace-account"><strong>{user.name}</strong><small>{user.email}</small><button onClick={onLogout}><LogOut size={16} /> Sign out</button></div>
    </aside>
    <main className="workspace-main"><div className="workspace-heading"><div><span className="eyebrow">ZAIKA PARTNERS</span><h1>{tab === 'menu' ? 'Your kitchen, your way.' : tab === 'partners' ? 'Good partners. Great experiences.' : user.role === 'rider' ? 'Make someone’s day.' : 'Let’s make good food happen.'}</h1><p>{user.role === 'restaurant' ? 'A clear view of your kitchen, from acceptance to pickup.' : user.role === 'rider' ? 'Pick up a fresh order. Deliver a little happiness.' : 'Keep an eye on orders and welcome your next partners.'}</p></div><button className="soft-button" onClick={refresh}><RefreshCw size={17} /> Refresh</button></div>
      {error && <p role="alert" className="notice error">{error}</p>}
      {!user.approved ? <div className="workspace-empty"><ShieldCheck size={44} /><h2>Your application is being reviewed</h2><p>Your account is ready. An administrator needs to approve your partner access before you can start.</p><button className="soft-button" onClick={refresh}>Check approval status</button></div> : <>
        <div className="metric-grid"><div><span><ShoppingBag size={18} /> Active orders</span><strong>{active.length}</strong><small>In progress now</small></div><div><span><Check size={18} /> Delivered</span><strong>{completed.length}</strong><small>In the latest 100 orders</small></div><div><span>{user.role === 'rider' ? <Bike size={18} /> : <Clock3 size={18} />} {user.role === 'rider' ? 'Ready to collect' : 'Awaiting action'}</span><strong>{user.role === 'rider' ? jobs.length : user.role === 'admin' ? users.filter(u => !u.approved).length : orders.filter(o => o.status === 'PLACED').length}</strong><small>{user.role === 'admin' ? 'Partner applications' : 'Keep things moving'}</small></div></div>
        {tab === 'partners' ? <section className="workspace-section"><h2>Partner applications</h2>{users.filter(u => ['restaurant', 'rider'].includes(u.role)).map(partner => <div className="partner-row" key={partner.id}><span className="partner-avatar">{partner.name[0]}</span><div><strong>{partner.name}</strong><small>{partner.email} · {partner.role}</small></div><span className="status-tag">{partner.approved ? 'Approved' : 'Pending'}</span><button className="soft-button" disabled={busy} onClick={() => action(`/admin/users/${partner.id}/approval`, { approved: !partner.approved })}>{partner.approved ? 'Revoke access' : 'Approve partner'}</button></div>)}{!users.some(u => ['restaurant', 'rider'].includes(u.role)) && <p>No partner applications yet.</p>}</section>
        : tab === 'menu' ? <section className="workspace-section"><h2>Restaurant & menu</h2><div className="restaurant-picker">{restaurants.map(restaurant => <button className={selected === restaurant._id ? 'soft-button selected' : 'soft-button'} key={restaurant._id} onClick={() => setSelected(restaurant._id)}>{restaurant.name}</button>)}</div>
          <details className="editor-details" open={!restaurants.length}><summary>Register a restaurant</summary><form className="partner-form" onSubmit={async event => { event.preventDefault(); const form = event.currentTarget; const data = Object.fromEntries(new FormData(form)); if (await action('/restaurants', data, 'POST')) form.reset(); }}><label>Restaurant name<input name="name" required maxLength={100} /></label><label>Pickup address<input name="address" required minLength={5} maxLength={300} /></label><label>Cuisine<input name="cuisine" required placeholder="North Indian" /></label><label>Image URL (optional)<input name="image" type="url" placeholder="https://…" /></label><button className="button-primary" disabled={busy}><Plus size={17} /> Create restaurant</button></form></details>
          {selected && <><div className="workspace-heading"><h3>Menu items</h3><button className="soft-button" disabled={busy} onClick={() => action(`/restaurants/${selected}`, { isOpen: !restaurants.find(r => r._id === selected)?.isOpen })}>{restaurants.find(r => r._id === selected)?.isOpen ? 'Pause new orders' : 'Open for orders'}</button></div><form className="partner-form" onSubmit={async event => { event.preventDefault(); const form = event.currentTarget; const data = Object.fromEntries(new FormData(form)); if (await action(`/restaurants/${selected}/foods`, { ...data, price: Number(data.price), isVeg: data.isVeg === 'true' }, 'POST')) { form.reset(); setFoods((await request(`/restaurants/${selected}/foods`)).foods); } }}><label>Dish name<input name="name" required /></label><label>Price (₹)<input name="price" type="number" min="1" max="10000" step="0.01" required /></label><label>Category<input name="category" required placeholder="Mains" /></label><label>Diet<select name="isVeg"><option value="true">Vegetarian</option><option value="false">Non-vegetarian</option></select></label><button className="button-primary" disabled={busy}>Add dish</button></form>
            {foods.map(food => <div className="partner-row" key={food._id}><div><strong>{food.name}</strong><small>{food.category} · {money(food.price)}</small></div><button className="soft-button" disabled={busy} onClick={async () => { if (await action(`/restaurants/${selected}/foods/${food._id}`, { ...food, available: food.available === false })) setFoods((await request(`/restaurants/${selected}/foods`)).foods); }}>{food.available === false ? 'Make available' : 'Mark sold out'}</button></div>)}</>}
        </section> : <>
          {user.role === 'rider' && <section className="workspace-section"><h2>Ready for a pickup</h2>{jobs.length ? <div className="job-grid">{jobs.map(job => <article className="job-card" key={job.id}><span className="eyebrow">PICKUP #{job.id}</span><h3>{job.restaurant_name}</h3><p><MapPin size={16} /> {job.restaurant_address}</p><button className="button-primary" disabled={busy || active.length > 0} onClick={() => action(`/orders/${job.id}/claim`, {}, 'POST')}>Accept delivery</button></article>)}</div> : <p className="muted">No pickups available right now. This list refreshes automatically.</p>}</section>}
          <section className="workspace-section"><div className="workspace-heading"><h2>{user.role === 'restaurant' ? 'On the kitchen board' : 'Your order board'}</h2><span className="status-tag">Updates automatically</span></div>
            {loading ? <p>Loading orders…</p> : !orders.length ? <div className="workspace-empty"><ChefHat size={36} /><h3>A fresh start</h3><p>New orders will appear here as soon as they arrive.</p></div> : <div className="job-grid">{orders.map(order => <article className="job-card" key={order.id}><div className="job-top"><span className="eyebrow">ORDER #{order.id}</span><span className={`status-tag status-${order.status.toLowerCase()}`}>{label(order.status)}</span></div><h3>{order.restaurant_name}</h3><ul className="job-items">{order.items.map(item => <li key={item.foodId}><b>{item.quantity}×</b> {item.name}</li>)}</ul><p><MapPin size={16} /> {user.role === 'restaurant' ? order.restaurant_address : order.delivery_address}</p><div className="job-total"><span>Cash on delivery</span><strong>{money(order.total_amount)}</strong></div>
              {((user.role === 'restaurant' && ['PLACED', 'ACCEPTED', 'PREPARING'].includes(order.status)) || (user.role === 'rider' && ['READY', 'PICKED_UP'].includes(order.status))) && <button className="button-primary" disabled={busy} onClick={() => action(`/orders/${order.id}/status`, { status: nextStatus[order.status] })}>{actionLabel[order.status]}</button>}
              {user.role === 'restaurant' && order.status === 'PLACED' && <button className="text-button" disabled={busy} onClick={() => action(`/orders/${order.id}/status`, { status: 'REJECTED' })}>Decline order</button>}
              {user.role === 'rider' && ['READY', 'PICKED_UP'].includes(order.status) && <><button className="soft-button location-button" onClick={() => sharing === order.id ? stopSharing() : share(order.id)}><MapPin size={17} /> {sharing === order.id ? 'Stop sharing location' : 'Share live location'}</button>{sharing === order.id && <p role="status">{locationStatus}</p>}<small>Keep this page open while delivering. Location sharing stops when delivery is complete.</small></>}
            </article>)}</div>}
          </section>
        </>}
      </>}
    </main>
  </div>;
}
