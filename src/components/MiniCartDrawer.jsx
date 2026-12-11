import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import ProductImage from './ProductImage';
import { useStore } from '../context/StoreContext';
import useOverlayClass from '../hooks/useOverlayClass';
import './MiniCartDrawer.css';

export default function MiniCartDrawer() {
  const {
    cart,
    miniCartOpen,
    setMiniCartOpen,
    cartSubtotal,
    couponDiscount,
    deliveryCharge,
    finalAmount,
    updateCartQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();
  useOverlayClass('mini-cart', miniCartOpen);

  if (!miniCartOpen) return null;

  const goTo = (path) => {
    setMiniCartOpen(false);
    navigate(path);
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
      onClick={() => setMiniCartOpen(false)}
    >
      <aside className="mini-cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="ShoppingCart" size={20} tone="neon" chip chipSize="sm" />
            <div>
              <strong>Your Cart</strong>
              <span>{cart.reduce((s, i) => s + i.quantity, 0)} items</span>
            </div>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close mini cart"
            title="Close mini cart"
            onClick={() => setMiniCartOpen(false)}
          >
            <Icon name="X" size={20} tone="dark" />
          </button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="empty-state">
              <Icon name="ShoppingBag" size={32} tone="purple" chip chipSize="lg" />
              <h3>Your bag is empty</h3>
              <p style={{ fontSize: 'var(--fs-sm)', opacity: 0.72 }}>
                Explore 130+ Indian-market supplements, apparel, and iron gear.
              </p>
              <button
                type="button"
                className="btn-neon"
                onClick={() => goTo('/shop')}
              >
                Shop Now
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="mini-cart-row">
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  width={72}
                  height={72}
                  hideBadge
                  style={{ width: '72px', height: '72px', borderRadius: '10px' }}
                />
                <div className="mini-cart-meta">
                  <span className="mini-cart-brand">{item.brand}</span>
                  <Link
                    to={`/product/${item.id}`}
                    onClick={() => setMiniCartOpen(false)}
                    className="mini-cart-name"
                  >
                    {item.name}
                  </Link>
                  <div className="mini-cart-controls">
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
                    <strong>
                      ₹{(item.discountedPrice * item.quantity).toLocaleString('en-IN')}
                    </strong>
                    <button
                      type="button"
                      className="mini-remove"
                      aria-label="Remove item"
                      title="Remove item"
                      onClick={() => removeFromCart(item.id)}
                    >
                      <Icon name="Trash2" size={16} tone="sale" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-foot">
            <div className="drawer-totals">
              <div>
                <span>Subtotal</span>
                <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
              </div>
              {couponDiscount > 0 && (
                <div style={{ color: 'var(--color-neon-green-dark)' }}>
                  <span>Coupon Discount</span>
                  <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div>
                <span>Delivery</span>
                <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}</span>
              </div>
              <div className="drawer-grand">
                <strong>Final Total</strong>
                <strong>₹{finalAmount.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <div className="drawer-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => goTo('/cart')}
              >
                Full Cart &amp; Coupons
              </button>
              <button
                type="button"
                className="btn-neon drawer-checkout-btn"
                onClick={() => goTo('/checkout')}
              >
                CHECKOUT
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

