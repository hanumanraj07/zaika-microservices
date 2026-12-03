import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  BadgePercent,
  Bike,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Compass,
  Flame,
  Heart,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { api, apiRequest } from "../api.js";
import useDialog from './useDialog';

const categories = [
  { name: "Biryani", image: "photo-1589302168068-964664d93dc0" },
  { name: "Pizza", image: "photo-1579751626657-72bc17010498" },
  { name: "Burger", image: "photo-1568901346375-23c9450c58cd" },
  { name: "Thali", image: "photo-1546833999-b9f581a1996d" },
  { name: "North Indian", image: "photo-1585937421612-70a008356fbe" },
  { name: "Rolls", image: "photo-1626700051175-6818013e1d4f" },
  { name: "Dosa", image: "photo-1589301760014-d929f3979dbc" },
  { name: "Desserts", image: "photo-1551024506-0bccd828d307" },
];

const imageUrl = (id, width = 720) =>
  /^(https?:\/\/|\/)/i.test(id)
    ? id
    : `/images/${id}.jpg`;

function handleImageError(event) {
  const image = event.currentTarget;
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8e9dc"/><stop offset="1" stop-color="#f3c7b9"/></linearGradient></defs><rect width="720" height="480" fill="url(#bg)"/><circle cx="360" cy="250" r="155" fill="#fff" opacity=".72"/><circle cx="360" cy="250" r="126" fill="#faf6ef"/><text x="360" y="286" text-anchor="middle" font-size="108">🍜</text><text x="360" y="420" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#895f56">Freshly made, just for you</text></svg>`;
  image.onerror = null;
  image.src = `data:image/svg+xml,${encodeURIComponent(artwork)}`;
}

const fallbackImages = [
  "photo-1585937421612-70a008356fbe",
  "photo-1546833999-b9f581a1996d",
  "photo-1546069901-ba9599a7e63c",
  "photo-1589302168068-964664d93dc0",
];

function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function normalizeRestaurant(restaurant, index = 0) {
  return {
    ...restaurant,
    id: restaurant._id || restaurant.id,
    image: restaurant.image || restaurant.coverImage || fallbackImages[index % fallbackImages.length],
    cuisine: Array.isArray(restaurant.cuisine || restaurant.cuisines)
      ? (restaurant.cuisine || restaurant.cuisines).join(" • ")
      : restaurant.cuisine || restaurant.cuisines || "Restaurant",
    rating: restaurant.rating ? Number(restaurant.rating).toFixed(1) : null,
    priceForTwo: restaurant.priceForTwo || null,
    deliveryTime: restaurant.deliveryTime || null,
    offer: restaurant.offer || null,
  };
}

function useToast() {
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return [toast, setToast];
}

function Navbar({
  location,
  onLocation,
  onSetLocation,
  search,
  onSearch,
  onAuth,
  user,
  onLogout,
  cartCount,
  onCart,
  onOrders,
  onHome,
  activePage,
}) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationDraft, setLocationDraft] = useState(location === "Set your location" ? "" : location);

  useEffect(() => {
    setLocationDraft(location === "Set your location" ? "" : location);
  }, [location]);

  const submitLocation = (event) => {
    event.preventDefault();
    if (!locationDraft.trim()) return;
    onSetLocation(locationDraft.trim());
    setLocationOpen(false);
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button className="wordmark" onClick={onHome}>
          zaika<span>.</span>
        </button>
        <div className="search-shell">
          <button className="location-select" onClick={() => setLocationOpen(!locationOpen)} aria-label="Choose delivery location">
            <MapPin size={20} />
            <span>{location || "Choose location"}</span>
            <ChevronDown size={16} />
          </button>
          {locationOpen && <div className="location-popover">
            <div className="location-popover-heading"><strong>Set delivery location</strong><button className="icon-button" onClick={() => setLocationOpen(false)} aria-label="Close location menu"><X size={16} /></button></div>
            <button className="detect-location" onClick={() => { onLocation(); setLocationOpen(false); }}><Compass size={17} /><span><strong>Use my current location</strong><small>Detect using GPS</small></span><ChevronRight size={15} /></button>
            <form onSubmit={submitLocation}><input value={locationDraft} onChange={(event) => setLocationDraft(event.target.value)} placeholder="Enter city or area" aria-label="Enter city or area" /><button type="submit">Set</button></form>
          </div>}
          <span className="search-divider" />
          <Search className="search-icon" size={20} />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Find a restaurant or cuisine"
            aria-label="Search restaurants"
          />
          {search && (
            <button className="icon-button clear-search" onClick={() => onSearch("")} aria-label="Clear search">
              <X size={17} />
            </button>
          )}
        </div>
        <nav className="top-actions">
          {user ? (
            <>
              <button className={`nav-link ${activePage === "orders" ? "nav-link-active" : ""}`} onClick={onOrders}>
                {user.role === "customer" ? "My orders" : "Workspace"}
              </button>
              <button className="profile-button" onClick={onLogout} title="Sign out" aria-label="Sign out">
                <UserRound size={18} />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <button className="nav-link" onClick={() => onAuth("login")}>Log in</button>
              <button className="nav-link" onClick={() => onAuth("signup")}>Sign up</button>
            </>
          )}
          <button className="cart-nav" onClick={onCart} aria-label={`Open cart, ${cartCount} items`}>
            <ShoppingBag size={19} />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>
        </nav>
      </div>
    </header>
  );
}

