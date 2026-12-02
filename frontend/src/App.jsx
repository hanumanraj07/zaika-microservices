import { useCallback, useEffect, useMemo, useState } from "react";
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
import { api } from "./api.js";

const categories = [
  { name: "Biryani", image: "photo-1563379091339-03246963d51a" },
  { name: "Pizza", image: "photo-1579751626657-72bc17010498" },
  { name: "Burger", image: "photo-1568901346375-23c9450c58cd" },
  { name: "Thali", image: "photo-1546833999-b9f581a1996d" },
  { name: "North Indian", image: "photo-1585937421612-70a008356fbe" },
  { name: "Rolls", image: "photo-1626700051175-6818013e1d4f" },
  { name: "Dosa", image: "photo-1589301760014-d929f3979dbc" },
  { name: "Desserts", image: "photo-1551024506-0bccd828d307" },
];

const imageUrl = (id, width = 720) =>
  /^https?:\/\//i.test(id)
    ? id
    : `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

function handleImageError(event) {
  const image = event.currentTarget;
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8e9dc"/><stop offset="1" stop-color="#f3c7b9"/></linearGradient></defs><rect width="720" height="480" fill="url(#bg)"/><circle cx="360" cy="250" r="155" fill="#fff" opacity=".72"/><circle cx="360" cy="250" r="126" fill="#faf6ef"/><text x="360" y="286" text-anchor="middle" font-size="108">🍜</text><text x="360" y="420" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#895f56">Freshly made, just for you</text></svg>`;
  image.onerror = null;
  image.src = `data:image/svg+xml,${encodeURIComponent(artwork)}`;
}

const fallbackImages = [
  "photo-1517248135467-4c7edcad34c4",
  "photo-1555396273-367ea4eb4db5",
  "photo-1514933651103-005eec06c04b",
  "photo-1552566626-52f8b828add9",
];

