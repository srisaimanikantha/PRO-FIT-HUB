import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { CURSOR_STORAGE_KEY, CURSOR_TOGGLE_EVENT } from './PowerCursor';
import './Footer.css';

export default function Footer() {
  const [cursorOn, setCursorOn] = useState(() => {
    try {
      return localStorage.getItem(CURSOR_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const handleToggleCursor = () => {
    const next = !cursorOn;
    setCursorOn(next);
    try {
      localStorage.setItem(CURSOR_STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(CURSOR_TOGGLE_EVENT, { detail: { enabled: next } }));
  };

  return (
    <footer id="footer-support" className="footer-root section-dark">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="footer-brand-title">
            PRO-FIT HUB: YOUR FITNESS. YOUR POWER. YOUR STORE.
          </Link>
          <p className="footer-desc">
            India-focused fitness &amp; performance storefront featuring 130+ authentic
            supplements, gym apparel, footwear, iron equipment, and PRO-FIT AI.
          </p>
          <div className="footer-socials">
            {['Instagram', 'Youtube', 'Facebook', 'Twitter'].map((net) => (
              <a
                key={net}
                href="#footer-support"
                className="icon-chip icon-chip-sm purple icon-hoverable"
                aria-label={net}
                title={net}
              >
                <Icon name={net} size={16} tone="white" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="footer-col-title">Shop Divisions</h3>
          <ul className="footer-links">
            <li><Link to="/shop?category=Protein">Protein &amp; Mass Gainers</Link></li>
            <li><Link to="/shop?category=Performance">Creatine &amp; Pre-Workout</Link></li>
            <li><Link to="/shop?category=Health">Fish Oil &amp; Multivitamins</Link></li>
            <li><Link to="/shop?category=Clothing">Gym Clothing</Link></li>
            <li><Link to="/shop?category=Shoes">Training &amp; Running Shoes</Link></li>
            <li><Link to="/shop?category=Equipment">Dumbbells &amp; Treadmills</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-col-title">Account &amp; Quick Links</h3>
          <ul className="footer-links">
            <li><Link to="/login">User &amp; Admin Login</Link></li>
            <li><Link to="/register">Register Account</Link></li>
            <li><Link to="/profile">Order History &amp; Wishlist</Link></li>
            <li><Link to="/cart">Cart &amp; Promo Coupons</Link></li>
            <li><Link to="/admin">Admin Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="footer-col-title">Support &amp; Payments</h3>
          <ul className="footer-contact">
            <li>
              <Icon name="Mail" size={16} tone="cyan" />
              <span>support@profithub.in</span>
            </li>
            <li>
              <Icon name="Phone" size={16} tone="neon" />
              <span>+91 1800-000-FITHUB (9 AM – 9 PM)</span>
            </li>
            <li>
              <Icon name="MapPin" size={16} tone="gold" />
              <span>Bengaluru • Mumbai • Delhi NCR</span>
            </li>
          </ul>
          <div className="footer-payment-pills">
            <span className="badge badge-cyan">
              <Icon name="CreditCard" size={16} tone="cyan" /> Cards
            </span>
            <span className="badge badge-success">
              <Icon name="Smartphone" size={16} tone="neon" /> UPI
            </span>
            <span className="badge badge-gold">
              <Icon name="Banknote" size={16} tone="gold" /> Cash on Delivery
            </span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>
            Portfolio project. No real payments are processed. Brand names belong to their
            respective owners and this site is not affiliated with or endorsed by any brand.
          </p>
          <div className="footer-bottom-right">
            <button
              type="button"
              className={`footer-cursor-toggle ${cursorOn ? 'is-on' : ''}`}
              aria-pressed={cursorOn}
              onClick={handleToggleCursor}
            >
              <Icon name="Sparkles" size={16} tone={cursorOn ? 'neon' : 'silver'} />
              Cursor effects: <b>{cursorOn ? 'On' : 'Off'}</b>
            </button>
            <span>© {new Date().getFullYear()} PRO-FIT HUB</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

