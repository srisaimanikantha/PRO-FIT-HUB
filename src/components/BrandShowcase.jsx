import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ALL_BRANDS,
  BRAND_COLOUR_MAP,
  BRAND_GROUPS,
  BRAND_PALETTES,
} from '../data/brands';
import Icon from './Icon';
import ProductImage from './ProductImage';
import '../styles/brand-showcase.css';

const TABS = [
  { id: 'All', label: 'All Brands', icon: 'Layers' },
  { id: 'Supplements', label: 'Supplements', icon: 'FlaskConical' },
  { id: 'Clothing & Footwear', label: 'Clothing & Footwear', icon: 'Shirt' },
  { id: 'Equipment & Accessories', label: 'Equipment & Accessories', icon: 'Dumbbell' },
];

const PALETTE_LIST = Object.values(BRAND_PALETTES);

function useBrandCountUp(target, active, reducedMotion, duration = 720) {
  const [val, setVal] = useState(() => (reducedMotion ? target : 0));

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return undefined;
    }
    if (!active) return undefined;
    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, active, reducedMotion, duration]);

  return val;
}

function useDevicePrefs() {
  const [isTouch] = useState(() =>
    typeof window !== 'undefined'
      ? 'ontouchstart' in window || navigator.maxTouchPoints > 0
      : false
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    const onResize = () => setIsMobile(window.innerWidth <= 640);
    mq.addEventListener?.('change', onChange);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      mq.removeEventListener?.('change', onChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return { isTouch, isMobile, reducedMotion };
}

// Guarantees no neighbouring horizontal (i-1) or vertical (i-2, i-4) card repeats a colour
function assignNonCollidingColours(brands, columnsCheck = [1, 2, 4]) {
  const result = [];
  for (let i = 0; i < brands.length; i++) {
    const brand = brands[i];
    const preferred = BRAND_COLOUR_MAP[brand.name] || PALETTE_LIST[i % PALETTE_LIST.length];
    const forbidden = new Set();
    for (const offset of columnsCheck) {
      if (i - offset >= 0 && result[i - offset]) {
        forbidden.add(result[i - offset].colour.key);
      }
    }
    let chosen = preferred;
    if (forbidden.has(chosen.key)) {
      chosen =
        PALETTE_LIST.find((p) => !forbidden.has(p.key)) ||
        PALETTE_LIST[i % PALETTE_LIST.length];
    }
    result.push({ ...brand, colour: chosen });
  }
  return result;
}

function BrandTiltCard({
  brand,
  count,
  topProducts = [],
  variant = 'wall',
  index = 0,
  revealed = true,
  isTouch,
  isMobile,
  reducedMotion,
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);
  const displayCount = useBrandCountUp(count, revealed, reducedMotion);
  const isSpotlight = variant === 'spotlight';

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    if (isTouch || reducedMotion || !cardRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width - 0.5;
      const ny = (clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--rx', `${(-ny * 16).toFixed(2)}deg`); // max +/-8deg
      el.style.setProperty('--ry', `${(nx * 16).toFixed(2)}deg`);
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  const leadProduct = topProducts[0] || null;
  const initialChar = brand.name.trim().charAt(0).toUpperCase();

  const brandInitialFallback = (
    <div className="br-initial-fallback" aria-hidden="true">
      <span className="br-initial-glow" />
      <span className="br-initial-letter">{initialChar}</span>
    </div>
  );

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={[
        'br-card',
        isSpotlight ? 'br-spotlight-card' : 'br-wall-card',
        isTouch ? 'is-touch' : '',
        revealed ? 'is-revealed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        '--br-start': brand.colour.start,
        '--br-end': brand.colour.end,
        '--br-accent': brand.colour.accent,
        '--br-glow': brand.colour.glow,
        '--reveal-delay': `${Math.min(0.45, index * 0.035).toFixed(3)}s`,
        '--float-delay': `${(index * 0.45).toFixed(2)}s`,
      }}
    >
      <Link
        to={`/shop?brand=${encodeURIComponent(brand.name)}`}
        className="br-card-link"
        aria-label={`${brand.name}, ${count} products`}
      />

      {/* Gradient, thin border, glass overlay, 6% outlined initial, hover glare */}
      <div className="br-card-bg" aria-hidden="true">
        <div className="br-card-gradient" />
        <div className="br-card-glass" />
        <span className="br-outline-word">
          {isSpotlight ? brand.name : initialChar}
        </span>
        <span className="br-card-glare" />
      </div>

      {/* Spotlight Real Best-Selling Product Cutout */}
      {isSpotlight && (
        <div className="br-spotlight-media" aria-hidden="true">
          <div className="br-cutout-wrap">
            {leadProduct ? (
              <ProductImage
                product={leadProduct}
                src={leadProduct.image}
                alt={`${brand.name} ${leadProduct.name}`}
                width={200}
                height={200}
                hideBadge
                className="br-cutout-img"
                fallback={brandInitialFallback}
              />
            ) : (
              brandInitialFallback
            )}
            <span className="br-cutout-shadow" />
          </div>
        </div>
      )}

      {/* Card Body */}
      <div className="br-card-body">
        <div className="br-card-top">
          <span className="br-tag-chip" title={brand.badge}>
            {brand.badge}
          </span>
          <span className="br-count-pill">
            {displayCount} {count === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="br-card-copy">
          <h3>{brand.name}</h3>
          <p className="br-tagline">{brand.tagline}</p>
        </div>

        <div className="br-card-footer">
          <div className="br-footer-main">
            {isSpotlight && <span className="br-shop-label">SHOP BRAND</span>}

            {topProducts.length > 0 && (() => {
              const chipLimit = isMobile ? 2 : 3;
              const shown = topProducts.slice(0, chipLimit);
              const totalCount = Math.max(count, topProducts.length);
              const extraCount = totalCount - shown.length;
              return (
                <div className="br-chips-slot">
                  <div
                    className="br-top-products"
                    role="group"
                    aria-label={`Top ${brand.name} products`}
                  >
                    {shown.map((prod) => (
                      <Link
                        key={prod.id}
                        to={`/product/${prod.id}`}
                        className="br-prod-chip"
                        title={prod.name}
                      >
                        <span className="br-prod-chip-text">{prod.name}</span>
                      </Link>
                    ))}
                    {extraCount > 0 && (
                      <Link
                        to={`/shop?brand=${encodeURIComponent(brand.name)}`}
                        className="br-prod-chip br-more-chip"
                        title={`View all ${totalCount} ${brand.name} products`}
                      >
                        <span className="br-prod-chip-text">+{extraCount} more</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          <span className="br-arrow-btn" aria-hidden="true">
            <span className="br-arrow-glyph">
              <Icon name="ArrowRight" size={isSpotlight ? 18 : 16} tone="light" />
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

export default function BrandShowcase({ products = [], brandCounts = {} }) {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const { isTouch, isMobile, reducedMotion } = useDevicePrefs();
  const [activeTab, setActiveTab] = useState('All');
  const [revealed, setRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Group counts for tab pills
  const tabCounts = useMemo(() => {
    const map = { All: ALL_BRANDS.length };
    for (const grp of BRAND_GROUPS) {
      map[grp.group] = grp.brands.length;
    }
    return map;
  }, []);

  // Top 3 bestsellers & spotlight item per brand computed live from products
  const brandProductsMap = useMemo(() => {
    const map = {};
    for (const b of ALL_BRANDS) {
      map[b.name] = products
        .filter((p) => p.brand === b.name)
        .sort((a, bProd) => {
          const aBest = a.tags?.includes('bestseller') ? 1 : 0;
          const bBest = bProd.tags?.includes('bestseller') ? 1 : 0;
          if (bBest !== aBest) return bBest - aBest;
          if ((bProd.reviewsCount || 0) !== (a.reviewsCount || 0)) {
            return (bProd.reviewsCount || 0) - (a.reviewsCount || 0);
          }
          return (bProd.rating || 0) - (a.rating || 0);
        });
    }
    return map;
  }, [products]);

  const { spotlightBrands, wallBrands, ctaSpanClass } = useMemo(() => {
    const base =
      activeTab === 'All'
        ? ALL_BRANDS
        : ALL_BRANDS.filter((b) => b.group === activeTab);

    const sorted = [...base].sort((a, b) => {
      const diff = (brandCounts[b.name] || 0) - (brandCounts[a.name] || 0);
      if (diff !== 0) return diff;
      const aRev = brandProductsMap[a.name]?.[0]?.reviewsCount || 0;
      const bRev = brandProductsMap[b.name]?.[0]?.reviewsCount || 0;
      return bRev - aRev;
    });

    const spot = assignNonCollidingColours(sorted.slice(0, 3), [1, 2]);
    const wall = assignNonCollidingColours(sorted.slice(3), [1, 2, 4]);

    // 4-col desktop remainder fill calculation so every row is 100% filled
    const rem4 = wall.length % 4;
    let spanClass = '';
    if (rem4 === 0) spanClass = 'br-cta-span-4';
    else if (rem4 === 1) spanClass = 'br-cta-span-3';
    else if (rem4 === 2) spanClass = 'br-cta-span-2';
    else spanClass = 'br-cta-span-1';

    return { spotlightBrands: spot, wallBrands: wall, ctaSpanClass: spanClass };
  }, [activeTab, brandCounts, brandProductsMap]);

  return (
    <section
      id="brands"
      ref={sectionRef}
      className="section-brands-showcase section-pad reveal-section"
    >
      {/* Subtle colourful ambient blobs on light-to-silver gradient */}
      <div className="brands-ambient-blobs" aria-hidden="true">
        <span className="br-amb-blob br-amb-1" />
        <span className="br-amb-blob br-amb-2" />
        <span className="br-amb-blob br-amb-3" />
      </div>

      {/* Slow Outlined Marquee Strip Above Section */}
      <div className="br-outlined-marquee" aria-hidden="true">
        <div className="br-outlined-track">
          {[...ALL_BRANDS, ...ALL_BRANDS].map((b, idx) => (
            <span key={`${b.name}-${idx}`} className="br-outlined-word">
              {b.name}
            </span>
          ))}
        </div>
      </div>

      <div className="container brands-showcase-inner">
        <div className="section-header br-header-wrap">
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-electric-blue)' }}>
              <Icon name="BadgeCheck" size={16} tone="blue" /> 33 CURATED BRAND LINES
            </span>
            <h2 className="section-title">POPULAR BRANDS</h2>
            <p className="section-subtitle">
              Shop 33 trusted fitness brands loved across India.
            </p>
          </div>

          <Link to="/shop" className="btn-ghost">
            Explore All Gear <Icon name="ArrowRight" size={16} tone="purple" />
          </Link>
        </div>

        {/* Interactive Group Pill Tabs */}
        <div className="br-tabs-row" role="tablist" aria-label="Brand category groups">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`br-tab-pill${isActive ? ' is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon
                  name={tab.icon}
                  size={17}
                  tone={isActive ? 'light' : 'purple'}
                />
                <span>{tab.label}</span>
                <span className="br-tab-count">{tabCounts[tab.id] || 0}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Stage Keyed by Active Tab for Smooth Shuffle */}
        <div key={activeTab} className="br-showcase-stage br-shuffle-in">
          {/* Top 3 Featured Spotlight Brands */}
          <div className="br-spotlight-grid">
            {spotlightBrands.map((brand, idx) => (
              <BrandTiltCard
                key={brand.name}
                brand={brand}
                count={brandCounts[brand.name] || 0}
                topProducts={brandProductsMap[brand.name] || []}
                variant="spotlight"
                index={idx}
                revealed={revealed}
                isTouch={isTouch}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>

          {/* Remaining Brands Wall + Zero-Gap Gradient CTA Card */}
          <div className="br-wall-grid">
            {wallBrands.map((brand, idx) => (
              <BrandTiltCard
                key={brand.name}
                brand={brand}
                count={brandCounts[brand.name] || 0}
                topProducts={brandProductsMap[brand.name] || []}
                variant="wall"
                index={idx + 3}
                revealed={revealed}
                isTouch={isTouch}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />
            ))}

            <button
              type="button"
              className={`br-view-all-card ${ctaSpanClass}${
                revealed ? ' is-revealed' : ''
              }`}
              onClick={() => {
                if (activeTab === 'All') {
                  navigate('/shop');
                } else {
                  setActiveTab('All');
                }
              }}
              aria-label={
                activeTab === 'All'
                  ? 'View all brands in shop'
                  : 'Switch to All 33 Brands'
              }
            >
              <div className="br-cta-inner">
                <div>
                  <span className="br-cta-eyebrow">
                    {activeTab === 'All' ? 'FULL CATALOGUE' : 'COMPLETE LINEUP'}
                  </span>
                  <strong>
                    {activeTab === 'All'
                      ? 'VIEW ALL BRANDS IN SHOP'
                      : `VIEW ALL ${ALL_BRANDS.length} BRANDS`}
                  </strong>
                </div>
                <span className="br-arrow-btn br-cta-arrow" aria-hidden="true">
                  <Icon name="ArrowRight" size={18} tone="dark" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

