import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgePercent, Bike, Compass, Heart, MapPin, ShieldCheck, ChevronRight } from 'lucide-react';
import { api, apiRequest } from './api';
import Workspace from './features/Workspace';
import Orders from './features/Orders';
import { Navbar, MobileNav, FilterBar, CategoryRail, RestaurantSkeleton, RestaurantCard, RestaurantDetail, EmptyState, CartDrawer, AuthModal, FilterModal, Toast, normalizeRestaurant, useToast } from './components/CustomerUI';

function App() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [orderType, setOrderType] = useState("delivery");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [filters, setFilters] = useState({ rating: false, veg: false, sort: false });
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState("");
  const [detailRestaurant, setDetailRestaurant] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("zaika_cart") || "null");
      if (saved && saved.items && typeof saved.items === "object") {
        return { restaurantId: "", restaurantName: "", deliveryTime: 30, ...saved };
      }
    } catch {
      localStorage.removeItem("zaika_cart");
    }
    return { restaurantId: "", restaurantName: "", deliveryTime: 30, items: {} };
  });
  const [authMode, setAuthMode] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [token, setToken] = useState(() => sessionStorage.getItem("zaika_token") || "");
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("zaika_user") || "null"); } catch { return null; }
  });
  const [activePage, setActivePage] = useState(() => user && user.role !== "customer" ? "workspace" : "home");
  const checkoutLock = useRef(false);
  const requestKey = useRef(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [location, setLocation] = useState(() => localStorage.getItem("zaika_location") || "");
  const [deliveryAddress, setDeliveryAddress] = useState(() => localStorage.getItem("zaika_address") || "");
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("zaika_favorites") || "[]"); } catch { return []; }
  });
  const [coupon, setCoupon] = useState("");
  const [toast, setToast] = useToast();

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await api.restaurants();
      const list = result.restaurants || result;
      if (!Array.isArray(list)) throw new Error("The restaurants API returned an unexpected response.");
      setRestaurants(list.map(normalizeRestaurant));
    } catch (requestError) {
      setLoadError(requestError.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRestaurants(); }, [loadRestaurants]);
  useEffect(() => { localStorage.setItem("zaika_favorites", JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem("zaika_cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (deliveryAddress) localStorage.setItem("zaika_address", deliveryAddress);
  }, [deliveryAddress]);

  const filteredRestaurants = useMemo(() => {
    let list = [...restaurants];
    if (orderType === "favorites") list = list.filter(restaurant => favorites.includes(restaurant.id));
    if (search.trim()) list = list.filter((restaurant) => `${restaurant.name} ${restaurant.cuisine} ${restaurant.address}`.toLowerCase().includes(search.trim().toLowerCase()));
    if (selectedCategory) list = list.filter((restaurant) => `${restaurant.name} ${restaurant.cuisine}`.toLowerCase().includes(selectedCategory.toLowerCase()));
    if (selectedCuisine) list = list.filter((restaurant) => `${restaurant.cuisine} ${restaurant.name}`.toLowerCase().includes(selectedCuisine.toLowerCase()));
    if (filters.rating) list = list.filter((restaurant) => Number(restaurant.rating) >= 4);
    if (filters.veg) list = list.filter((restaurant) => restaurant.isPureVeg || /veg|vegetarian/i.test(restaurant.cuisine));
    if (filters.sort) list.sort((a, b) => Number(b.rating) - Number(a.rating));
    return list;
  }, [restaurants, search, selectedCategory, selectedCuisine, filters, orderType, favorites]);
  const cuisines = useMemo(() => [...new Set(restaurants.flatMap((restaurant) => restaurant.cuisine.split(/[•,]/).map((item) => item.trim())).filter(Boolean))].slice(0, 12), [restaurants]);
  const cartCount = Object.values(cart.items).reduce((sum, item) => sum + item.quantity, 0);
  const cartData = { ...cart, count: cartCount };

  const setAuthState = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    sessionStorage.setItem("zaika_token", nextToken);
    sessionStorage.setItem("zaika_user", JSON.stringify(nextUser));
  };

  const submitAuth = async (form, mode) => {
    setAuthLoading(true);
    try {
      if (mode === "signup") {
        await api.register({ name: form.name, email: form.email, password: form.password, role: form.role });
      }
      const result = await api.login({ email: form.email, password: form.password });
      setAuthState(result.token, result.user || { name: form.name || form.email.split("@")[0], email: form.email });
      setAuthMode("");
      setActivePage(result.user?.role === "customer" ? "home" : "workspace");
      setToast(mode === "signup" ? "Your account is ready!" : "Welcome back!");
    } finally { setAuthLoading(false); }
  };

  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const addToCart = (food, restaurant) => {
    const id = food._id || food.id;
    if (food.available === false) { setToast('This item is sold out.'); return; }
    if ((cart.items[id]?.quantity || 0) >= 20) { setToast('You can add up to 20 of each item.'); return; }
    if (!id) { setToast("This menu item is missing its ID."); return; }
    if (cart.restaurantId && cart.restaurantId !== restaurant.id && cartCount > 0) {
      setToast("Clear your current cart before ordering from another restaurant.");
      setCartOpen(true);
      return;
    }
    setCart((current) => ({
      ...current,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      deliveryTime: restaurant.deliveryTime,
      items: {
        ...current.items,
        [id]: { food, quantity: (current.items[id]?.quantity || 0) + 1 },
      },
    }));
  };

  const updateQuantity = (food, quantity) => {
    if (quantity > 20) { setToast('You can add up to 20 of each item.'); return; }
    const id = food._id || food.id;
    setCart((current) => {
      const items = { ...current.items };
      if (quantity <= 0) delete items[id];
      else items[id] = { food, quantity };
      return { ...current, items, ...(Object.keys(items).length === 0 ? { restaurantId: "", restaurantName: "" } : {}) };
    });
  };

  const clearCart = () => {
    setCart({ restaurantId: "", restaurantName: "", deliveryTime: 30, items: {} });
    setCoupon("");
    setToast("Cart cleared");
  };

  const openOrders = async () => {
    if (user && user.role !== "customer") { setActivePage("workspace"); return; }
    if (!token) { setAuthMode("login"); return; }
    setActivePage("orders");
    setDetailRestaurant(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  const placeOrder = async (address) => {
    if (!token) { setAuthMode("login"); return; }
    if (user?.role !== "customer") { setToast("Please use a customer account to order food."); return; }
    if (address.trim().length < 10) { setToast("Please enter your full delivery address (at least 10 characters)."); return; }
    if (!cartCount || checkoutLock.current) return;
    checkoutLock.current = true; setCheckoutBusy(true);
    const items = Object.values(cart.items).map(({ food, quantity }) => ({
      foodId: food._id || food.id,
      name: food.name,
      price: Number(food.price),
      quantity,
    }));
    try {
      const payload = { restaurantId: cart.restaurantId, items, coupon, deliveryAddress: address.trim() };
      const fingerprint = JSON.stringify(payload);
      if (requestKey.current?.fingerprint !== fingerprint) requestKey.current = { fingerprint, key: crypto.randomUUID() };
      await api.createOrder(payload, token, requestKey.current.key);
      requestKey.current = null;
      setDeliveryAddress(address.trim());
      localStorage.setItem("zaika_address", address.trim());
      setCart({ restaurantId: "", restaurantName: "", deliveryTime: 30, items: {} });
      setCoupon("");
      setCartOpen(false);
      setToast("Order placed successfully!");
      await openOrders();
    } catch (requestError) { setToast(requestError.message); }
    finally { checkoutLock.current = false; setCheckoutBusy(false); }
  };

  const applyCoupon = (value) => {
    if (value.trim().toUpperCase() === "ZAIKA10") { setCoupon("ZAIKA10"); setToast("Coupon applied: 10% off"); }
    else { setCoupon(""); setToast("That coupon code isn't valid."); }
  };

  const locateUser = () => {
    if (!navigator.geolocation) { setToast("Location detection isn't available in this browser."); return; }
    setToast("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const value = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
        setLocation(value);
        localStorage.setItem("zaika_location", value);
        setToast("Location detected. Add your full delivery address in the cart.");
      },
      () => setToast("Location permission was denied. You can still enter your address in the cart."),
      { timeout: 10000 },
    );
  };

  function logout() { sessionStorage.removeItem('zaika_token'); sessionStorage.removeItem('zaika_user'); setToken(''); setUser(null); setActivePage('home'); setToast(''); }
  useEffect(() => { const expired = () => { logout(); setToast('Your session expired. Please sign in again.'); }; window.addEventListener('zaika:expired', expired); return () => window.removeEventListener('zaika:expired', expired); }, []);
  useEffect(() => { let active = true; if(token) apiRequest('/auth/me',{token}).then(data => { if(active) setUser(data.user); }).catch(() => {}); return () => { active = false; }; }, [token]);
  if (user && user.role !== 'customer' && activePage === 'workspace') return <Workspace user={user} token={token} onUser={setUser} onLogout={logout} onBrowse={() => setActivePage('home')} />;

  return (
    <>
      <Navbar
        location={location || "Set your location"}
        onLocation={locateUser}
        onSetLocation={(value) => { setLocation(value); localStorage.setItem("zaika_location", value); }}
        search={search}
        onSearch={setSearch}
        onAuth={setAuthMode}
        user={user}
        onLogout={logout}
        onHome={() => { setDetailRestaurant(null); setActivePage("home"); }}
        cartCount={cartCount}
        onCart={() => setCartOpen(true)}
        onOrders={openOrders}
        activePage={activePage}
      />

      {detailRestaurant ? (
        <RestaurantDetail restaurant={detailRestaurant} onBack={() => setDetailRestaurant(null)} onAdd={addToCart} cart={cartData} onCart={() => setCartOpen(true)} />
      ) : activePage === "orders" ? (
        <Orders token={token} onBrowse={() => setActivePage('home')} />
      ) : (
        <>
          <section className="zaika-hero"><div className="hero-copy"><span className="hero-kicker"><span /> GOOD FOOD. GREAT DAYS.</span><h1>A little craving.<br />A whole lot of <em>flavour.</em></h1><p>From your neighbourhood’s best kitchens<br className="desktop-break" /> to your favourite place. Let’s eat well.</p><div className="hero-actions"><button className="button-primary" onClick={() => document.getElementById('restaurants')?.scrollIntoView({behavior:'smooth'})}>Find my next favourite</button><span><ShieldCheck size={18} /> Freshly made, locally loved</span></div><div className="hero-tags"><span>Local kitchens</span><span>Real-time order updates</span><span>Delivered with care</span></div></div><div className="hero-visual"><img src="/images/photo-1546833999-b9f581a1996d.jpg" alt="A freshly prepared Indian feast with curries, rice and sides" /><div className="hero-caption"><span className="hero-caption-icon"><Bike size={25} /></span><div><strong>Good things are on the way.</strong><small>Your cravings, taken care of.</small></div></div><span className="hero-sticker">Made with<br /><b>दिल & flavour</b></span></div></section>
          <div className="discovery-tabs page-container"><button className={orderType === 'delivery' ? 'active' : ''} onClick={() => setOrderType('delivery')}><Compass size={18} /> Explore delivery</button><button className={orderType === 'favorites' ? 'active' : ''} onClick={() => setOrderType('favorites')}><Heart size={18} /> Saved places <span>{favorites.length}</span></button><button onClick={() => user?.role && user.role !== 'customer' ? setActivePage('workspace') : setAuthMode('signup')}><Bike size={18} /> Partner with Zaika</button></div>
          <FilterBar filters={{ ...filters, advanced: Boolean(selectedCuisine) }} onFilter={(key, value) => setFilters((current) => ({ ...current, [key]: value }))} onOpenFilters={() => setFilterOpen(true)} />
          <main className="page-container home-page">
            <CategoryRail selected={selectedCategory} onSelect={setSelectedCategory} />
            <div className="offer-banner"><div><span className="eyebrow">A LITTLE TREAT FROM US</span><h2>Good taste. Even better value.</h2><p>Enjoy 10% off your food subtotal with <strong>ZAIKA10</strong>.</p></div><button className="soft-button" onClick={() => { setCoupon("ZAIKA10"); setToast("ZAIKA10 saved. Add your favourites to use it at checkout."); }}>Save this offer</button><BadgePercent size={68} /></div>
            <section className="restaurant-section" id="restaurants">
              <div className="section-heading restaurant-section-heading"><div><span className="eyebrow">CURATED FOR YOUR CRAVINGS</span><h2>{search ? `Results for “${search}”` : selectedCategory ? `${selectedCategory} around you` : orderType === "favorites" ? "Your saved places" : "Local favourites, delivered"}</h2><p>Good food, just around the corner.</p></div><span className="nearby-badge"><MapPin size={14} /> {location ? "Near your location" : "Discover nearby"}</span></div>
              {loading ? <div className="restaurant-grid">{Array.from({ length: 6 }, (_, index) => <RestaurantSkeleton key={index} />)}</div> : loadError ? <EmptyState title="Restaurants couldn't load" message="We couldn’t reach the kitchens right now. Please try again in a moment." action="Try again" onAction={loadRestaurants} /> : filteredRestaurants.length === 0 ? <EmptyState title={restaurants.length ? "No restaurants match" : "No restaurants yet"} message={restaurants.length ? "Try a different search or clear some filters." : "Our kitchens are getting ready. Check back soon."} action={restaurants.length ? "Clear filters" : "Refresh"} onAction={() => { setSearch(""); setSelectedCategory(""); setSelectedCuisine(""); setFilters({ rating: false, veg: false, sort: false }); if (!restaurants.length) loadRestaurants(); }} /> : <div className="restaurant-grid">{filteredRestaurants.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} onOpen={(value) => { setDetailRestaurant(value); setActivePage("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} isFavorite={favorites.includes(restaurant.id)} onFavorite={toggleFavorite} />)}</div>}
            </section>
            <section className="service-note"><span className="service-note-icon"><ShieldCheck size={19} /></span><div><strong>Made for good food days</strong><p>Discover local spots, browse menus, and get your favourites delivered.</p></div><ChevronRight size={18} /></section>
          </main>
        </>
      )}

      <footer className="site-footer"><div className="footer-inner"><span className="footer-wordmark">zaika<span>.</span></span><p>Discover good food. Support your neighbourhood.</p><small>© 2026 Zaika · Food, with feeling · Built for your local restaurants</small></div></footer>
      <MobileNav onHome={() => { setDetailRestaurant(null); setActivePage("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} onOrders={openOrders} onCart={() => setCartOpen(true)} cartCount={cartCount} onProfile={() => user ? openOrders() : setAuthMode("login")} />

      <CartDrawer
        busy={checkoutBusy}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cartData}
        onQuantity={updateQuantity}
        onClear={clearCart}
        onCheckout={placeOrder}
        address={deliveryAddress}
        onAddress={(value) => setDeliveryAddress(value)}
        onApplyCoupon={applyCoupon}
        coupon={coupon}
      />
      {authMode && <AuthModal mode={authMode} onClose={() => setAuthMode("")} onModeChange={setAuthMode} onSubmit={submitAuth} loading={authLoading} />}
      {filterOpen && <FilterModal onClose={() => setFilterOpen(false)} cuisines={cuisines} selectedCuisine={selectedCuisine} onSelectCuisine={setSelectedCuisine} />}
      {toast && <Toast message={toast} />}
    </>
  );
}

export default App;
