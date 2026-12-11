import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import ProductImage from './ProductImage';
import Icon from './Icon';
import '../styles/power-roll.css';

function pickDiverseCategoryItems(products, categoryName, prioritySubs, limit = 10) {
  const inCat = products.filter((p) => p.category === categoryName);
  const picked = [];
  const seenIds = new Set();

  // First pass: pick up to 2 products per prioritized subcategory so Whey, Isolate, Mass Gainer, Plant, Casein / Creatine, Pre-Workout, BCAA all appear
  for (const sub of prioritySubs) {
    const matches = inCat
      .filter((p) => p.subcategory === sub && !seenIds.has(p.id))
      .sort((a, b) => (b.tags?.includes('bestseller') ? 1 : 0) - (a.tags?.includes('bestseller') ? 1 : 0));
    for (const item of matches.slice(0, 2)) {
      if (picked.length >= limit) break;
      picked.push(item);
      seenIds.add(item.id);
    }
  }

  // Second pass: fill remaining slots from highest-rated/bestselling items (including newly added Admin items)
  const rest = inCat.filter((p) => !seenIds.has(p.id));
  for (const item of rest) {
    if (picked.length >= limit) break;
    picked.push(item);
    seenIds.add(item.id);
  }

  return picked;
}

function ProductChip({ product, variant, tabDisabled }) {
  const discountPct =
    product.originalPrice > product.discountedPrice
      ? Math.round(
          ((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100
        )
      : 0;
  const badgeText =
    discountPct > 0
      ? `-${discountPct}%`
      : product.tags?.includes('bestseller') || product.tags?.includes('best-seller')
      ? 'BEST SELLER'
      : '';

  return (
    <Link
      to={`/product/${product.id}`}
      tabIndex={tabDisabled ? -1 : undefined}
      className={`pr-chip pr-chip-${variant}`}
      onClick={(e) => e.stopPropagation()}
      aria-label={`${product.brand} ${product.name}, ₹${Number(
        product.discountedPrice
      ).toLocaleString('en-IN')}`}
    >
      <div className="pr-chip-media">
        <ProductImage
          product={product}
          src={product.image}
          fallbackSrc={product.fallbackImage}
          alt={`${product.brand} ${product.name}`}
          width={44}
          height={44}
          eager
          disableClothingCrop
          hideBadge
          className="pr-chip-thumb"
        />
      </div>

      <div className="pr-chip-info">
        <div className="pr-chip-top">
          <span className="pr-chip-brand">{product.brand}</span>
          {badgeText && (
            <span
              className={`pr-chip-badge ${
                discountPct > 0 ? 'badge-disc' : 'badge-best'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        <span className="pr-chip-name">{product.name}</span>
      </div>

      <span className="pr-chip-price">
        ₹{Number(product.discountedPrice).toLocaleString('en-IN')}
      </span>
    </Link>
  );
}

export default function PowerRoll({ paused = false, reducedMotion = false }) {
  const { products } = useStore();
  const trackLeftRef = useRef(null);
  const trackRightRef = useRef(null);
  const scrollTimerRef = useRef(0);

  const proteinItems = useMemo(
    () =>
      pickDiverseCategoryItems(
        products,
        'Protein',
        ['Whey', 'Whey Isolate', 'Mass Gainers', 'Plant Protein', 'Casein', 'Blends'],
        10
      ),
    [products]
  );

  const creatineItems = useMemo(
    () =>
      pickDiverseCategoryItems(
        products,
        'Performance',
        ['Creatine Monohydrate', 'Pre-Workout', 'BCAA', 'EAA', 'Electrolytes', 'Glutamine'],
        10
      ),
    [products]
  );

  // Subtle scroll-linked speedup via Web Animations playbackRate (transform-only, 60fps)
  useEffect(() => {
    if (reducedMotion || paused) return undefined;

    const setRate = (rate) => {
      [trackLeftRef.current, trackRightRef.current].forEach((el) => {
        if (!el || typeof el.getAnimations !== 'function') return;
        el.getAnimations().forEach((anim) => {
          try {
            anim.playbackRate = rate;
          } catch {
            // ignore unsupported browsers
          }
        });
      });
    };

    const onScroll = () => {
      setRate(2.2);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => {
        setRate(1);
      }, 180);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      setRate(1);
    };
  }, [paused, reducedMotion]);

  const passes = reducedMotion ? [0] : [0, 1];

  const renderRowGroup = (items, variant, wordText, iconName, viewAllTo, viewAllLabel, passIdx) => {
    const isDuplicate = passIdx > 0;
    return (
      <div
        key={passIdx}
        className="pr-group"
        aria-hidden={isDuplicate}
      >
        {items.map((item, idx) => (
          <React.Fragment key={`${passIdx}-${item.id}`}>
            <ProductChip
              product={item}
              variant={variant}
              tabDisabled={isDuplicate}
            />
            {(idx + 1) % 3 === 0 && (
              <span className={`pr-divider-word pr-word-${variant}`} aria-hidden="true">
                <Icon
                  name={iconName}
                  size={18}
                  tone={variant === 'protein' ? 'purple' : 'gold'}
                />
                <span>{wordText}</span>
              </span>
            )}
          </React.Fragment>
        ))}

        <Link
          to={viewAllTo}
          tabIndex={isDuplicate ? -1 : undefined}
          className={`pr-view-all pr-view-${variant}`}
          onClick={(e) => e.stopPropagation()}
        >
          <span>{viewAllLabel}</span>
          <Icon name="ArrowRight" size={14} tone={variant === 'protein' ? 'light' : 'dark'} />
        </Link>
      </div>
    );
  };

  return (
    <section
      className={`power-roll${paused ? ' pr-paused' : ''}${
        reducedMotion ? ' pr-reduced' : ''
      }`}
      data-cursor="pause"
      aria-label="Protein Power and Creatine Power Live Showcase"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="pr-top-glow-line" aria-hidden="true" />

      <div className="pr-rows-stack">
        {/* Row 1: PROTEIN POWER (scrolls left) */}
        <div className="pr-row pr-row-left" aria-label="Protein supplements showcase">
          <div ref={trackLeftRef} className="pr-track pr-track-left">
            {passes.map((passIdx) =>
              renderRowGroup(
                proteinItems,
                'protein',
                'PROTEIN POWER',
                'Beef',
                '/shop?category=Protein',
                'VIEW ALL PROTEIN',
                passIdx
              )
            )}
          </div>
        </div>

        {/* Row 2: CREATINE POWER (scrolls right) */}
        <div className="pr-row pr-row-right" aria-label="Creatine and performance showcase">
          <div ref={trackRightRef} className="pr-track pr-track-right">
            {passes.map((passIdx) =>
              renderRowGroup(
                creatineItems,
                'creatine',
                'CREATINE POWER',
                'Zap',
                '/shop?category=Performance&sub=Creatine%20Monohydrate',
                'VIEW ALL CREATINE',
                passIdx
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

