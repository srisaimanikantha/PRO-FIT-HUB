import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import Icon from './Icon';
import ProductImage from './ProductImage';
import { selectFeaturedSpotlightData } from '../data/heroGearSelector';
import '../styles/featured-spotlight.css';

// Slugs whose static PNG/WebP file is missing — never surface broken images in the spotlight.
const KNOWN_MISSING_SLUGS = new Set([
  'as-it-is-nutrition-atom-fury-pre-workout',
  'avvatar-nitro-energy-pre-workout',
  'nakpro-impact-mass-gainer-3kg',
  'strauss-rubber-hex-dumbbell-pair-15kg-x-2',
  'strauss-5ft-chrome-barbell-rod-20kg-plates',
  'protoner-1-litre-insulated-gym-water-bottle',
]);

const AUTO_CYCLE_MS = 3500;
const EXIT_DURATION_MS = 440;

function formatPriceINR(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

function getProductPrice(product) {
  if (!product) return 0;
  return Number(product.discountedPrice ?? product.price ?? product.originalPrice) || 0;
}

function getDiscountPct(product) {
  if (!product) return 0;
  const price = getProductPrice(product);
  const mrp = Number(product.originalPrice ?? product.mrp) || 0;
  if (mrp > price && price > 0) {
    return Math.round(((mrp - price) / mrp) * 100);
  }
  if (Number(product.discount) > 0) return Math.round(product.discount);
  return 0;
}

function SpotlightVisual({ product, useCutout, cutoutSrc, onCutoutError, isSatellite = false }) {
  const isCustomUpload =
    typeof product.image === 'string' && product.image.startsWith('data:image/');

  if (useCutout && !isCustomUpload) {
    return (
      <img
        src={cutoutSrc}
        alt={product.name}
        width={isSatellite ? 82 : 240}
        height={isSatellite ? 82 : 240}
        loading="eager"
        decoding="async"
        className={isSatellite ? 'fs-sat-cutout' : 'fs-cutout-img'}
        onError={() => onCutoutError(product.id)}
      />
    );
  }

  return (
    <div className={isSatellite ? 'fs-sat-disc' : 'fs-disc'}>
      <ProductImage
        product={product}
        src={product.image}
        alt={product.name}
        width={isSatellite ? 64 : 200}
        height={isSatellite ? 64 : 200}
        eager
        disableClothingCrop
        hideBadge
        className="fs-disc-img"
      />
    </div>
  );
}

export default function FeaturedSpotlight({
  paused = false,
  reducedMotion = false,
  isMobile = false,
  isTablet = false,
}) {
  const { products } = useStore();
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState(null);
  const [hasCycled, setHasCycled] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [cutoutFailed, setCutoutFailed] = useState({});
  const exitTimerRef = useRef(null);

  const maxSatellites = isMobile ? 2 : isTablet ? 3 : 4;

  const { mainItems, satellites } = useMemo(
    () =>
      selectFeaturedSpotlightData(products, {
        missingSlugs: KNOWN_MISSING_SLUGS,
        maxSatellites,
      }),
    [products, maxSatellites]
  );

  // Clamp active index if admin disables products dynamically.
  const safeActiveIdx = mainItems.length > 0 ? activeIdx % mainItems.length : 0;

  const handleCutoutError = (productId) => {
    setCutoutFailed((prev) => (prev[productId] ? prev : { ...prev, [productId]: true }));
  };

  const transitionToIndex = (nextIndex) => {
    if (mainItems.length <= 1) return;
    const normalized = ((nextIndex % mainItems.length) + mainItems.length) % mainItems.length;
    if (normalized === safeActiveIdx) return;

    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);

    if (!reducedMotion) {
      setPrevIdx(safeActiveIdx);
      setHasCycled(true);
      exitTimerRef.current = setTimeout(() => {
        setPrevIdx(null);
      }, EXIT_DURATION_MS);
    } else {
      setPrevIdx(null);
    }

    setActiveIdx(normalized);
  };

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Auto-rotate every 3.5s; pause on hover, focus, offscreen/hidden tab, or reduced motion.
  useEffect(() => {
    if (paused || reducedMotion || isInteracting || mainItems.length <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((curr) => {
        const currentSafe = curr % mainItems.length;
        const next = (currentSafe + 1) % mainItems.length;
        setPrevIdx(currentSafe);
        setHasCycled(true);
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(() => setPrevIdx(null), EXIT_DURATION_MS);
        return next;
      });
    }, AUTO_CYCLE_MS);

    return () => clearInterval(id);
  }, [paused, reducedMotion, isInteracting, mainItems.length]);

  const activeItem = mainItems[safeActiveIdx];
  if (!activeItem) return null;

  const exitingItem = prevIdx !== null && prevIdx !== safeActiveIdx ? mainItems[prevIdx] : null;
  const activeProduct = activeItem.product;
  const activeCutoutSrc = `/images/hero-cutouts/${activeProduct.slug}.webp`;
  const activeUsesCutout = !cutoutFailed[activeProduct.id];
  const discountPct = getDiscountPct(activeProduct);

  const stageStyle = {
    '--fs-accent': activeItem.theme.color,
    '--fs-glow': activeItem.theme.glow,
  };

  return (
    <div
      className={`fs-stage${paused ? ' is-paused' : ''}`}
      style={stageStyle}
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocus={() => setIsInteracting(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsInteracting(false);
        }
      }}
    >
      <div className="fs-arena-canvas">
        {/* Outlined 8% Opacity Category Word Synced Behind Product */}
        <div className="fs-bg-word-wrap" aria-hidden="true">
          <span key={`${activeProduct.id}-word`} className="fs-bg-word">
            {activeItem.categoryWord}
          </span>
        </div>

        {/* Centerpiece Rotating Best-Seller + Mirrored Reflection + Platform */}
        <div className="fs-main-anchor">
          <div className="fs-main-parallax">
            <div className="fs-main-entrance">
              <div className="fs-main-float">
                {exitingItem && (
                  <div
                    key={`exit-${exitingItem.product.id}`}
                    className="fs-main-slide fs-main-slide--exit"
                    aria-hidden="true"
                  >
                    <SpotlightVisual
                      product={exitingItem.product}
                      useCutout={!cutoutFailed[exitingItem.product.id]}
                      cutoutSrc={`/images/hero-cutouts/${exitingItem.product.slug}.webp`}
                      onCutoutError={handleCutoutError}
                    />
                  </div>
                )}

                <div
                  key={`active-${activeProduct.id}`}
                  className={`fs-main-slide ${
                    hasCycled && !reducedMotion ? 'fs-main-slide--enter' : 'fs-main-slide--static'
                  }`}
                >
                  <Link
                    to={`/product/${activeProduct.id}`}
                    className="fs-main-link"
                    data-cursor="view"
                    aria-label={`${activeProduct.name} by ${activeProduct.brand}, ${formatPriceINR(
                      getProductPrice(activeProduct)
                    )}`}
                  >
                    <SpotlightVisual
                      product={activeProduct}
                      useCutout={activeUsesCutout}
                      cutoutSrc={activeCutoutSrc}
                      onCutoutError={handleCutoutError}
                    />
                  </Link>
                </div>
              </div>
            </div>

            {/* Soft Mirror Reflection */}
            <div className="fs-reflection" aria-hidden="true">
              {activeUsesCutout && !activeProduct.image?.startsWith('data:image/') ? (
                <img
                  src={activeCutoutSrc}
                  alt=""
                  className="fs-reflection-img"
                  loading="eager"
                />
              ) : (
                <div className="fs-reflection-disc" />
              )}
            </div>

            {/* Pulsing Circular Display Platform */}
            <div className="fs-platform" aria-hidden="true">
              <div className="fs-platform-ring" />
              <div className="fs-platform-core" />
            </div>
          </div>
        </div>

        {/* 4 Floating Corner Satellite Products */}
        {satellites.map((sat, idx) => {
          const satProduct = sat.product;
          const satCutoutSrc = `/images/hero-cutouts/${satProduct.slug}.webp`;
          const satUsesCutout = !cutoutFailed[satProduct.id];

          return (
            <div
              key={satProduct.id}
              className={`fs-sat fs-sat--${idx}`}
              style={{
                '--sat-accent': sat.theme.color,
                '--sat-glow': sat.theme.glow,
              }}
            >
              <div className="fs-sat-parallax">
                <div className="fs-sat-drift">
                  <Link
                    to={`/product/${satProduct.id}`}
                    className="fs-sat-link"
                    data-cursor="view"
                    aria-label={`${satProduct.name} — ${formatPriceINR(getProductPrice(satProduct))}`}
                  >
                    <SpotlightVisual
                      product={satProduct}
                      useCutout={satUsesCutout}
                      cutoutSrc={satCutoutSrc}
                      onCutoutError={handleCutoutError}
                      isSatellite
                    />
                    <span className="fs-sat-tooltip" aria-hidden="true">
                      {satProduct.name}
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Synced Info Tag Next to Centerpiece (Desktop/Tablet); Below on Mobile */}
      <div key={`tag-${activeProduct.id}`} className="fs-info-tag">
        <div className="fs-tag-top">
          <span className="fs-tag-brand">{activeProduct.brand}</span>
          {discountPct > 0 && <span className="fs-tag-discount">-{discountPct}%</span>}
        </div>
        <p className="fs-tag-name" title={activeProduct.name}>
          {activeProduct.name}
        </p>
        <div className="fs-tag-bottom">
          <span className="fs-tag-price">{formatPriceINR(getProductPrice(activeProduct))}</span>
          <Link to={`/product/${activeProduct.id}`} className="fs-shop-btn">
            <span>SHOP</span>
            <Icon name="ArrowRight" size={14} tone="dark" />
          </Link>
        </div>
      </div>

      {/* Interactive Dot Indicators */}
      {mainItems.length > 1 && (
        <div className="fs-dots" role="tablist" aria-label="Featured spotlight products">
          {mainItems.map((item, idx) => {
            const isCurrent = idx === safeActiveIdx;
            return (
              <button
                key={item.product.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Show ${item.product.name}`}
                className={`fs-dot${isCurrent ? ' fs-dot--active' : ''}`}
                style={{
                  '--dot-color': item.theme.color,
                  '--dot-glow': item.theme.glow,
                }}
                onClick={() => transitionToIndex(idx)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