function MobileNav({ onHome, onOrders, onCart, cartCount, onProfile }) {
  return (
    <nav className="mobile-nav">
      <button onClick={onHome}><Compass size={20} /><span>Explore</span></button>
      <button onClick={onOrders}><Clock3 size={20} /><span>Orders</span></button>
      <button onClick={onCart} className="mobile-cart"><ShoppingBag size={20} /><span>Cart</span>{cartCount > 0 && <i>{cartCount}</i>}</button>
      <button onClick={onProfile}><UserRound size={20} /><span>Profile</span></button>
    </nav>
  );
}

function FilterBar({ filters, onFilter, onOpenFilters }) {
  return (
    <div className="filter-sticky">
      <div className="filter-row">
        <button className={`filter-pill ${filters.advanced ? "selected" : ""}`} onClick={onOpenFilters}>
          <SlidersHorizontal size={15} /> Filters
        </button>
        <button className={`filter-pill ${filters.rating ? "selected" : ""}`} onClick={() => onFilter("rating", !filters.rating)}>
          Rating: 4.0+
        </button>
        <button className={`filter-pill ${filters.veg ? "selected" : ""}`} onClick={() => onFilter("veg", !filters.veg)}>
          <span className="veg-indicator" /> Pure Veg
        </button>
        <button className="filter-pill" onClick={onOpenFilters}>Cuisines <ChevronDown size={14} /></button>
        <button className={`filter-pill ${filters.sort ? "selected" : ""}`} onClick={() => onFilter("sort", !filters.sort)}>
          <ArrowDownWideNarrow size={15} /> Sort: Rating
        </button>
      </div>
    </div>
  );
}

