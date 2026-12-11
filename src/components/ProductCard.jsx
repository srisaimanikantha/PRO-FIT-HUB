import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import ProductImage from './ProductImage';
import { useStore } from '../context/StoreContext';
import './ProductCard.css';

export function spawnFlyToCart(sourceEl) {
  if (!sourceEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const rect = sourceEl.getBoundingClientRect();
  const cartIcon = document.querySelector('[aria-label*="Open shopping cart"]');
  if (!cartIcon) return;
  const target = cartIcon.getBoundingClientRect();

  const dot = document.createElement('div');
  dot.className = 'fly-to-cart-dot';
  dot.style.left = `${rect.left + rect.width / 2}px`;
  dot.style.top = `${rect.top + rect.height / 2}px`;
  document.body.appendChild(dot);

  requestAnimationFrame(() => {
    const dx = target.left - rect.left;
    const dy = target.top - rect.top;
    dot.style.transform = `translate(${dx}px, ${dy}px) scale(0.4)`;
    dot.style.opacity = '0.2';
  });

  setTimeout(() => dot.remove(), 650);
}

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const isWishlisted = wishlist.includes(product.id);
  const discountPct =
    product.originalPrice > product.discountedPrice
      ? Math.round(
        ((product.originalPrice - product.discountedPrice) /
          product.originalPrice) *
        100
      )
      : 0;

  const isBestseller = product.tags?.includes('bestseller');
  const isNew = product.tags?.includes('new');
  const isLowStock = product.stock > 0 && product.stock <= 10;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: -(py - 0.5) * 8,
      ry: (px - 0.5) * 8,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <article
      className="pcard card-light"
      data-cursor="view"
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        '--glare-x': `${tilt.gx}%`,
        '--glare-y': `${tilt.gy}%`,
      }}
    >
      <div className="pcard-glare" aria-hidden="true" />

      <div className="pcard-media">
        <Link to={`/product/${product.id}`} className="pcard-img-wrap">
          <ProductImage
            product={product}
            src={product.image}
            fallbackSrc={product.fallbackImage}
            alt={`${product.brand} ${product.name}`}
            width={400}
            height={400}
          />
          <div className="pcard-reflection" aria-hidden="true">
            <ProductImage
              product={product}
              src={product.image}
              fallbackSrc={product.fallbackImage}
              alt=""
              hideBadge
              width={400}
              height={400}
            />
          </div>
        </Link>

        <div className="pcard-badges">
          {discountPct > 0 && (
            <span className="badge badge-sale">-{discountPct}%</span>
          )}
          {isBestseller && (
            <span className="badge badge-gold">
              <Icon name="Flame" size={16} tone="dark" /> Best Seller
            </span>
          )}
          {isNew && !isBestseller && (
            <span className="badge badge-tech">
              <Icon name="Sparkles" size={16} tone="white" /> New
            </span>
          )}
        </div>

        <button
          type="button"
          className={`pcard-wish ${isWishlisted ? 'active' : ''}`}
          data-cursor="wishlist"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => toggleWishlist(product)}
        >
          <Icon
            name="Heart"
            size={16}
            tone={isWishlisted ? 'sale' : 'white'}
            fill={isWishlisted ? '#ff3b4e' : 'none'}
          />
        </button>
      </div>

      <div className="pcard-body">
        <div className="pcard-meta">
          <div className="pcard-brand-group">
            <span className="pcard-brand">{product.brand}</span>
            {product.isSupplement && product.isVeg && (
              <span
                className="pcard-veg-icon"
                title="Vegetarian formula"
                aria-label="Vegetarian"
              >
                <Icon name="Leaf" size={16} tone="neon" />
              </span>
            )}
          </div>
          <span className="pcard-rating">
            <Icon name="Star" size={16} tone="gold" fill="#f5b942" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="pcard-title-link"
          title={product.name}
        >
          <h3>{product.name}</h3>
        </Link>

        <span className="pcard-cat">
          {product.category} • {product.subcategory}
        </span>

        <div className="pcard-price-row">
          <strong className="pcard-price">
            ₹{product.discountedPrice.toLocaleString('en-IN')}
          </strong>
          {product.originalPrice > product.discountedPrice && (
            <span className="pcard-mrp">
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          )}
          {product.stock <= 0 ? (
            <span className="badge badge-sale" style={{ marginLeft: 'auto' }}>
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="pcard-stock low">
              <Icon name="AlertTriangle" size={16} tone="orange" /> {product.stock} left
            </span>
          ) : (
            <span className="pcard-stock ok">In Stock</span>
          )}
        </div>

        <div className="pcard-actions">
          <button
            type="button"
            className="btn-neon pcard-add"
            data-cursor="cart"
            disabled={product.stock <= 0}
            aria-label={`Add ${product.name} to cart`}
            onClick={(e) => {
              spawnFlyToCart(e.currentTarget);
              addToCart(product, 1);
            }}
          >
            <Icon name="ShoppingCart" size={16} tone="dark" />
            <span className="pcard-add-full">Add to Cart</span>
            <span className="pcard-add-short" aria-hidden="true">ADD</span>
          </button>

          <Link
            to={`/product/${product.id}`}
            className="btn-ghost pcard-view"
            aria-label={`View details for ${product.name}`}
            title="View details & AI assistant"
          >
            <Icon name="Eye" size={16} tone="purple" />
          </Link>
        </div>
      </div>
    </article>
  );
}

