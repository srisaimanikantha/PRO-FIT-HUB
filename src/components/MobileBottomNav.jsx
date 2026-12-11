import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function MobileBottomNav() {
  const { currentUser } = useAuth();
  const { cartCount, wishlist, setMiniCartOpen } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const openSearch = () => {
    window.dispatchEvent(new CustomEvent('pfh:open-search'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isWishlistActive =
    location.pathname === '/profile' && location.search.includes('wishlist');
  const isAccountActive =
    (location.pathname === '/profile' && !isWishlistActive) ||
    location.pathname === '/login' ||
    location.pathname === '/admin';

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
      <NavLink
        to="/"
        end
        className={({ isActive }) => `mbn-item${isActive ? ' active' : ''}`}
      >
        <Icon name="Home" size={20} tone="light" />
        <span>Home</span>
      </NavLink>

      <NavLink
        to="/shop"
        className={({ isActive }) => `mbn-item${isActive ? ' active' : ''}`}
      >
        <Icon name="Store" size={20} tone="light" />
        <span>Shop</span>
      </NavLink>

      <button type="button" className="mbn-item" onClick={openSearch}>
        <Icon name="Search" size={20} tone="cyan" />
        <span>Search</span>
      </button>

      <Link
        to="/profile?tab=wishlist"
        className={`mbn-item${isWishlistActive ? ' active' : ''}`}
        aria-label={`Wishlist (${wishlist.length} items)`}
      >
        <span className="mbn-icon-wrap">
          <Icon name="Heart" size={20} tone="sale" />
          {wishlist.length > 0 && <b className="mbn-badge mbn-sale">{wishlist.length}</b>}
        </span>
        <span>Wishlist</span>
      </Link>

      <button
        type="button"
        className="mbn-item"
        onClick={() => setMiniCartOpen(true)}
        aria-label={`Open cart (${cartCount} items)`}
      >
        <span className="mbn-icon-wrap">
          <Icon name="ShoppingCart" size={20} tone="neon" />
          {cartCount > 0 && <b className="mbn-badge mbn-neon">{cartCount}</b>}
        </span>
        <span>Cart</span>
      </button>

      <button
        type="button"
        className={`mbn-item${isAccountActive ? ' active' : ''}`}
        onClick={() => navigate(currentUser ? '/profile' : '/login')}
      >
        <Icon name="User" size={20} tone="gold" />
        <span>{currentUser ? 'Account' : 'Login'}</span>
      </button>
    </nav>
  );
}

