import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import './TopBar.css';

const DISMISS_KEY = 'pfh_v2_topbar_dismissed';

function formatTimer(totalSec) {
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function TopBar() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  // Starts at 05:32:10 = 19930 seconds
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 32 * 60 + 10);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 5 * 3600 + 32 * 60 + 10));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (dismissed) return null;

  const items = [
    { icon: 'Truck', tone: 'neon', text: 'Free delivery on orders above ₹999' },
    { icon: 'Tag', tone: 'gold', text: 'Use code FIT500 and save ₹500' },
    { icon: 'ShieldCheck', tone: 'neon', text: '100% authentic fitness & nutrition' },
    { icon: 'Headphones', tone: 'cyan', text: 'Support: 9 AM to 9 PM' },
    {
      icon: 'Zap',
      tone: 'gold',
      text: `Flash sale ends in ${formatTimer(secondsLeft)}`,
    },
  ];

  const handleClose = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div className="topbar" role="region" aria-label="Promotions and store info">
      <div className="topbar-inner container">
        <div className="topbar-marquee-wrap">
          <div className="topbar-marquee-track">
            {[...items, ...items].map((item, idx) => (
              <span key={idx} className="topbar-msg">
                <Icon name={item.icon} size={16} tone={item.tone} />
                <span>{item.text}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="topbar-utils">
          <Link to="/profile?tab=orders" className="topbar-util-link">
            <Icon name="MapPin" size={16} tone="gold" />
            <span>Track Order</span>
          </Link>
          <Link to="/#footer-support" className="topbar-util-link">
            <Icon name="Phone" size={16} tone="cyan" />
            <span>Help</span>
          </Link>
          <span className="topbar-util-link">
            <Icon name="Globe" size={16} tone="white" />
            <span>India (₹)</span>
          </span>
          <button
            type="button"
            className="topbar-close-btn"
            aria-label="Dismiss announcement bar"
            title="Dismiss announcement bar"
            onClick={handleClose}
          >
            <Icon name="X" size={16} tone="white" />
          </button>
        </div>
      </div>
    </div>
  );
}