function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function normalizeRestaurant(restaurant, index) {
  return {
    ...restaurant,
    id: restaurant._id || restaurant.id,
    image: restaurant.image || restaurant.coverImage || fallbackImages[index % fallbackImages.length],
    cuisine: Array.isArray(restaurant.cuisine || restaurant.cuisines)
      ? (restaurant.cuisine || restaurant.cuisines).join(" • ")
      : restaurant.cuisine || restaurant.cuisines || "Restaurant",
    rating: restaurant.rating || null,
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
        <button className="wordmark" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          zomato<span>.</span>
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
            placeholder="Search for restaurant, cuisine or a dish"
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
                My orders
              </button>
              <button className="profile-button" onClick={onLogout} title={`Signed in as ${user.email}`}>
                <UserRound size={18} />
                <span>{user.name || user.email?.split("@")[0]}</span>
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

function OrderTabs({ active, onChange }) {
  return (
    <div className="order-tabs-wrap">
      <div className="order-tabs">
        {[
          { id: "delivery", title: "Delivery", subtitle: "Order in", icon: <Bike size={30} /> },
          { id: "dining", title: "Dining Out", subtitle: "Eat out", icon: <span className="dining-icon">♨</span> },
          { id: "nightlife", title: "Nightlife", subtitle: "Have a good time", icon: <span className="nightlife-icon">◒</span> },
        ].map((tab) => (
          <button key={tab.id} className={`order-tab ${active === tab.id ? "active" : ""}`} onClick={() => onChange(tab.id)}>
            <span className="order-tab-icon">{tab.icon}</span>
            <span><strong>{tab.title}</strong><small>{tab.subtitle}</small></span>
          </button>
        ))}
      </div>
    </div>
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
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="filter-modal modal-panel">
        <div className="modal-header"><h2>Filters</h2><button className="icon-button" onClick={onClose}><X size={20} /></button></div>
        <div className="filter-modal-body">
          <h3>Cuisines</h3>
          <div className="cuisine-options">
            {cuisines.map((cuisine) => <button key={cuisine} className={selectedCuisine === cuisine ? "chosen" : ""} onClick={() => onSelectCuisine(selectedCuisine === cuisine ? "" : cuisine)}>{cuisine}{selectedCuisine === cuisine && <Check size={15} />}</button>)}
          </div>
          <p className="filter-note">Filters are applied to the restaurants currently returned by your API.</p>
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
      <div className="food-action"><img src={food.image ? imageUrl(food.image, 260) : imageUrl("photo-1546069901-ba9599a7e63c", 260)} alt="" loading="lazy" onError={handleImageError} /><button className={`add-button ${count ? "added" : ""}`} onClick={onAdd}>{count ? <><Minus size={13} /> {count} <Plus size={13} /></> : "ADD"}</button><small>{count ? "Customisable" : "Add item"}</small></div>
    </article>
  );
}

function CartDrawer({ open, onClose, cart, onQuantity, onClear, onCheckout, address, onAddress, onApplyCoupon, coupon }) {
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
      <aside className="cart-drawer">
        <div className="drawer-head"><div><span className="eyebrow">YOUR ORDER</span><h2>My cart <small>({cart.count} items)</small></h2></div><button className="icon-button" onClick={onClose}><X size={21} /></button></div>
        <div className="drawer-scroll">
          {cart.count === 0 ? <EmptyState title="Your cart is waiting" message="Add something delicious from a restaurant to get started." action="Explore restaurants" onAction={onClose} /> : <>
            <div className="cart-restaurant"><span className="cart-restaurant-icon"><ShoppingBag size={16} /></span><div><strong>{cart.restaurantName}</strong><small>Delivery · {cart.deliveryTime} min</small></div><button className="text-button" onClick={onClear}><Trash2 size={15} /> Clear</button></div>
            <div className="cart-items">{Object.values(cart.items).map(({ food, quantity }) => {
              const isVeg = food.isVeg ?? food.veg ?? !/chicken|mutton|fish|prawn|egg|meat/i.test(food.name);
              return <div className="cart-item" key={food._id || food.id}><span className={`veg-dot cart-veg ${isVeg ? "" : "nonveg-dot"}`}><i /></span><div className="cart-item-copy"><strong>{food.name}</strong><small>{formatPrice(food.price)} each</small></div><div className="quantity-stepper"><button onClick={() => onQuantity(food, quantity - 1)} aria-label="Decrease quantity"><Minus size={13} /></button><b>{quantity}</b><button onClick={() => onQuantity(food, quantity + 1)} aria-label="Increase quantity"><Plus size={13} /></button></div><strong className="cart-line-price">{formatPrice(Number(food.price) * quantity)}</strong></div>;
            })}</div>
            <label className="instructions-field"><span>Cooking instructions</span><textarea rows="2" placeholder="Add a note for the kitchen (optional)" /></label>
            <div className="coupon-box"><div><BadgePercent size={18} /><span><strong>Save more with a coupon</strong><small>Try your luck with ZOMATO10</small></span></div><div className="coupon-entry"><input placeholder="Enter code" value={couponInput} onChange={(event) => setCouponInput(event.target.value.toUpperCase())} /><button onClick={() => onApplyCoupon(couponInput)}>APPLY</button></div>{coupon && <p className="coupon-success"><Check size={14} /> {coupon} applied · 10% off</p>}</div>
            <label className="address-field"><span><MapPin size={16} /> Deliver to</span><input value={address} onChange={(event) => onAddress(event.target.value)} placeholder="Enter your delivery address" required /></label>
            <div className="bill-box"><h3>Bill details</h3><p><span>Item total</span><span>{formatPrice(subtotal)}</span></p><p><span>Delivery fee</span><span>{delivery ? formatPrice(delivery) : <em>FREE</em>}</span></p><p><span>Taxes & restaurant charges</span><span>{formatPrice(taxes)}</span></p>{discount > 0 && <p className="discount-line"><span>Coupon discount</span><span>-{formatPrice(discount)}</span></p>}<div className="bill-total"><strong>Grand total</strong><strong>{formatPrice(total)}</strong></div></div>
          </>}
        </div>
        {cart.count > 0 && <div className="drawer-checkout"><div><small>To pay</small><strong>{formatPrice(total)}</strong></div><button className="button-primary" onClick={() => onCheckout(address)}>Place order <ChevronRight size={18} /></button></div>}
      </aside>
    </div>
  );
}

function AuthModal({ mode, onClose, onModeChange, onSubmit, loading }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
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
      <section className="auth-modal modal-panel">
        <div className="modal-header"><div><span className="eyebrow">GOOD FOOD, GOOD MOOD</span><h2>{isSignup ? "Create an account" : "Welcome back"}</h2></div><button className="icon-button" onClick={onClose}><X size={20} /></button></div>
        <p className="auth-subtitle">{isSignup ? "Join us to save your favourites and track your orders." : "Log in to continue your delicious journey."}</p>
        <form onSubmit={submit}>
          {isSignup && <label>Your name<input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Alex Morgan" required /></label>}
          <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={6} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 6 characters" required /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="button-primary auth-submit" disabled={loading}>{loading ? "Please wait…" : isSignup ? "Create account" : "Log in"}<ChevronRight size={17} /></button>
        </form>
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Zomato?"} <button onClick={() => onModeChange(isSignup ? "login" : "signup")}>{isSignup ? "Log in" : "Create account"}</button></p>
        <small className="auth-legal">By continuing, you agree to our Terms of Service and Privacy Policy.</small>
      </section>
    </div>
  );
}

function OrdersPage({ orders, restaurants, loading, error, onRetry, onBrowse }) {
  const stages = ["PLACED", "PREPARING", "OUT FOR DELIVERY", "DELIVERED"];
  return (
    <main className="page-container orders-page">
      <div className="orders-title"><div><span className="eyebrow">YOUR FOOD JOURNEY</span><h1>My orders</h1><p>All your recent cravings, in one place.</p></div><span className="order-art"><ShoppingBag size={32} /></span></div>
      {loading && <div className="order-loading"><div /><div /><div /></div>}
      {!loading && error && <EmptyState title="Couldn't load orders" message={error} action="Try again" onAction={onRetry} />}
      {!loading && !error && orders.length === 0 && <EmptyState title="No orders yet" message="Your next favourite meal is only a few taps away." action="Explore restaurants" onAction={onBrowse} />}
      {!loading && !error && orders.map((order) => {
        const status = (order.status || "PLACED").toUpperCase();
        const stage = stages.indexOf(status);
        const items = Array.isArray(order.items) ? order.items : [];
        const restaurantId = order.restaurant_id || order.restaurantId;
        const restaurantName = order.restaurant_name || restaurants.find((restaurant) => restaurant.id === restaurantId)?.name || "Your restaurant";
        const orderAddress = order.delivery_address || order.deliveryAddress;
        const orderTotal = order.total_amount ?? order.totalAmount;
        return <article className="order-card" key={order.id}><div className="order-card-top"><div><span className="order-label">ORDER #{order.id}</span><h3>{restaurantName}</h3><p>{new Date(order.created_at || order.createdAt).toLocaleString()}</p></div><span className={`order-status ${status === "CANCELLED" ? "cancelled" : ""}`}><i />{status.replaceAll("_", " ")}</span></div><div className="order-items-summary">{items.map((item, index) => <span key={`${item.foodId || item.name}-${index}`}>{item.quantity || 1} × {item.name || "Menu item"}</span>)}</div><div className="order-card-bottom"><span>Delivering to <strong>{orderAddress || "Your address"}</strong></span><strong>{formatPrice(orderTotal)}</strong></div>{status === "CANCELLED" ? <div className="order-cancel-note">This order was cancelled.</div> : <div className="order-timeline">{stages.map((label, index) => <div className={`timeline-stage ${index <= Math.max(stage, 0) ? "complete" : ""}`} key={label}><span>{index <= stage ? <Check size={12} /> : index + 1}</span><small>{label}</small></div>)}</div>}<p className="tracking-note">Order updates reflect the status provided by the restaurant service.</p></article>;
      })}
    </main>
  );
}

function Toast({ message }) {
  return <div className="toast"><Check size={16} />{message}</div>;
}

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
      const saved = JSON.parse(localStorage.getItem("zomato_cart") || "null");
      if (saved && saved.items && typeof saved.items === "object") {
        return { restaurantId: "", restaurantName: "", deliveryTime: 30, ...saved };
      }
    } catch {
      localStorage.removeItem("zomato_cart");
    }
    return { restaurantId: "", restaurantName: "", deliveryTime: 30, items: {} };
  });
  const [authMode, setAuthMode] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem("zomato_token") || "");
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("zomato_user") || "null"); } catch { return null; }
  });
  const [activePage, setActivePage] = useState("home");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [location, setLocation] = useState(() => localStorage.getItem("zomato_location") || "");
  const [deliveryAddress, setDeliveryAddress] = useState(() => localStorage.getItem("zomato_address") || "");
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("zomato_favorites") || "[]"); } catch { return []; }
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
  useEffect(() => { localStorage.setItem("zomato_favorites", JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem("zomato_cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (deliveryAddress) localStorage.setItem("zomato_address", deliveryAddress);
  }, [deliveryAddress]);

  const filteredRestaurants = useMemo(() => {
    let list = [...restaurants];
    if (search.trim()) list = list.filter((restaurant) => `${restaurant.name} ${restaurant.cuisine} ${restaurant.address}`.toLowerCase().includes(search.trim().toLowerCase()));
    if (selectedCategory) list = list.filter((restaurant) => `${restaurant.name} ${restaurant.cuisine}`.toLowerCase().includes(selectedCategory.toLowerCase()));
    if (selectedCuisine) list = list.filter((restaurant) => `${restaurant.cuisine} ${restaurant.name}`.toLowerCase().includes(selectedCuisine.toLowerCase()));
    if (filters.rating) list = list.filter((restaurant) => Number(restaurant.rating) >= 4);
    if (filters.veg) list = list.filter((restaurant) => restaurant.isPureVeg || /veg|vegetarian/i.test(restaurant.cuisine));
    if (filters.sort) list.sort((a, b) => Number(b.rating) - Number(a.rating));
    return list;
  }, [restaurants, search, selectedCategory, selectedCuisine, filters]);
  const cuisines = useMemo(() => [...new Set(restaurants.flatMap((restaurant) => restaurant.cuisine.split(/[•,]/).map((item) => item.trim())).filter(Boolean))].slice(0, 12), [restaurants]);
  const cartCount = Object.values(cart.items).reduce((sum, item) => sum + item.quantity, 0);
  const cartData = { ...cart, count: cartCount };

  const setAuthState = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    localStorage.setItem("zomato_token", nextToken);
    localStorage.setItem("zomato_user", JSON.stringify(nextUser));
  };

  const submitAuth = async (form, mode) => {
    setAuthLoading(true);
    try {
      if (mode === "signup") {
        await api.register({ name: form.name, email: form.email, password: form.password });
      }
      const result = await api.login({ email: form.email, password: form.password });
      setAuthState(result.token, result.user || { name: form.name || form.email.split("@")[0], email: form.email });
      setAuthMode("");
      setToast(mode === "signup" ? "Your account is ready!" : "Welcome back!");
    } finally { setAuthLoading(false); }
  };

  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const addToCart = (food, restaurant) => {
    const id = food._id || food.id;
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
    if (!token) { setAuthMode("login"); return; }
    setActivePage("orders");
    setDetailRestaurant(null);
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const result = await api.orders(token);
      setOrders(result.orders || []);
    } catch (requestError) { setOrdersError(requestError.message); }
    finally { setOrdersLoading(false); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refreshOrders = () => { setOrdersError(""); setOrdersLoading(true); api.orders(token).then((result) => setOrders(result.orders || [])).catch((error) => setOrdersError(error.message)).finally(() => setOrdersLoading(false)); };

  const placeOrder = async (address) => {
    if (!token) { setAuthMode("login"); return; }
    if (!address.trim()) { setToast("Please add a delivery address first."); return; }
    if (!cartCount) return;
    const subtotal = Object.values(cart.items).reduce((sum, item) => sum + Number(item.food.price) * item.quantity, 0);
    const totalAmount = subtotal + (subtotal >= 499 ? 0 : 35) + subtotal * 0.05 - (coupon ? subtotal * 0.1 : 0);
    const items = Object.values(cart.items).map(({ food, quantity }) => ({
      foodId: food._id || food.id,
      name: food.name,
      price: Number(food.price),
      quantity,
    }));
    try {
      await api.createOrder({ restaurantId: cart.restaurantId, items, totalAmount, deliveryAddress: address.trim() }, token);
      setDeliveryAddress(address.trim());
      localStorage.setItem("zomato_address", address.trim());
      setCart({ restaurantId: "", restaurantName: "", deliveryTime: 30, items: {} });
      setCoupon("");
      setCartOpen(false);
      setToast("Order placed successfully!");
      await openOrders();
    } catch (requestError) { setToast(requestError.message); }
  };

  const applyCoupon = (value) => {
    if (value.trim().toUpperCase() === "ZOMATO10") { setCoupon("ZOMATO10"); setToast("Coupon applied: 10% off"); }
    else { setCoupon(""); setToast("That coupon code isn't valid."); }
  };

  const locateUser = () => {
    if (!navigator.geolocation) { setToast("Location detection isn't available in this browser."); return; }
    setToast("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const value = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
        setLocation(value);
        localStorage.setItem("zomato_location", value);
        setToast("Location detected. Add your full delivery address in the cart.");
      },
      () => setToast("Location permission was denied. You can still enter your address in the cart."),
      { timeout: 10000 },
    );
  };

  const changeOrderType = (type) => {
    setOrderType(type);
    if (type !== "delivery") setToast(`${type === "dining" ? "Dining out" : "Nightlife"} discovery is coming soon.`);
  };

  return (
    <>
      <Navbar
        location={location || "Set your location"}
        onLocation={locateUser}
        onSetLocation={(value) => { setLocation(value); localStorage.setItem("zomato_location", value); }}
        search={search}
        onSearch={setSearch}
        onAuth={setAuthMode}
        user={user}
        onLogout={() => { localStorage.removeItem("zomato_token"); localStorage.removeItem("zomato_user"); setToken(""); setUser(null); setToast("You have been logged out."); }}
        cartCount={cartCount}
        onCart={() => setCartOpen(true)}
        onOrders={openOrders}
        activePage={activePage}
      />

      {detailRestaurant ? (
        <RestaurantDetail restaurant={detailRestaurant} onBack={() => setDetailRestaurant(null)} onAdd={addToCart} cart={cartData} onCart={() => setCartOpen(true)} />
      ) : activePage === "orders" ? (
        <OrdersPage orders={orders} restaurants={restaurants} loading={ordersLoading} error={ordersError} onRetry={refreshOrders} onBrowse={() => { setActivePage("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      ) : (
        <>
          <OrderTabs active={orderType} onChange={changeOrderType} />
          <FilterBar filters={{ ...filters, advanced: Boolean(selectedCuisine) }} onFilter={(key, value) => setFilters((current) => ({ ...current, [key]: value }))} onOpenFilters={() => setFilterOpen(true)} />
          <main className="page-container home-page">
            <CategoryRail selected={selectedCategory} onSelect={setSelectedCategory} />
            <BrandRail restaurants={restaurants} />
            <section className="restaurant-section" id="restaurants">
              <div className="section-heading restaurant-section-heading"><div><span className="eyebrow">CURATED FOR YOUR CRAVINGS</span><h2>{search ? `Results for “${search}”` : selectedCategory ? `${selectedCategory} around you` : "Delivery Restaurants in your neighbourhood"}</h2><p>Good food, just around the corner.</p></div><span className="nearby-badge"><MapPin size={14} /> {location ? "Near your location" : "Discover nearby"}</span></div>
              {loading ? <div className="restaurant-grid">{Array.from({ length: 6 }, (_, index) => <RestaurantSkeleton key={index} />)}</div> : loadError ? <EmptyState title="Restaurants couldn't load" message={`${loadError}. Make sure the API Gateway is running at ${import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api"}.`} action="Try again" onAction={loadRestaurants} /> : filteredRestaurants.length === 0 ? <EmptyState title={restaurants.length ? "No restaurants match" : "No restaurants yet"} message={restaurants.length ? "Try a different search or clear some filters." : "Your restaurant service has no listings yet. Create a restaurant through the API and refresh."} action={restaurants.length ? "Clear filters" : "Refresh"} onAction={() => { setSearch(""); setSelectedCategory(""); setSelectedCuisine(""); setFilters({ rating: false, veg: false, sort: false }); if (!restaurants.length) loadRestaurants(); }} /> : <div className="restaurant-grid">{filteredRestaurants.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} onOpen={(value) => { setDetailRestaurant(value); setActivePage("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} isFavorite={favorites.includes(restaurant.id)} onFavorite={toggleFavorite} />)}</div>}
            </section>
            <section className="service-note"><span className="service-note-icon"><ShieldCheck size={19} /></span><div><strong>Made for good food days</strong><p>Discover local spots, browse menus, and get your favourites delivered.</p></div><ChevronRight size={18} /></section>
          </main>
        </>
      )}

      <footer className="site-footer"><div className="footer-inner"><span className="footer-wordmark">zomato<span>.</span></span><p>Discover good food. Support your neighbourhood.</p><small>© 2026 Zomato-inspired food discovery · Built for your local restaurants</small></div></footer>
      <MobileNav onHome={() => { setDetailRestaurant(null); setActivePage("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} onOrders={openOrders} onCart={() => setCartOpen(true)} cartCount={cartCount} onProfile={() => user ? openOrders() : setAuthMode("login")} />

      <CartDrawer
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