function CategoryRail({ selected, onSelect }) {
  return (
    <section className="rail-section category-section">
      <div className="section-heading">
        <div><h2>Inspiration for your first order</h2><p>A little something for every craving</p></div>
        <div className="rail-arrows"><button aria-label="Scroll categories left" onClick={() => document.getElementById("category-rail")?.scrollBy({ left: -320, behavior: "smooth" })}>‹</button><button aria-label="Scroll categories right" onClick={() => document.getElementById("category-rail")?.scrollBy({ left: 320, behavior: "smooth" })}>›</button></div>
      </div>
      <div className="category-rail" id="category-rail">
        {categories.map((category) => (
          <button key={category.name} className={`category-item ${selected === category.name ? "category-selected" : ""}`} onClick={() => onSelect(selected === category.name ? "" : category.name)}>
            <span className="category-image"><img src={imageUrl(category.image, 280)} alt="" loading="lazy" onError={handleImageError} /></span>
            <span>{category.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function BrandRail({ restaurants }) {
  if (!restaurants.length) return null;
  return (
    <section className="rail-section brand-section">
      <div className="section-heading">
        <div><h2>Top brands for you</h2><p>The names you love, delivered</p></div>
        <div className="rail-arrows"><button aria-label="Scroll brands left" onClick={() => document.getElementById("brand-rail")?.scrollBy({ left: -320, behavior: "smooth" })}>‹</button><button aria-label="Scroll brands right" onClick={() => document.getElementById("brand-rail")?.scrollBy({ left: 320, behavior: "smooth" })}>›</button></div>
      </div>
      <div className="brand-rail" id="brand-rail">
        {restaurants.slice(0, 6).map((restaurant) => (
          <button className="brand-item" key={restaurant.id} onClick={() => document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" })}>
            <span className="brand-image"><img src={imageUrl(restaurant.image, 260)} alt="" loading="lazy" onError={handleImageError} /><i>Nearby pick</i></span>
            <strong>{restaurant.name}</strong><small>{restaurant.deliveryTime ? `~${restaurant.deliveryTime} min` : "Order online"}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function RestaurantCard({ restaurant, onOpen, isFavorite, onFavorite }) {
  return (
    <article className="restaurant-card">
      <button className="restaurant-image-button" onClick={() => onOpen(restaurant)} aria-label={`View ${restaurant.name}`}>
        <img src={imageUrl(restaurant.image)} alt={`${restaurant.name} food`} loading="lazy" onError={handleImageError} />
        <span className="image-shade" />
        <span className="offer-ribbon"><Sparkles size={14} />{restaurant.offer || "Explore menu"}</span>
        <span className="delivery-time"><Clock3 size={13} />{restaurant.deliveryTime ? `~${restaurant.deliveryTime} min` : "Delivery"}</span>
      </button>
      <button className={`favorite-button ${isFavorite ? "favorited" : ""}`} onClick={() => onFavorite(restaurant.id)} aria-label={isFavorite ? "Remove from favourites" : "Add to favourites"}>
        <Heart size={17} fill={isFavorite ? "currentColor" : "none"} />
      </button>
      <button className="restaurant-info" onClick={() => onOpen(restaurant)}>
        <span className="restaurant-title-row"><strong>{restaurant.name}</strong><span className={`rating-badge ${restaurant.rating ? "" : "rating-new"}`}>{restaurant.rating ? <>{restaurant.rating}<Star size={11} fill="white" /></> : "NEW"}</span></span>
        <span className="restaurant-meta"><span>{restaurant.cuisine}</span><span>{restaurant.priceForTwo ? `${formatPrice(restaurant.priceForTwo)} for two` : "Menu pricing"}</span></span>
        <span className="restaurant-divider" />
        <span className="restaurant-foot"><ShieldCheck size={14} /> Local restaurant listing</span>
      </button>
    </article>
  );
}

function RestaurantSkeleton() {
  return <div className="restaurant-card skeleton-card"><div className="skeleton skeleton-image" /><div className="skeleton-lines"><i /><i /><i /></div></div>;
}

function EmptyState({ title, message, action, onAction }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><ShoppingBag size={30} /></span>
      <h3>{title}</h3><p>{message}</p>
      {action && <button className="button-primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

function FilterModal({ onClose, cuisines, selectedCuisine, onSelectCuisine }) {
  useDialog(true, '.filter-modal', onClose);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="filter-modal modal-panel" role="dialog" aria-modal="true" aria-label="Restaurant filters">
        <div className="modal-header"><h2>Filters</h2><button className="icon-button" onClick={onClose}><X size={20} /></button></div>
        <div className="filter-modal-body">
          <h3>Cuisines</h3>
          <div className="cuisine-options">
            {cuisines.map((cuisine) => <button key={cuisine} className={selectedCuisine === cuisine ? "chosen" : ""} onClick={() => onSelectCuisine(selectedCuisine === cuisine ? "" : cuisine)}>{cuisine}{selectedCuisine === cuisine && <Check size={15} />}</button>)}
          </div>
          <p className="filter-note">Choose a cuisine to find your next favourite kitchen.</p>
        </div>
        <div className="modal-footer"><button className="button-quiet" onClick={() => onSelectCuisine("")}>Clear all</button><button className="button-primary" onClick={onClose}>Show restaurants</button></div>
      </section>
    </div>
  );
}

function RestaurantDetail({ restaurant, onBack, onAdd, cart, onCart }) {
  const [restaurantDetail, setRestaurantDetail] = useState(restaurant);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([api.restaurant(restaurant.id), api.foods(restaurant.id)])
      .then(([restaurantResult, foodsResult]) => {
        if (!active) return;
        const detail = restaurantResult.restaurant || restaurantResult;
        setFoods(foodsResult.foods || []);
        if (detail && (detail.name || detail.address)) setRestaurantDetail((current) => ({ ...current, ...detail }));
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [restaurant]);

  const filteredFoods = foods.filter((food) => {
    const matchesText = `${food.name} ${food.description || ""}`.toLowerCase().includes(menuSearch.toLowerCase());
    const isVeg = food.isVeg ?? food.veg ?? !/chicken|mutton|fish|prawn|egg|meat/i.test(food.name);
    return matchesText && (!vegOnly || isVeg);
  });
  const categoriesInMenu = [...new Set(filteredFoods.map((food) => food.category || "Menu"))];

  return (
    <main className="page-container detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Back to restaurants</button>
      <div className="detail-gallery">
        <div className="gallery-main"><img src={imageUrl(restaurantDetail.image, 1100)} alt={`${restaurantDetail.name} restaurant`} onError={handleImageError} /><span className="gallery-caption"><Sparkles size={14} /> A local favourite</span></div>
        <div className="gallery-side"><img src={imageUrl("photo-1517248135467-4c7edcad34c4", 600)} alt="Restaurant dining area" onError={handleImageError} /><img src={imageUrl("photo-1414235077428-338989a2e8c0", 600)} alt="Freshly served meal" onError={handleImageError} /></div>
      </div>
      <div className="detail-summary">
        <div><h1>{restaurantDetail.name}</h1><p>{restaurantDetail.cuisine}</p><p className="detail-address"><MapPin size={15} />{restaurantDetail.address || "Restaurant near you"}</p><span className="open-badge"><span /> Restaurant profile</span></div>
        <div className="detail-rating"><strong>{restaurantDetail.rating ? <>{restaurantDetail.rating} <Star size={14} fill="white" /></> : "NEW"}</strong><span>{restaurantDetail.rating ? "Delivery rating" : "No ratings yet"}</span></div>
      </div>
      <div className="detail-highlights"><span><Bike size={18} /> {restaurantDetail.deliveryTime ? `~${restaurantDetail.deliveryTime} min delivery` : "Delivery available"}</span><span><BadgePercent size={18} /> {restaurantDetail.offer || "Ask about today's offers"}</span><span><ShieldCheck size={18} /> Restaurant listing</span></div>
      <div className="menu-heading"><div><span className="eyebrow">MADE WITH CARE</span><h2>Order online</h2></div><button className="cart-summary-button" onClick={onCart}><ShoppingBag size={17} /> View cart{cart.count > 0 && <b>{cart.count}</b>}</button></div>
      <div className="menu-layout">
        <aside className="menu-sidebar"><strong>MENU</strong>{(categoriesInMenu.length ? categoriesInMenu : ["Recommended"]).map((category, index) => <a href={`#menu-${index}`} key={category} className={index === 0 ? "menu-category-active" : ""}>{category}<ChevronRight size={14} /></a>)}</aside>
        <section className="menu-content">
          <div className="menu-toolbar">
            <label className="menu-search"><Search size={17} /><input placeholder="Search within menu" value={menuSearch} onChange={(event) => setMenuSearch(event.target.value)} /><kbd>⌘ K</kbd></label>
            <button className={`veg-toggle ${vegOnly ? "on" : ""}`} onClick={() => setVegOnly(!vegOnly)}><span className="veg-indicator" /> Veg only</button>
          </div>
          {loading && <><div className="menu-skeleton" /><div className="menu-skeleton" /></>}
          {!loading && error && <div className="inline-error"><p>{error}</p><button className="button-quiet" onClick={() => window.location.reload()}>Retry</button></div>}
          {!loading && !error && foods.length === 0 && <EmptyState title="Menu coming soon" message="This restaurant has not added any dishes yet. Check back a little later." />}
          {!loading && !error && foods.length > 0 && filteredFoods.length === 0 && <EmptyState title="No dishes found" message="Try another search or turn off the veg-only filter." />}
          {!loading && !error && categoriesInMenu.map((category, index) => (
            <div className="menu-category" id={`menu-${index}`} key={category}>
              <h3>{category} <small>({filteredFoods.filter((food) => (food.category || "Menu") === category).length})</small></h3>
              {filteredFoods.filter((food) => (food.category || "Menu") === category).map((food) => {
                const itemId = food._id || food.id;
                const count = cart.items[itemId]?.quantity || 0;
                const isVeg = food.isVeg ?? food.veg ?? !/chicken|mutton|fish|prawn|egg|meat/i.test(food.name);
                return <MenuItemCard key={itemId} food={food} isVeg={isVeg} count={count} onAdd={() => onAdd(food, restaurantDetail)} />;
              })}
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

function MenuItemCard({ food, isVeg, count, onAdd }) {
  return (
    <article className="menu-item-card">
      <div className="food-type-icon"><span className={isVeg ? "veg-dot" : "nonveg-dot"}><i /></span></div>
      <div className="food-copy"><h4>{food.name}</h4><strong>{formatPrice(food.price)}</strong><p>{food.description || "Freshly prepared with carefully selected ingredients."}</p>{food.isBestseller && <span className="bestseller"><Flame size={13} /> Bestseller</span>}</div>
      <div className="food-action"><img src={food.image ? imageUrl(food.image, 260) : imageUrl("photo-1546069901-ba9599a7e63c", 260)} alt="" loading="lazy" onError={handleImageError} /><button className={`add-button ${count ? "added" : ""}`} disabled={food.available === false} onClick={onAdd}>{food.available === false ? "SOLD OUT" : count ? <>{count} <Plus size={13} /></> : "ADD"}</button><small>{count ? "Add another" : "Add item"}</small></div>
    </article>
  );
}

function CartDrawer({ busy, open, onClose, cart, onQuantity, onClear, onCheckout, address, onAddress, onApplyCoupon, coupon }) {
  useDialog(open, '.cart-drawer', onClose);
  const [couponInput, setCouponInput] = useState("");
  const subtotal = Object.values(cart.items).reduce((sum, item) => sum + Number(item.food.price) * item.quantity, 0);
  const delivery = cart.count ? (subtotal >= 499 ? 0 : 35) : 0;
  const taxes = subtotal * 0.05;
  const discount = coupon ? subtotal * 0.1 : 0;
  const total = subtotal + delivery + taxes - discount;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("drawer-open");
    return () => { window.removeEventListener("keydown", onKey); document.body.classList.remove("drawer-open"); };
  }, [open, onClose]);
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your cart">
        <div className="drawer-head"><div><span className="eyebrow">YOUR ORDER</span><h2>My cart <small>({cart.count} items)</small></h2></div><button className="icon-button" onClick={onClose}><X size={21} /></button></div>
        <div className="drawer-scroll">
          {cart.count === 0 ? <EmptyState title="Your cart is waiting" message="Add something delicious from a restaurant to get started." action="Explore restaurants" onAction={onClose} /> : <>
            <div className="cart-restaurant"><span className="cart-restaurant-icon"><ShoppingBag size={16} /></span><div><strong>{cart.restaurantName}</strong><small>Delivery · {cart.deliveryTime} min</small></div><button className="text-button" onClick={onClear}><Trash2 size={15} /> Clear</button></div>
            <div className="cart-items">{Object.values(cart.items).map(({ food, quantity }) => {
              const isVeg = food.isVeg ?? food.veg ?? !/chicken|mutton|fish|prawn|egg|meat/i.test(food.name);
              return <div className="cart-item" key={food._id || food.id}><span className={`veg-dot cart-veg ${isVeg ? "" : "nonveg-dot"}`}><i /></span><div className="cart-item-copy"><strong>{food.name}</strong><small>{formatPrice(food.price)} each</small></div><div className="quantity-stepper"><button onClick={() => onQuantity(food, quantity - 1)} aria-label="Decrease quantity"><Minus size={13} /></button><b>{quantity}</b><button onClick={() => onQuantity(food, quantity + 1)} aria-label="Increase quantity"><Plus size={13} /></button></div><strong className="cart-line-price">{formatPrice(Number(food.price) * quantity)}</strong></div>;
            })}</div>
            <p className="notice">Cash on delivery · Pay your rider when your food arrives.</p>
            <div className="coupon-box"><div><BadgePercent size={18} /><span><strong>Save more with a coupon</strong><small>Try your luck with ZAIKA10</small></span></div><div className="coupon-entry"><input placeholder="Enter code" value={couponInput} onChange={(event) => setCouponInput(event.target.value.toUpperCase())} /><button onClick={() => onApplyCoupon(couponInput)}>APPLY</button></div>{coupon && <p className="coupon-success"><Check size={14} /> {coupon} applied · 10% off</p>}</div>
            <label className="address-field"><span><MapPin size={16} /> Deliver to</span><input value={address} onChange={(event) => onAddress(event.target.value)} placeholder="Enter your delivery address" required /></label>
            <div className="bill-box"><h3>Bill details</h3><p><span>Item total</span><span>{formatPrice(subtotal)}</span></p><p><span>Delivery fee</span><span>{delivery ? formatPrice(delivery) : <em>FREE</em>}</span></p><p><span>Taxes & restaurant charges</span><span>{formatPrice(taxes)}</span></p>{discount > 0 && <p className="discount-line"><span>Coupon discount</span><span>-{formatPrice(discount)}</span></p>}<div className="bill-total"><strong>Grand total</strong><strong>{formatPrice(total)}</strong></div></div>
          </>}
        </div>
        {cart.count > 0 && <div className="drawer-checkout"><div><small>To pay</small><strong>{formatPrice(total)}</strong></div><button className="button-primary" disabled={busy} onClick={() => onCheckout(address)}>{busy ? "Placing order…" : "Place order · COD"}</button></div>}
      </aside>
    </div>
  );
}

function AuthModal({ mode, onClose, onModeChange, onSubmit, loading }) {
  useDialog(Boolean(mode), '.auth-modal', onClose);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "customer" });
  const [error, setError] = useState("");
  if (!mode) return null;
  const isSignup = mode === "signup";
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try { await onSubmit(form, mode); }
    catch (requestError) { setError(requestError.message); }
  };
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal modal-panel" role="dialog" aria-modal="true" aria-label="Sign in to Zaika">
        <div className="modal-header"><div><span className="eyebrow">GOOD FOOD, GOOD MOOD</span><h2>{isSignup ? "Create an account" : "Welcome back"}</h2></div><button className="icon-button" onClick={onClose}><X size={20} /></button></div>
        <p className="auth-subtitle">{isSignup ? "Join us to save your favourites and track your orders." : "One sign-in for customers, restaurant partners, riders and admins."}</p>
        <form onSubmit={submit}>
          {isSignup && <label>Your name<input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Alex Morgan" required /></label>}
          {isSignup && <label>I'm here to<select value={form.role} onChange={event => setForm({...form, role:event.target.value})}><option value="customer">Order delicious food</option><option value="restaurant">Manage a restaurant</option><option value="rider">Deliver with Zaika</option></select></label>}
          <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={10} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 10 characters" required /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="button-primary auth-submit" disabled={loading}>{loading ? "Please wait…" : isSignup ? "Create account" : "Log in"}<ChevronRight size={17} /></button>
        </form>
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Zaika?"} <button onClick={() => onModeChange(isSignup ? "login" : "signup")}>{isSignup ? "Log in" : "Create account"}</button></p>
        <small className="auth-legal">Restaurant and delivery partner accounts require approval before taking orders.</small>
      </section>
    </div>
  );
}

function Toast({ message }) {
  return <div className="toast"><Check size={16} />{message}</div>;
}


export { Navbar, MobileNav, FilterBar, CategoryRail, RestaurantSkeleton, RestaurantCard, RestaurantDetail, EmptyState, CartDrawer, AuthModal, FilterModal, Toast, normalizeRestaurant, useToast };
