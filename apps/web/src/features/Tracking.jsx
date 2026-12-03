import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { MapPin, Navigation, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api';
import 'leaflet/dist/leaflet.css';

function Follow({ position }) {
  const map = useMap();
  useEffect(() => { map.setView(position, map.getZoom()); }, [position[0], position[1], map]);
  return null;
}

export default function Tracking({ order, token }) {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const data = await apiRequest(`/tracking/${order.id}`, { token, signal: controller.signal });
        if (active) { setLocation(data.location); setError(''); }
      } catch (err) { if (active) setError(err.message); }
    };
    refresh(); const timer = setInterval(refresh, 5000);
    return () => { active = false; clearInterval(timer); controller.abort(); };
  }, [order.id, token]);
  const stale = location && Date.now() - new Date(location.updatedAt).getTime() > 60000;
  return <section className="tracking-panel" aria-label="Delivery location">
    <div className="tracking-heading"><Navigation size={19} /><div><strong>{location ? stale ? 'Last known rider location' : 'Your rider is on the map' : 'Waiting for rider location'}</strong><p>{error || (location ? `Updated ${new Date(location.updatedAt).toLocaleTimeString()} · accuracy ±${Math.round(location.accuracy)} m` : 'Location appears when your assigned rider starts sharing.')}</p></div><RefreshCw size={15} /></div>
    {location ? <MapContainer center={[location.latitude, location.longitude]} zoom={15} className="tracking-map" scrollWheelZoom={false}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <CircleMarker center={[location.latitude, location.longitude]} radius={12} pathOptions={{ color: '#fff', fillColor: '#16734a', fillOpacity: 1, weight: 4 }}><Popup>Your delivery partner</Popup></CircleMarker>
      <Follow position={[location.latitude, location.longitude]} />
    </MapContainer> : <div className="tracking-wait"><MapPin size={28} /><span>{error ? 'Location temporarily unavailable' : 'Your food journey, live'}</span></div>}
    <small>Updates every 5 seconds. {stale ? 'The rider may be offline; this location is not current.' : 'Location is visible only during an active delivery.'}</small>
  </section>;
}
