import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import './ProductImage.css';

const CATEGORY_FALLBACK_THEME = {
  Protein: {
    icon: 'Beef',
    gradient: 'linear-gradient(145deg, #4c1d95 0%, #2563eb 100%)',
  },
  Performance: {
    icon: 'Zap',
    gradient: 'linear-gradient(145deg, #0891b2 0%, #2563eb 100%)',
  },
  Health: {
    icon: 'HeartPulse',
    gradient: 'linear-gradient(145deg, #047857 0%, #0d9488 100%)',
  },
  Clothing: {
    icon: 'Shirt',
    gradient: 'linear-gradient(145deg, #9d174d 0%, #7c3aed 100%)',
  },
  Shoes: {
    icon: 'Footprints',
    gradient: 'linear-gradient(145deg, #ea580c 0%, #dc2626 100%)',
  },
  Equipment: {
    icon: 'Dumbbell',
    gradient: 'linear-gradient(145deg, #b45309 0%, #ea580c 100%)',
  },
  Accessories: {
    icon: 'Backpack',
    gradient: 'linear-gradient(145deg, #334155 0%, #0891b2 100%)',
  },
};

const FLAT_LAY_CLOTHING_FILES = [
  'puma-drycell-performance-training-t-shirt.webp',
  'adidas-techfit-compression-gym-t-shirt.webp',
];

const WARNED_MISSING_KEYS = new Set();

function resolveCropClass(category, subcategory, src) {
  if (category !== 'Clothing') return 'prod-img-contain';
  if (typeof src === 'string') {
    if (src.startsWith('data:image/')) return 'prod-img-contain';
    if (FLAT_LAY_CLOTHING_FILES.some((f) => src.includes(f))) {
      return 'prod-img-contain';
    }
  }
  const sub = String(subcategory || '').toLowerCase();
  if (
    sub.includes('short') ||
    sub.includes('track pant') ||
    sub.includes('jogger')
  ) {
    return 'prod-img-cover-bottom';
  }
  return 'prod-img-cover-top';
}

function isUsableFallbackUrl(url, primarySrc) {
  if (!url || typeof url !== 'string' || url === primarySrc) return false;
  if (url.endsWith('.svg')) return false;
  return true;
}

export default function ProductImage({
  src,
  fallbackSrc,
  alt = 'Product image',
  width = 400,
  height = 400,
  className = '',
  hideBadge = false,
  eager = false,
  style = {},
  fallback = null,
  product = null,
  productId,
  productName,
  brand,
  category,
  subcategory,
  disableClothingCrop = false,
  onMissingChange,
}) {
  const effId = productId ?? product?.id ?? '';
  const effName = productName ?? product?.name ?? alt;
  const effBrand = brand ?? product?.brand ?? '';
  const effCategory = category ?? product?.category ?? 'Equipment';
  const effSubcategory = subcategory ?? product?.subcategory ?? '';

  const validSecondary = isUsableFallbackUrl(fallbackSrc, src) ? fallbackSrc : null;
  const [activeSrc, setActiveSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);
  const [missing, setMissing] = useState(!src);
  const imgRef = useRef(null);

  useEffect(() => {
    setActiveSrc(src);
    setMissing(!src);
    setLoaded(false);
  }, [src, fallbackSrc]);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  useEffect(() => {
    if (typeof onMissingChange === 'function') {
      onMissingChange(Boolean(missing), effId);
    }
  }, [missing, effId, onMissingChange]);

  useEffect(() => {
    if (!missing) return;
    const expected = src || '(empty image path)';
    const key = `${effId}|${expected}`;
    if (!WARNED_MISSING_KEYS.has(key)) {
      WARNED_MISSING_KEYS.add(key);
      console.warn('Missing image', effId || 'unknown', expected);
    }
  }, [missing, effId, src]);

  const theme =
    CATEGORY_FALLBACK_THEME[effCategory] || CATEGORY_FALLBACK_THEME.Equipment;
  const cropClass = disableClothingCrop
    ? 'prod-img-contain'
    : resolveCropClass(effCategory, effSubcategory, activeSrc);

  if (missing || !activeSrc) {
    const isTinyThumb = Number(width) <= 64 || hideBadge;
    return (
      <div
        className={`prod-img-box prod-img-empty ${className}`.trim()}
        style={{ background: theme.gradient, ...style }}
        role="img"
        aria-label={alt}
      >
        {fallback ? (
          fallback
        ) : (
          <div className={`prod-neutral-fallback ${isTinyThumb ? 'compact' : ''}`}>
            <div className="prod-fallback-icon">
              <Icon
                name={theme.icon}
                size={isTinyThumb ? 20 : 32}
                tone="white"
              />
            </div>
            {!isTinyThumb && (
              <>
                {effBrand && (
                  <span className="prod-fallback-brand">{effBrand}</span>
                )}
                <span className="prod-fallback-name" title={effName}>
                  {effName}
                </span>
                <span className="prod-fallback-tag">Photo coming soon</span>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`prod-img-box ${className}`.trim()} style={style}>
      {!loaded && <div className="prod-img-skeleton skeleton" aria-hidden="true" />}

      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (validSecondary && activeSrc !== validSecondary) {
            setActiveSrc(validSecondary);
            setLoaded(false);
          } else {
            setMissing(true);
            setLoaded(true);
          }
        }}
        className={`prod-img-el ${cropClass} ${loaded ? 'ready' : ''}`}
      />
    </div>
  );
}
