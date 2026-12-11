import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductImage from '../components/ProductImage';
import { useStore } from '../context/StoreContext';

export default function Cart() {
  const {
    cart,
    coupons,
    cartSubtotal,
    cartProductSavings,
    appliedCoupon,
    couponDiscount,
    deliveryCharge,
    finalAmount,
    updateCartQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [couponErr, setCouponErr] = useState('');

  const handleApply = (e) => {
    e.preventDefault();
    setCouponErr('');
    const res = applyCoupon(couponCode);
    if (!res.ok) setCouponErr(res.error);
    else setCouponCode('');
  };

  const handleQuickApply = (code) => {
    setCouponErr('');
    if (appliedCoupon && appliedCoupon.code !== code) removeCoupon();
    const res = applyCoupon(code);
    if (!res.ok) setCouponErr(res.error);
  };

  if (cart.length === 0) {
    return (
      <div className="section-silver" style={{ padding: '72px 0' }}>
        <div className="container empty-state card-light" style={{ maxWidth: '520px' }}>
          <Icon name="ShoppingCart" size={32} tone="purple" chip chipSize="lg" />
          <h2>Your Cart Is Empty</h2>
          <p style={{ color: 'var(--text-muted-light)' }}>
            Add proteins, creatine, apparel, or iron equipment to unlock FIT500,
            WELCOME10, BEAST15, or GEAR200 savings.
          </p>
          <Link to="/shop" className="btn-neon">
            Explore Shop <Icon name="ArrowRight" size={16} tone="dark" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section-silver" style={{ padding: '32px 0 80px' }}>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>Shopping Cart</span>
        </nav>

        <div className="section-header">
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
              PRO-FIT HUB BAG
            </span>
            <h1 className="section-title">SHOPPING CART</h1>
          </div>
          <Link to="/shop" className="btn-ghost">
            Continue Shopping
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {/* Cart Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {cart.map((item) => (
              <div
                key={item.id}
                className="card-light"
                style={{
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <Link to={`/product/${item.id}`}>
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    width={88}
                    height={88}
                    hideBadge
                    style={{ width: '88px', height: '88px', borderRadius: '10px' }}
                  />
                </Link>
                <div style={{ flex: 1, minWidth: '170px' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      color: 'var(--color-purple)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {item.brand}
                  </span>
                  <Link to={`/product/${item.id}`}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{item.name}</h3>
                  </Link>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                    <strong>₹{item.discountedPrice.toLocaleString('en-IN')}</strong>
                    {item.originalPrice > item.discountedPrice && (
                      <span
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-muted-light)',
                          textDecoration: 'line-through',
                        }}
                      >
                        ₹{item.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="mini-qty">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateCartQuantity(item.id, -1)}
                    >
                      <Icon name="Minus" size={16} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateCartQuantity(item.id, 1)}
                    >
                      <Icon name="Plus" size={16} />
                    </button>
                  </div>
                  <strong style={{ minWidth: '78px', textAlign: 'right' }}>
                    ₹{(item.discountedPrice * item.quantity).toLocaleString('en-IN')}
                  </strong>
                  <button
                    type="button"
                    aria-label="Remove item"
                    title="Remove item"
                    onClick={() => removeFromCart(item.id)}
                  >
                    <Icon name="Trash2" size={20} tone="sale" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary & Coupons */}
          <aside
            className="card-light"
            style={{
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              maxWidth: '460px',
            }}
          >
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
              ORDER SUMMARY
            </h2>

            <form onSubmit={handleApply} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Coupon code (FIT500, WELCOME10...)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
              />
              <button type="submit" className="btn-gold" style={{ padding: '10px 16px' }}>
                Apply
              </button>
            </form>

            {couponErr && (
              <p style={{ color: 'var(--color-red)', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
                {couponErr}
              </p>
            )}

            {appliedCoupon && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(34, 255, 136, 0.14)',
                  border: '1px solid rgba(16, 185, 96, 0.4)',
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 700,
                }}
              >
                <span>
                  {appliedCoupon.code} applied (-₹{couponDiscount.toLocaleString('en-IN')})
                </span>
                <button
                  type="button"
                  aria-label="Remove coupon"
                  onClick={removeCoupon}
                >
                  <Icon name="X" size={16} tone="sale" />
                </button>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {coupons
                .filter((c) => c.enabled)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${appliedCoupon?.code === c.code ? 'active' : ''}`}
                    onClick={() => handleQuickApply(c.code)}
                  >
                    {c.code} (Min ₹{c.minPurchase})
                  </button>
                ))}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                paddingTop: '12px',
                borderTop: '1px solid var(--border-light)',
                fontSize: 'var(--fs-sm)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#098e49' }}>
                <span>Catalog Savings</span>
                <span>-₹{cartProductSavings.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-purple)' }}>
                <span>Coupon Discount</span>
                <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Delivery (Free ≥ ₹999)</span>
                <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-light)',
                  fontSize: '1.2rem',
                  fontWeight: 800,
                }}
              >
                <span>Final Total</span>
                <span>₹{finalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-neon"
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout <Icon name="ArrowRight" size={16} tone="dark" />
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}

