import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import ProductImage from './ProductImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import useOverlayClass from '../hooks/useOverlayClass';
import './Navbar.css';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const {
    products,
    cartCount,
    wishlist,
    setMiniCartOpen,
    darkSections,
    setDarkSections,
  } = useStore();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useOverlayClass('nav-drawer', mobileOpen);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [wishPulse, setWishPulse] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOpenSearch = () => setSearchOpen(true);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setSearchOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('pfh:open-search', onOpenSearch);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pfh:open-search', onOpenSearch);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (cartCount === 0) return;
    setCartPulse(true);
    const t = setTimeout(() => setCartPulse(false), 450);
    return () => clearTimeout(t);
  }, [cartCount]);

  useEffect(() => {
    if (wishlist.length === 0) return;
    setWishPulse(true);
    const t = setTimeout(() => setWishPulse(false), 450);
    return () => clearTimeout(t);
  }, [wishlist.length]);

  const instantSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        `${p.name} ${p.brand} ${p.category} ${p.subcategory}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, searchText]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navItems = [
    { to: '/', label: 'Home', icon: 'Home', end: true },
    { to: '/shop', label: 'Shop', icon: 'Store' },
    { to: '/shop?category=Protein', label: 'Supplements', icon: 'FlaskConical' },
    { to: '/shop?category=Clothing', label: 'Gym Clothing', icon: 'Shirt' },
    { to: '/shop?category=Equipment', label: 'Equipment', icon: 'Dumbbell' },
    { to: '/#brands', label: 'Brands', icon: 'BadgeCheck' },
    { to: '/#offers', label: 'Offers', icon: 'Percent' },
  ];

  return (
    <header className={`navbar-wrap ${scrolled ? 'shrunk' : ''}`}>
      <nav className="navbar-inner container" aria-label="Main navigation">
        {/* Custom SVG Logo Mark */}
        <Link
          to="/"
          className="navbar-logo"
          onClick={() => setMobileOpen(false)}
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="logo-svg"
          >
            <defs>
              <linearGradient id="pfLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f5b942" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="#09090d" stroke="url(#pfLogoGrad)" strokeWidth="2.5" />
            <rect x="10" y="21" width="8" height="22" rx="3" fill="url(#pfLogoGrad)" />
            <rect x="46" y="21" width="8" height="22" rx="3" fill="url(#pfLogoGrad)" />
            <rect x="18" y="28" width="28" height="8" rx="3" fill="#ffffff" />
            <polygon
              points="35,12 24,33 32,33 29,52 40,30 32,30"
              fill="#06e5ff"
              stroke="#09090d"
              strokeWidth="1.5"
            />
          </svg>
          <div className="logo-copy">
            <strong>PRO-FIT HUB</strong>
            <span>UPGRADE PERFORMANCE</span>
          </div>
        </Link>

        {/* Desktop Links + Mobile/Tablet Drawer */}
        {mobileOpen && (
          <div
            className="nav-drawer-backdrop"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <div className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
          <div className="nav-drawer-head">
            <strong>NAVIGATION</strong>
            <button
              type="button"
              className="nav-drawer-close"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
            >
              <Icon name="X" size={20} tone="white" />
            </button>
          </div>

          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className="nav-link-item"
              onClick={() => setMobileOpen(false)}
            >
              <Icon name={item.icon} size={16} tone="purple" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="nav-drawer-extras">
            <Link
              to="/profile?tab=wishlist"
              className="nav-link-item"
              onClick={() => setMobileOpen(false)}
            >
              <Icon name="Heart" size={16} tone="sale" />
              <span>Wishlist ({wishlist.length})</span>
            </Link>

            {currentUser ? (
              <>
                <Link
                  to="/profile"
                  className="nav-link-item"
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon name="User" size={16} tone="cyan" />
                  <span>{currentUser.name}</span>
                </Link>
                {currentUser.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="nav-link-item"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon name="LayoutDashboard" size={16} tone="gold" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}
                <button
                  type="button"
                  className="nav-link-item"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                >
                  <Icon name="LogOut" size={16} tone="sale" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="nav-link-item"
                onClick={() => setMobileOpen(false)}
              >
                <Icon name="LogIn" size={16} tone="neon" />
                <span>Login / Register</span>
              </Link>
            )}
          </div>
        </div>

        {/* Right Icon Buttons */}
        <div className="navbar-actions">
          <button
            type="button"
            className="nav-icon-btn icon-hoverable"
            aria-label="Search products"
            title="Search products"
            onClick={() => setSearchOpen((p) => !p)}
          >
            <Icon name="Search" size={20} tone="white" />
          </button>

          <Link
            to="/profile?tab=wishlist"
            className="nav-icon-btn icon-hoverable"
            aria-label={`Wishlist (${wishlist.length} items)`}
            title="Wishlist"
          >
            <Icon name="Heart" size={20} tone="sale" />
            <span className={`nav-count-badge sale ${wishPulse ? 'badge-pulse' : ''}`}>
              {wishlist.length}
            </span>
          </Link>

          <button
            type="button"
            className="nav-icon-btn icon-hoverable"
            aria-label={`Open shopping cart (${cartCount} items)`}
            title="Open mini cart"
            onClick={() => setMiniCartOpen(true)}
          >
            <Icon name="ShoppingCart" size={20} tone="neon" />
            <span className={`nav-count-badge neon ${cartPulse ? 'badge-pulse' : ''}`}>
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className="nav-icon-btn icon-hoverable"
            aria-label="Toggle light or dark content sections"
            title={darkSections ? 'Switch to light/dark mix' : 'Switch to dark mode'}
            onClick={() => setDarkSections((p) => !p)}
          >
            <Icon name={darkSections ? 'Sun' : 'Moon'} size={20} tone="gold" />
          </button>

          {/* User Dropdown */}
          <div className="user-dropdown-wrap">
            <button
              type="button"
              className="nav-user-btn"
              aria-label="Account menu"
              title="Account menu"
              aria-expanded={userMenuOpen}
              onClick={() => setUserMenuOpen((p) => !p)}
            >
              <Icon name="User" size={20} tone="cyan" />
              <span className="nav-user-label">
                {currentUser ? currentUser.role.toUpperCase() : 'Login'}
              </span>
            </button>

            {userMenuOpen && (
              <div className="user-dropdown glass-dark" onMouseLeave={() => setUserMenuOpen(false)}>
                {currentUser ? (
                  <>
                    <div className="user-drop-head">
                      <strong>{currentUser.name}</strong>
                      <span className="badge badge-cyan">{currentUser.role.toUpperCase()}</span>
                    </div>
                    <Link to="/profile" onClick={() => setUserMenuOpen(false)}>
                      <Icon name="User" size={16} tone="cyan" /> My Profile &amp; Orders
                    </Link>
                    {currentUser.role === 'admin' && (
                      <Link to="/admin" onClick={() => setUserMenuOpen(false)}>
                        <Icon name="LayoutDashboard" size={16} tone="gold" /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setUserMenuOpen(false);
                        navigate('/');
                      }}
                    >
                      <Icon name="LogOut" size={16} tone="sale" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setUserMenuOpen(false)}>
                      <Icon name="LogIn" size={16} tone="neon" /> Sign In (User / Admin)
                    </Link>
                    <Link to="/register" onClick={() => setUserMenuOpen(false)}>
                      <Icon name="UserPlus" size={16} tone="cyan" /> Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="nav-hamburger"
            aria-label="Toggle mobile navigation"
            title="Menu"
            onClick={() => setMobileOpen((p) => !p)}
          >
            <Icon name={mobileOpen ? 'X' : 'Menu'} size={24} tone="white" />
          </button>
        </div>
      </nav>

      {/* Expandable Search Bar with Instant Suggestions */}
      {searchOpen && (
        <div className="nav-search-panel">
          <div className="container">
            <form onSubmit={handleSearchSubmit} className="nav-search-form">
              <Icon name="Search" size={20} tone="cyan" />
              <input
                type="search"
                placeholder="Search MuscleBlaze, Whey, Creatine, Metcon, Dumbbells..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn-neon" style={{ padding: '10px 18px' }}>
                Search
              </button>
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '10px 14px' }}
                onClick={() => setSearchOpen(false)}
              >
                Close
              </button>
            </form>

            {instantSuggestions.length > 0 && (
              <div className="instant-suggestions">
                {instantSuggestions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="suggestion-row"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/product/${p.id}`);
                    }}
                  >
                    <ProductImage
                      src={p.image}
                      fallbackSrc={p.fallbackImage}
                      alt={p.name}
                      width={42}
                      height={42}
                      hideBadge
                      style={{ width: '42px', height: '42px', borderRadius: '6px', flexShrink: 0 }}
                    />
                    <div>
                      <strong>{p.name}</strong>
                      <span>
                        {p.brand} • {p.category}
                      </span>
                    </div>
                    <strong style={{ color: 'var(--color-neon-green)' }}>
                      ₹{p.discountedPrice.toLocaleString('en-IN')}
                    </strong>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

