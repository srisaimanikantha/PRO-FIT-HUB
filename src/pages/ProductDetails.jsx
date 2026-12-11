import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Product3DViewer from '../components/Product3DViewer';
import ProductCard, { spawnFlyToCart } from '../components/ProductCard';
import ChatPanel from '../components/ai/ChatPanel';
import { useStore } from '../context/StoreContext';
import '../styles/product.css';

export default function ProductDetails() {
  const { id } = useParams();
  const { products, addToCart, toggleWishlist, wishlist } = useStore();
  const product = products.find((p) => p.id === id);

  const [qty, setQty] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [openAccordion, setOpenAccordion] = useState('ingredients');

  if (!product) {
    return (
      <div className="section-silver" style={{ padding: '80px 0' }}>
        <div className="container empty-state card-light">
          <Icon name="AlertTriangle" size={32} tone="sale" chip chipSize="lg" />
          <h2>Product Not Found</h2>
          <p>This product may have been removed or edited by Admin.</p>
          <Link to="/shop" className="btn-neon">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const discountPct =
    product.originalPrice > product.discountedPrice
      ? Math.round(
          ((product.originalPrice - product.discountedPrice) /
            product.originalPrice) *
            100
        )
      : 0;

  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const accordionItems = [
    {
      key: 'ingredients',
      title: product.isSupplement ? 'Ingredients & Label Info' : 'Materials & Build Specs',
      body: product.ingredients,
    },
    ...(product.nutrition
      ? [
          {
            key: 'nutrition',
            title: `Sample Nutrition Facts (${product.nutrition.servingSize})`,
            body: `Calories: ${product.nutrition.calories} | Protein: ${product.nutrition.protein} | Carbs: ${product.nutrition.carbs} | Fat: ${product.nutrition.fat}. ${product.nutrition.note || ''}`,
          },
        ]
      : []),
    {
      key: 'usage',
      title: 'How to Use / Care',
      body: product.usage,
    },
    {
      key: 'warnings',
      title: 'Suitable For & Warnings',
      body: `${product.suitableFor} ${product.warnings}`,
    },
    {
      key: 'shipping',
      title: 'Delivery & Returns',
      body: product.shippingReturns,
    },
  ];

  return (
    <div className="section-silver product-details-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/shop">Shop</Link>
          <span>/</span>
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>
            {product.category}
          </Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        {/* Main 3-Column Showcase: 3D Viewer | Product Info | Ask PRO-FIT AI */}
        <div className="pd-3col-layout">
          <div className="pd-viewer-col">
            <Product3DViewer product={product} />
          </div>

          <div className="pd-info-col card-light">
            <div className="pd-top-badges">
              <span className="badge badge-tech">{product.brand}</span>
              <span className="badge badge-cyan">{product.subcategory}</span>
              {product.isSupplement && product.isVeg && (
                <span className="badge badge-veg">
                  <Icon name="Leaf" size={16} tone="neon" /> Vegetarian
                </span>
              )}
            </div>

            <h1 className="pd-title">{product.name}</h1>

            <div className="pd-rating-line">
              <span className="pd-stars">
                <Icon name="Star" size={16} tone="gold" fill="#f5b942" />
                <strong>{product.rating.toFixed(1)}</strong>
              </span>
              <span>({product.reviewsCount} sample reviews)</span>
              <span
                className={`pd-stock ${product.stock > 0 ? 'ok' : 'out'}`}
              >
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            <div className="pd-price-box">
              <strong className="pd-price-now">
                ₹{product.discountedPrice.toLocaleString('en-IN')}
              </strong>
              {product.originalPrice > product.discountedPrice && (
                <>
                  <span className="pd-price-mrp">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="badge badge-sale">SAVE {discountPct}%</span>
                </>
              )}
            </div>

            <p className="pd-desc">{product.description}</p>

            {product.variants?.length > 0 && (
              <div className="pd-variants">
                <span className="form-label">Select Variant / Size / Flavour</span>
                <div className="pd-variant-pills">
                  {product.variants.map((v, i) => (
                    <button
                      key={v}
                      type="button"
                      className={`chip ${selectedVariant === i ? 'active' : ''}`}
                      onClick={() => setSelectedVariant(i)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pd-buy-bar">
              <div className="mini-qty" style={{ height: '44px' }}>
                <button
                  type="button"
                  style={{ width: '36px', height: '44px' }}
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  <Icon name="Minus" size={16} />
                </button>
                <span style={{ minWidth: '28px', textAlign: 'center', fontWeight: 700 }}>
                  {qty}
                </span>
                <button
                  type="button"
                  style={{ width: '36px', height: '44px' }}
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQty((q) => Math.min(Math.max(1, product.stock), q + 1))
                  }
                >
                  <Icon name="Plus" size={16} />
                </button>
              </div>

              <button
                type="button"
                className="btn-neon"
                style={{ flex: 1 }}
                disabled={product.stock <= 0}
                onClick={(e) => {
                  spawnFlyToCart(e.currentTarget);
                  const chosenVariant =
                    product.variants?.[selectedVariant] || product.variants?.[0] || 'Standard';
                  addToCart({ ...product, selectedVariant: chosenVariant }, qty, true);
                }}
              >
                <Icon name="ShoppingCart" size={16} tone="dark" />
                Add to Cart
              </button>

              <button
                type="button"
                className="btn-ghost"
                aria-label="Toggle wishlist"
                title="Save to wishlist"
                onClick={() => toggleWishlist(product)}
              >
                <Icon
                  name="Heart"
                  size={20}
                  tone={isWishlisted ? 'sale' : 'purple'}
                  fill={isWishlisted ? '#ff3b4e' : 'none'}
                />
              </button>
            </div>

            {/* Highlights */}
            {product.highlights?.length > 0 && (
              <ul className="pd-highlights">
                {product.highlights.map((h, i) => (
                  <li key={i}>
                    <Icon name="CheckCircle2" size={16} tone="neon" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Accordion Details */}
            <div className="pd-accordions">
              {accordionItems.map((acc) => (
                <div key={acc.key} className="accordion-item">
                  <button
                    type="button"
                    className="accordion-trigger"
                    aria-expanded={openAccordion === acc.key}
                    onClick={() =>
                      setOpenAccordion((k) => (k === acc.key ? null : acc.key))
                    }
                  >
                    <span>{acc.title}</span>
                    <Icon
                      name={openAccordion === acc.key ? 'ChevronUp' : 'ChevronDown'}
                      size={16}
                      tone="purple"
                    />
                  </button>
                  {openAccordion === acc.key && (
                    <div className="accordion-body">{acc.body}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Ask PRO-FIT AI Side Panel */}
          <div className="pd-ai-col">
            <ChatPanel product={product} />
          </div>
        </div>

        {related.length > 0 && (
          <section style={{ marginTop: '64px' }}>
            <div className="section-header">
              <div>
                <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
                  SIMILAR GEAR
                </span>
                <h2 className="section-title">MORE IN {product.category}</h2>
              </div>
            </div>
            <div className="products-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Quick Add-to-Cart Bar */}
      <div className="pd-mobile-sticky-bar">
        <div>
          <strong style={{ fontSize: '1.1rem', display: 'block', lineHeight: 1 }}>
            ₹{product.discountedPrice.toLocaleString('en-IN')}
          </strong>
          <small style={{ fontSize: '0.7rem', color: 'var(--color-gold-light)' }}>
            {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
          </small>
        </div>
        <button
          type="button"
          className="btn-neon"
          disabled={product.stock <= 0}
          onClick={(e) => {
            spawnFlyToCart(e.currentTarget);
            addToCart(product, qty, true);
          }}
        >
          <Icon name="ShoppingCart" size={16} tone="dark" />
          Add to Cart
        </button>
      </div>
    </div>
  );
}

