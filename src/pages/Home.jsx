import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Hero from '../components/Hero';
import CategoryCard, { ShopAllBentoCard } from '../components/CategoryCard';
import BrandShowcase from '../components/BrandShowcase';
import ProductCard from '../components/ProductCard';
import Icon from '../components/Icon';
import { useStore } from '../context/StoreContext';
import {
  ALL_BRANDS,
  CATEGORY_DEFINITIONS,
  INDIAN_FAVOURITES,
} from '../data/brands';
import { TESTIMONIALS } from '../data/products';
import '../styles/home.css';

function useRevealOnScroll() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal-section');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
}

export default function Home() {
  const { products, coupons, subscribeNewsletter, notify } = useStore();
  const navigate = useNavigate();
  useRevealOnScroll();

  const [reviewIdx, setReviewIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [offerTimer, setOfferTimer] = useState(5 * 3600 + 32 * 60 + 10);

  useEffect(() => {
    const id = setInterval(() => {
      setOfferTimer((s) => (s > 0 ? s - 1 : 5 * 3600 + 32 * 60 + 10));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const formatHMS = (sec) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return { h, m, s };
  };
  const clock = formatHMS(offerTimer);

  const brandCounts = useMemo(() => {
    const map = {};
    for (const p of products) {
      map[p.brand] = (map[p.brand] || 0) + 1;
    }
    return map;
  }, [products]);

  const categoriesRef = useRef(null);
  const [categoriesVisible, setCategoriesVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = categoriesRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setCategoriesVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCategoriesVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const catCounts = useMemo(() => {
    const map = {};
    for (const p of products) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [products]);

  const catFeatured = useMemo(() => {
    const preferredIds = {
      Protein: ['mb-1', 'on-1'],
      Performance: ['mb-4', 'asitis-2'],
      Health: ['hk-1', 'hk-2'],
      Clothing: ['dec-1', 'hrx-1'],
      Shoes: ['nike-5', 'nike-6'],
      Equipment: ['dec-4', 'bf-4'],
      Accessories: ['bf-1', 'bf-2'],
    };
    const map = {};
    for (const def of CATEGORY_DEFINITIONS) {
      const pref = preferredIds[def.name] || [];
      const candidates = products
        .filter((p) => p.category === def.name)
        .sort((a, b) => {
          const aPref = pref.indexOf(a.id);
          const bPref = pref.indexOf(b.id);
          const aScore = aPref === -1 ? 99 : aPref;
          const bScore = bPref === -1 ? 99 : bPref;
          if (aScore !== bScore) return aScore - bScore;
          const aBest = a.tags?.includes('bestseller') ? 1 : 0;
          const bBest = b.tags?.includes('bestseller') ? 1 : 0;
          if (bBest !== aBest) return bBest - aBest;
          if ((b.reviewsCount || 0) !== (a.reviewsCount || 0)) {
            return (b.reviewsCount || 0) - (a.reviewsCount || 0);
          }
          return (b.rating || 0) - (a.rating || 0);
        });
      map[def.name] = candidates.slice(0, 2);
    }
    return map;
  }, [products]);

  const featuredBestIds = ['mb-1', 'mb-4', 'nike-5', 'bf-1'];
  const bestSellers = [
    ...featuredBestIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean),
    ...products.filter(
      (p) => p.tags?.includes('bestseller') && !featuredBestIds.includes(p.id)
    ),
  ].slice(0, 4);

  const featuredNewIds = ['on-4', 'hk-4', 'hrx-2', 'rbk-2'];
  const newArrivals = [
    ...featuredNewIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean),
    ...products.filter(
      (p) => p.tags?.includes('new') && !featuredNewIds.includes(p.id)
    ),
  ].slice(0, 4);
  const activeCoupons = coupons.filter((c) => c.enabled);

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code);
    notify(`Coupon ${code} copied!`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@')) {
      notify('Please enter a valid email address.', 'error');
      return;
    }
    subscribeNewsletter(newsletterEmail.trim());
    setNewsletterEmail('');
  };

  const features = [
    { icon: 'Truck', tone: 'neon', title: 'Fast Delivery', sub: 'Free pan-India above ₹999' },
    { icon: 'ShieldCheck', tone: 'neon', title: '100% Authentic', sub: 'Lab-tested trusted catalogue' },
    { icon: 'RefreshCw', tone: 'cyan', title: 'Easy Returns', sub: '7–14 day sealed returns' },
    { icon: 'Headphones', tone: 'purple', title: '9 AM – 9 PM Support', sub: 'Dedicated athlete desk' },
    { icon: 'CreditCard', tone: 'gold', title: '100% Secure Checkout', sub: 'UPI, Cards, Net Banking & COD' },
  ];

  const offerMarqueeItems = [
    { icon: 'Truck', text: 'FREE DELIVERY ABOVE ₹999' },
    { icon: 'Tag', text: 'FIT500 SAVE ₹500' },
    { icon: 'ShieldCheck', text: '100% AUTHENTIC GEAR' },
    { icon: 'Sparkles', text: 'NEW ARRIVALS' },
  ];

  return (
    <div>
      {/* 1. HERO */}
      <Hero />

      {/* 1B. SLIM OFFER MARQUEE (Gold-to-Orange gradient, dark text) */}
      <div className="hero-offer-marquee" role="region" aria-label="Store highlights">
        <div className="hero-offer-track">
          {[0, 1, 2, 3].map((repeatIdx) => (
            <div
              key={repeatIdx}
              className="hero-offer-group"
              aria-hidden={repeatIdx > 0}
            >
              {offerMarqueeItems.map((item, idx) => (
                <span key={`${repeatIdx}-${idx}`} className="hero-offer-item">
                  <Icon name={item.icon} size={15} tone="dark" />
                  <span>{item.text}</span>
                  <span className="hero-offer-dot" aria-hidden="true">
                    •
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 2. FEATURE STRIP (Light White Section) */}
      <section className="section-light feature-strip-sec">
        <div className="container feature-strip-grid">
          {features.map((f) => (
            <div key={f.title} className="feature-pill">
              <Icon name={f.icon} size={24} tone={f.tone} chip chipSize="md" hoverable />
              <div>
                <strong>{f.title}</strong>
                <span>{f.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. POPULAR CATEGORIES (3D Colourful Bento Grid on Soft Light-to-Silver Gradient) */}
      <section
        id="categories"
        ref={categoriesRef}
        className="section-categories-bento section-pad reveal-section"
      >
        <div className="categories-ambient-blobs" aria-hidden="true">
          <span className="cat-amb-blob amb-purple" />
          <span className="cat-amb-blob amb-cyan" />
          <span className="cat-amb-blob amb-gold" />
        </div>

        <div className="container categories-bento-container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
                <Icon name="Layers" size={16} tone="purple" /> 7 PERFORMANCE DIVISIONS
              </span>
              <h2 className="section-title">POPULAR CATEGORIES</h2>
              <p className="section-subtitle">
                Explore each division with live catalogue counts, top sellers & instant
                sub-category filtering across all {products.length} products.
              </p>
            </div>
            <Link to="/shop" className="btn-ghost">
              Browse Full Catalogue <Icon name="ArrowRight" size={16} tone="purple" />
            </Link>
          </div>

          <div className="categories-bento-grid">
            {CATEGORY_DEFINITIONS.map((cat, idx) => (
              <CategoryCard
                key={cat.id}
                category={cat}
                count={catCounts[cat.name] || 0}
                featuredProducts={catFeatured[cat.name] || []}
                isLarge={cat.id === 'protein' || cat.id === 'equipment'}
                isWide={cat.id === 'accessories'}
                index={idx}
                revealed={categoriesVisible}
              />
            ))}

            <ShopAllBentoCard
              totalCount={products.length}
              index={CATEGORY_DEFINITIONS.length}
              revealed={categoriesVisible}
            />
          </div>
        </div>
      </section>

      {/* 4. INDIAN FAVOURITES STRIP + MARQUEE (Dark Tech Section) */}
      <section className="section-tech section-pad reveal-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-gold)' }}>
                <Icon name="Award" size={16} tone="gold" /> TOP INDIA LINEUP
              </span>
              <h2 className="section-title">INDIAN ATHLETE FAVOURITES</h2>
            </div>
            <Link to="/shop?veg=true" className="btn-glass">
              <Icon name="Leaf" size={16} tone="neon" /> Shop Vegetarian Picks
            </Link>
          </div>

          <div className="indian-fav-grid">
            {INDIAN_FAVOURITES.map((brandName) => {
              const info = ALL_BRANDS.find((b) => b.name === brandName);
              return (
                <button
                  key={brandName}
                  type="button"
                  className="indian-fav-card glass-dark"
                  onClick={() =>
                    navigate(`/shop?brand=${encodeURIComponent(brandName)}`)
                  }
                >
                  <span className="badge badge-gold">{info?.badge || 'TOP INDIA'}</span>
                  <strong>{brandName}</strong>
                  <span>{info?.tagline}</span>
                  <small>{brandCounts[brandName] || 0} sample items →</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="brand-marquee-strip" aria-hidden="true">
          <div className="brand-marquee-track">
            {[...ALL_BRANDS, ...ALL_BRANDS].map((b, idx) => (
              <span key={idx} className="marquee-brand-pill">
                {b.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BEST SELLERS (Light White Section) */}
      <section className="section-light section-pad reveal-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-orange)' }}>
                <Icon name="Flame" size={16} tone="orange" /> HIGHEST DEMAND
              </span>
              <h2 className="section-title">BEST SELLERS</h2>
            </div>
            <Link to="/shop?sort=bestselling" className="btn-neon">
              View Best Sellers <Icon name="ArrowRight" size={16} tone="dark" />
            </Link>
          </div>

          <div className="products-grid">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. POPULAR BRANDS (3D Colourful Brand Showcase + Tabs + Spotlight + Zero-Gap Wall) */}
      <BrandShowcase products={products} brandCounts={brandCounts} />

      {/* 7. SPECIAL OFFERS WITH LIVE COUNTDOWN (Dark Section) */}
      <section id="offers" className="section-dark section-pad reveal-section">
        <div className="container">
          <div className="offers-banner-head">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-gold)' }}>
                <Icon name="Percent" size={16} tone="gold" /> LIMITED FLASH VAULT
              </span>
              <h2 className="section-title">SPECIAL OFFERS &amp; COUPONS</h2>
              <p className="section-subtitle">
                Copy any coupon below and apply it in your Cart or Mini-Cart checkout.
              </p>
            </div>

            <div className="countdown-box glass-dark" aria-label="Flash sale countdown">
              <span>FLASH ENDS IN</span>
              <div className="countdown-digits">
                <div><strong>{clock.h}</strong><small>HRS</small></div>
                <b>:</b>
                <div><strong>{clock.m}</strong><small>MIN</small></div>
                <b>:</b>
                <div><strong>{clock.s}</strong><small>SEC</small></div>
              </div>
            </div>
          </div>

          <div className="offers-grid">
            {activeCoupons.map((cpn) => (
              <div key={cpn.id} className="offer-card glass-dark">
                <div className="offer-card-top">
                  <strong className="offer-discount-val">
                    {cpn.type === 'percent' ? `${cpn.value}% OFF` : `₹${cpn.value} OFF`}
                  </strong>
                  <span className="badge badge-gold">ACTIVE</span>
                </div>
                <p>{cpn.description}</p>
                <div className="offer-code-bar">
                  <code>{cpn.code}</code>
                  <button
                    type="button"
                    className="btn-gold"
                    style={{ padding: '7px 14px', fontSize: '0.74rem' }}
                    onClick={() => handleCopy(cpn.code)}
                  >
                    <Icon name="Copy" size={16} tone="dark" /> Copy
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. NEW ARRIVALS (Light White Section) */}
      <section className="section-light section-pad reveal-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
                <Icon name="Sparkles" size={16} tone="purple" /> FRESH DROPS
              </span>
              <h2 className="section-title">NEW ARRIVALS</h2>
            </div>
            <Link to="/shop?sort=newest" className="btn-ghost">
              Shop All New Drops <Icon name="ArrowRight" size={16} tone="purple" />
            </Link>
          </div>

          <div className="products-grid">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. CUSTOMER REVIEWS CAROUSEL (Silver Section) */}
      <section className="section-silver section-pad reveal-section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow" style={{ color: 'var(--color-gold)' }}>
                <Icon name="Star" size={16} tone="gold" /> ATHLETE FEEDBACK (SAMPLE)
              </span>
              <h2 className="section-title">CUSTOMER REVIEWS</h2>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Previous review"
                onClick={() =>
                  setReviewIdx(
                    (i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
                  )
                }
              >
                <Icon name="ChevronLeft" size={20} tone="purple" />
              </button>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Next review"
                onClick={() =>
                  setReviewIdx((i) => (i + 1) % TESTIMONIALS.length)
                }
              >
                <Icon name="ChevronRight" size={20} tone="purple" />
              </button>
            </div>
          </div>

          <div className="review-carousel-card card-light">
            <div className="review-stars">
              {Array.from({ length: TESTIMONIALS[reviewIdx].rating }).map((_, i) => (
                <Icon key={i} name="Star" size={20} tone="gold" fill="#f5b942" />
              ))}
            </div>
            <blockquote>&ldquo;{TESTIMONIALS[reviewIdx].quote}&rdquo;</blockquote>
            <div className="review-author">
              <strong>{TESTIMONIALS[reviewIdx].name}</strong>
              <span>{TESTIMONIALS[reviewIdx].role}</span>
            </div>
            <div className="review-dots">
              {TESTIMONIALS.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  aria-label={`View review ${i + 1}`}
                  className={i === reviewIdx ? 'active' : ''}
                  onClick={() => setReviewIdx(i)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 10. NEWSLETTER (Dark Tech Section) */}
      <section className="section-tech section-pad">
        <div className="container newsletter-box glass-dark">
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-cyan)' }}>
              <Icon name="Mail" size={16} tone="cyan" /> WEEKLY DROP ALERTS
            </span>
            <h2 className="section-title">JOIN PRO-FIT HUB INSIDERS</h2>
            <p className="section-subtitle">
              Get flash coupon notifications, beginner supplement guides, and restock
              alerts.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="newsletter-form">
            <input
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit" className="btn-neon">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

