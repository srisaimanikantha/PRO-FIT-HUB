import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import ProductImage from './ProductImage';
import './CategoryCard.css';

function useCardCountUp(target, active, reducedMotion, duration = 780) {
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
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return { isTouch, reducedMotion };
}

export default function CategoryCard({
  category,
  count = 0,
  featuredProducts = [],
  isLarge = false,
  isWide = false,
  index = 0,
  revealed = true,
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);
  const { isTouch, reducedMotion } = useDevicePrefs();
  const displayCount = useCardCountUp(count, revealed, reducedMotion);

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
      const rx = (-ny * 16).toFixed(2); // max +/-8deg
      const ry = (nx * 16).toFixed(2); // max +/-8deg
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  const maxChips = isLarge ? 6 : isWide ? 5 : 4;
  const chips = (category.subcategories || []).slice(0, maxChips);
  const primaryProd = featuredProducts[0] || null;
  const secondaryProd = isLarge ? featuredProducts[1] || null : null;

  const iconFallback = (
    <div className="cat-icon-fallback" aria-hidden="true">
      <div className="cat-icon-fallback-glow" />
      <Icon name={category.iconName} size={isLarge ? 56 : 42} tone="light" />
    </div>
  );

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={[
        'cat-bento-card',
        `cat-area-${category.id}`,
        `cat-theme-${category.id}`,
        isLarge ? 'is-large' : '',
        isWide ? 'is-wide' : '',
        isTouch ? 'is-touch' : '',
        revealed ? 'is-revealed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        '--reveal-delay': `${(index * 0.065).toFixed(3)}s`,
        '--float-delay': `${(index * 0.42).toFixed(2)}s`,
      }}
    >
      {/* Stretched main navigation link (valid accessible HTML without nested <a>) */}
      <Link
        to={`/shop?category=${encodeURIComponent(category.name)}`}
        className="cat-bento-card-link"
        aria-label={`Explore ${category.label} (${count} products)`}
      />

      {/* Clipped gradient, glass overlay, faint outline word, and glare sweep */}
      <div className="cat-bento-bg" aria-hidden="true">
        <div className="cat-bento-gradient" />
        <div className="cat-bento-glass" />
        <span className="cat-outline-bg">{category.outlineWord || category.name}</span>
        <span className="cat-bento-glare" />
      </div>

      {/* Real Best-Selling Product Cutouts Breaking Out of Card Frame */}
      <div className="cat-bento-media" aria-hidden="true">
        {secondaryProd && (
          <div className="cat-cutout-wrap cat-cutout-secondary">
            <ProductImage
              product={secondaryProd}
              src={secondaryProd.image}
              alt={`${secondaryProd.brand} ${secondaryProd.name}`}
              width={260}
              height={260}
              hideBadge
              className="cat-cutout-img"
              fallback={iconFallback}
            />
          </div>
        )}

        <div className="cat-cutout-wrap cat-cutout-primary">
          {primaryProd ? (
            <ProductImage
              product={primaryProd}
              src={primaryProd.image}
              alt={`${primaryProd.brand} ${primaryProd.name}`}
              width={300}
              height={300}
              hideBadge
              className="cat-cutout-img"
              fallback={iconFallback}
            />
          ) : (
            iconFallback
          )}
          <span className="cat-cutout-shadow" />
        </div>
      </div>

      {/* Text Content & Sub-Category Chips */}
      <div className="cat-bento-content">
        <div className="cat-bento-top">
          <span className="cat-bento-icon-badge" aria-hidden="true">
            <Icon name={category.iconName} size={20} tone="light" />
          </span>

          <span className="cat-count-pill">
            <Icon name="Package" size={14} tone="light" />
            <span>{displayCount} items</span>
          </span>
        </div>

        <div className="cat-bento-copy">
          <h3>{category.label}</h3>
          <p className="cat-bento-desc">{category.shortDescription || category.description}</p>
        </div>

        <div className="cat-bento-bottom">
          <div className="cat-subchips-row" role="group" aria-label={`${category.label} subcategories`}>
            {chips.map((sub) => (
              <Link
                key={sub}
                to={`/shop?category=${encodeURIComponent(category.name)}&sub=${encodeURIComponent(
                  sub
                )}`}
                className="cat-sub-chip"
              >
                {sub}
              </Link>
            ))}
          </div>

          <span className="cat-bento-arrow" aria-hidden="true">
            <span className="cat-arrow-glyph">
              <Icon name="ArrowRight" size={18} tone="light" />
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

export function ShopAllBentoCard({ totalCount = 132, index = 7, revealed = true }) {
  const cardRef = useRef(null);
  const rafRef = useRef(0);
  const { isTouch, reducedMotion } = useDevicePrefs();
  const displayCount = useCardCountUp(totalCount, revealed, reducedMotion);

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
      el.style.setProperty('--rx', `${(-ny * 16).toFixed(2)}deg`);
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

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={[
        'cat-bento-card',
        'cat-area-shopall',
        'cat-theme-shopall',
        'is-wide',
        isTouch ? 'is-touch' : '',
        revealed ? 'is-revealed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        '--reveal-delay': `${(index * 0.065).toFixed(3)}s`,
      }}
    >
      <Link
        to="/shop"
        className="cat-bento-card-link"
        aria-label={`Shop all ${totalCount} products across all 7 categories`}
      />

      <div className="cat-bento-bg" aria-hidden="true">
        <div className="cat-bento-gradient" />
        <span className="cat-outline-bg cat-outline-dark">ALL GEAR</span>
        <span className="cat-bento-glare" />
      </div>

      <div className="cat-bento-content cat-shopall-content">
        <div className="cat-bento-top">
          <span className="cat-count-pill cat-pill-dark">
            <Icon name="Sparkles" size={14} tone="dark" />
            <span>{displayCount}+ Live Sample Items</span>
          </span>
        </div>

        <div className="cat-shopall-footer">
          <div className="cat-bento-copy">
            <h3>SHOP ALL PRODUCTS</h3>
            <p className="cat-bento-desc">
              Explore all 33 brands, compare specs & ask PRO-FIT AI on every product.
            </p>
          </div>

          <span className="cat-bento-arrow cat-arrow-on-gold" aria-hidden="true">
            <span className="cat-arrow-glyph">
              <Icon name="ArrowRight" size={20} tone="light" />
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
