import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductImage from '../components/ProductImage';
import useOverlayClass from '../hooks/useOverlayClass';
import { useAuth } from '../context/AuthContext';
import {
  useStore,
  UPI_APPS,
  NET_BANKING_BANKS,
  detectCardBrand,
  formatCardNumberDisplay,
  formatExpiryDisplay,
  isValidLuhn,
  isValidFutureExpiry,
  isValidUpiId,
} from '../context/StoreContext';
import '../styles/checkout-invoice.css';

const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI', icon: 'Smartphone', tone: 'neon' },
  { id: 'Credit / Debit Card', label: 'Credit / Debit Card', icon: 'CreditCard', tone: 'cyan' },
  { id: 'Net Banking', label: 'Net Banking', icon: 'Landmark', tone: 'purple' },
  { id: 'Cash on Delivery', label: 'Cash on Delivery', icon: 'Banknote', tone: 'gold' },
];

const INITIAL_CARD_INPUT = {
  number: '',
  nameOnCard: '',
  expiry: '',
  cvv: '',
};

export default function Checkout() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    deliveryCharge,
    finalAmount,
    placeOrder,
    notify,
  } = useStore();

  const defaultAddr = currentUser?.addresses?.[0];
  const [form, setForm] = useState({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    address: defaultAddr?.street || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    pinCode: defaultAddr?.pinCode || '',
    paymentMethod: 'UPI',
  });

  // Payment-specific inputs (card inputs stay ephemeral in state & are wiped after submit)
  const [upiId, setUpiId] = useState('');
  const [selectedUpiApp, setSelectedUpiApp] = useState('');
  const [cardInput, setCardInput] = useState(INITIAL_CARD_INPUT);
  const [selectedBank, setSelectedBank] = useState(NET_BANKING_BANKS[0]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [procStepIdx, setProcStepIdx] = useState(0);
  const submittedRef = useRef(false);
  const timersRef = useRef([]);

  useOverlayClass('checkout-processing', isProcessing);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const detectedBrand = detectCardBrand(cardInput.number);

  const validateAndBuildPaymentMeta = () => {
    if (form.paymentMethod === 'UPI') {
      const cleanUpi = upiId.trim();
      if (cleanUpi && !isValidUpiId(cleanUpi)) {
        return { error: 'Please enter a valid UPI ID (e.g. name@okaxis) or pick a UPI app.' };
      }
      if (!cleanUpi && !selectedUpiApp) {
        return { error: 'Enter a UPI ID (name@bank) or select a UPI app.' };
      }
      return {
        meta: {
          upiApp: selectedUpiApp || null,
          maskedCard: null,
          netBankingBank: null,
        },
      };
    }

    if (form.paymentMethod === 'Credit / Debit Card') {
      const digits = cardInput.number.replace(/\D/g, '');
      if (!isValidLuhn(digits)) {
        return { error: 'Please enter a valid card number.' };
      }
      if (!cardInput.nameOnCard.trim()) {
        return { error: 'Please enter the name on the card.' };
      }
      if (!isValidFutureExpiry(cardInput.expiry)) {
        return { error: 'Please enter a valid future expiry date (MM/YY).' };
      }
      if (!/^\d{3,4}$/.test(cardInput.cvv.trim())) {
        return { error: 'Please enter a valid 3 or 4-digit CVV.' };
      }
      const brand = detectCardBrand(digits) || 'Card';
      const last4 = digits.slice(-4);
      return {
        meta: {
          maskedCard: `${brand} •••• ${last4}`,
          upiApp: null,
          netBankingBank: null,
        },
      };
    }

    if (form.paymentMethod === 'Net Banking') {
      if (!selectedBank) {
        return { error: 'Please select a bank for Net Banking.' };
      }
      return {
        meta: {
          netBankingBank: selectedBank,
          maskedCard: null,
          upiApp: null,
        },
      };
    }

    return {
      meta: {
        maskedCard: null,
        upiApp: null,
        netBankingBank: null,
      },
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isProcessing || submittedRef.current) return;

    if (
      !form.fullName.trim() ||
      !form.email.includes('@') ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !/^\d{6}$/.test(form.pinCode.trim())
    ) {
      notify('Please complete all shipping fields including a 6-digit PIN code.', 'error');
      return;
    }

    const { error, meta } = validateAndBuildPaymentMeta();
    if (error) {
      notify(error, 'error');
      return;
    }

    // Snapshot shipping & non-sensitive payment metadata before clearing sensitive card fields
    const orderPayload = {
      ...form,
      ...meta,
    };

    // Never hold raw PAN, expiry, or CVV in memory or LocalStorage after validation
    setCardInput(INITIAL_CARD_INPUT);
    submittedRef.current = true;
    setIsProcessing(true);
    setProcStepIdx(0);

    const isCod = form.paymentMethod === 'Cash on Delivery';

    const finishOrder = () => {
      const order = placeOrder(orderPayload);
      setIsProcessing(false);
      if (order) {
        navigate(`/order-success/${order.id}`, { replace: true });
      } else {
        submittedRef.current = false;
      }
    };

    if (isCod) {
      timersRef.current.push(setTimeout(finishOrder, 1000));
    } else {
      timersRef.current.push(setTimeout(() => setProcStepIdx(1), 800));
      timersRef.current.push(setTimeout(() => setProcStepIdx(2), 1650));
      timersRef.current.push(setTimeout(finishOrder, 2500));
    }
  };

  if (cart.length === 0 && !isProcessing) {
    return (
      <div className="section-silver" style={{ padding: '72px 0' }}>
        <div className="container empty-state card-light" style={{ maxWidth: '500px' }}>
          <Icon name="ShoppingBag" size={32} tone="purple" chip chipSize="lg" />
          <h2>No Items to Checkout</h2>
          <Link to="/shop" className="btn-neon">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const isCod = form.paymentMethod === 'Cash on Delivery';
  const overlaySteps = isCod
    ? ['Placing your order']
    : ['Verifying details', 'Confirming payment', 'Placing your order'];

  return (
    <div className="section-silver" style={{ padding: '32px 0 80px' }}>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/cart">Cart</Link>
          <span>/</span>
          <span>Secure Checkout</span>
        </nav>

        <div className="section-header">
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
              SECURE CHECKOUT
            </span>
            <h1 className="section-title">SHIPPING &amp; PAYMENT</h1>
          </div>
          <span className="badge badge-success">
            <Icon name="ShieldCheck" size={16} tone="neon" /> 100% Secure Checkout
          </span>
        </div>

        <div className="checkout-grid">
          <form
            onSubmit={handleSubmit}
            className="card-light"
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}
          >
            <fieldset
              disabled={isProcessing}
              style={{
                border: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="chk-fullname">Full Name</label>
                <div className="input-with-icon">
                  <span className="input-lead-icon"><Icon name="User" size={16} /></span>
                  <input
                    id="chk-fullname"
                    type="text"
                    className="form-input"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="chk-email">Email</label>
                  <div className="input-with-icon">
                    <span className="input-lead-icon"><Icon name="Mail" size={16} /></span>
                    <input
                      id="chk-email"
                      type="email"
                      className="form-input"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="chk-phone">Phone</label>
                  <div className="input-with-icon">
                    <span className="input-lead-icon"><Icon name="Phone" size={16} /></span>
                    <input
                      id="chk-phone"
                      type="tel"
                      className="form-input"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="chk-address">Delivery Address</label>
                <div className="input-with-icon">
                  <span className="input-lead-icon"><Icon name="MapPin" size={16} /></span>
                  <input
                    id="chk-address"
                    type="text"
                    className="form-input"
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="chk-city">City</label>
                  <input
                    id="chk-city"
                    type="text"
                    className="form-input"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="chk-state">State</label>
                  <input
                    id="chk-state"
                    type="text"
                    className="form-input"
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="chk-pin">PIN Code</label>
                  <input
                    id="chk-pin"
                    type="text"
                    maxLength={6}
                    className="form-input"
                    value={form.pinCode}
                    onChange={(e) => setForm((f) => ({ ...f, pinCode: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="checkout-payment-panel">
                <span className="form-label" style={{ margin: 0 }}>
                  Payment Method
                </span>

                <div className="checkout-method-grid" role="radiogroup" aria-label="Payment Method">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const active = form.paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`checkout-method-btn ${active ? 'active' : ''}`}
                        onClick={() => setForm((f) => ({ ...f, paymentMethod: opt.id }))}
                      >
                        <Icon name={opt.icon} size={18} tone={opt.tone} chip chipSize="sm" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* UPI Subpanel */}
                {form.paymentMethod === 'UPI' && (
                  <div className="checkout-subpanel">
                    <div className="form-field">
                      <label className="form-label" htmlFor="chk-upi-id">
                        UPI ID (name@bank)
                      </label>
                      <input
                        id="chk-upi-id"
                        type="text"
                        className="form-input"
                        placeholder="e.g. athlete@okaxis"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <span className="form-label">Or choose a UPI app</span>
                      <div className="upi-app-chips">
                        {UPI_APPS.map((app) => (
                          <button
                            key={app}
                            type="button"
                            className={`chip ${selectedUpiApp === app ? 'active' : ''}`}
                            onClick={() =>
                              setSelectedUpiApp((prev) => (prev === app ? '' : app))
                            }
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Card Subpanel */}
                {form.paymentMethod === 'Credit / Debit Card' && (
                  <div className="checkout-subpanel">
                    <div className="form-field">
                      <label className="form-label" htmlFor="chk-card-num">
                        Card Number
                      </label>
                      <div className="card-number-row">
                        <input
                          id="chk-card-num"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={23}
                          className="form-input"
                          placeholder="4111 1111 1111 1111"
                          value={cardInput.number}
                          onChange={(e) =>
                            setCardInput((c) => ({
                              ...c,
                              number: formatCardNumberDisplay(e.target.value),
                            }))
                          }
                        />
                        {detectedBrand && (
                          <span className="card-brand-tag">{detectedBrand}</span>
                        )}
                      </div>
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="chk-card-name">
                        Name on Card
                      </label>
                      <input
                        id="chk-card-name"
                        type="text"
                        autoComplete="off"
                        className="form-input"
                        placeholder="Name printed on card"
                        value={cardInput.nameOnCard}
                        onChange={(e) =>
                          setCardInput((c) => ({ ...c, nameOnCard: e.target.value }))
                        }
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div className="form-field">
                        <label className="form-label" htmlFor="chk-card-exp">
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="chk-card-exp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={5}
                          className="form-input"
                          placeholder="MM/YY"
                          value={cardInput.expiry}
                          onChange={(e) =>
                            setCardInput((c) => ({
                              ...c,
                              expiry: formatExpiryDisplay(e.target.value),
                            }))
                          }
                        />
                      </div>
                      <div className="form-field">
                        <label className="form-label" htmlFor="chk-card-cvv">
                          CVV
                        </label>
                        <input
                          id="chk-card-cvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={4}
                          className="form-input"
                          placeholder="•••"
                          value={cardInput.cvv}
                          onChange={(e) =>
                            setCardInput((c) => ({
                              ...c,
                              cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Net Banking Subpanel */}
                {form.paymentMethod === 'Net Banking' && (
                  <div className="checkout-subpanel">
                    <div className="form-field">
                      <label className="form-label" htmlFor="chk-bank">
                        Select Bank
                      </label>
                      <select
                        id="chk-bank"
                        className="form-select"
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                      >
                        {NET_BANKING_BANKS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Cash on Delivery Subpanel */}
                {form.paymentMethod === 'Cash on Delivery' && (
                  <div className="checkout-subpanel">
                    <div className="checkout-cod-box">
                      <Icon name="Banknote" size={20} tone="gold" chip chipSize="sm" />
                      <span>
                        Pay ₹{finalAmount.toLocaleString('en-IN')} when your order arrives
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn-neon"
                disabled={isProcessing}
                style={{ minHeight: '48px' }}
              >
                <Icon
                  name={isProcessing ? 'Loader2' : 'ShieldCheck'}
                  size={16}
                  tone="dark"
                  className={isProcessing ? 'checkout-spin' : ''}
                />
                {isProcessing
                  ? 'Processing payment...'
                  : `Place Order — ₹${finalAmount.toLocaleString('en-IN')}`}
              </button>
            </fieldset>
          </form>

          <aside
            className="card-light"
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
              ORDER SUMMARY ({cart.length})
            </h2>
            {cart.map((item) => (
              <div
                key={item.id}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: 'var(--fs-sm)' }}
              >
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  width={44}
                  height={44}
                  hideBadge
                  style={{ width: '44px', height: '44px', borderRadius: '8px', flexShrink: 0 }}
                />
                <div style={{ flex: 1 }}>
                  <strong>{item.name}</strong>
                  <div style={{ fontSize: 'var(--fs-xs)', opacity: 0.7 }}>
                    Qty {item.quantity} × ₹{item.discountedPrice.toLocaleString('en-IN')}
                  </div>
                </div>
                <strong>₹{(item.discountedPrice * item.quantity).toLocaleString('en-IN')}</strong>
              </div>
            ))}
            <hr style={{ border: 'none', borderTop: '1px solid var(--border-light)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
              <span>Subtotal</span>
              <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 'var(--fs-sm)',
                color: 'var(--color-purple)',
              }}
            >
              <span>Coupon {appliedCoupon ? `(${appliedCoupon.code})` : ''}</span>
              <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
              <span>Delivery</span>
              <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge}`}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.2rem',
                fontWeight: 800,
              }}
            >
              <span>Final Price</span>
              <span>₹{finalAmount.toLocaleString('en-IN')}</span>
            </div>
          </aside>
        </div>
      </div>

      {/* Full-screen Glass Processing Overlay */}
      {isProcessing && (
        <div
          className="checkout-processing-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Processing order"
        >
          <div className="checkout-processing-card">
            <div className="checkout-processing-orb">
              <Icon name="Loader2" size={32} tone="neon" className="checkout-spin" />
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', margin: 0 }}>
                {isCod ? 'PLACING YOUR ORDER' : 'PROCESSING PAYMENT'}
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: 'var(--fs-sm)', opacity: 0.78 }}>
                Please do not refresh or press Back.
              </p>
            </div>
            <div className="checkout-processing-steps">
              {overlaySteps.map((stepLabel, idx) => {
                const stateClass =
                  idx < procStepIdx ? 'done' : idx === procStepIdx ? 'active' : '';
                return (
                  <div key={stepLabel} className={`checkout-proc-step ${stateClass}`}>
                    <Icon
                      name={idx < procStepIdx ? 'CheckCircle2' : 'Loader2'}
                      size={18}
                      tone={idx < procStepIdx ? 'neon' : 'cyan'}
                      className={idx === procStepIdx ? 'checkout-spin' : ''}
                    />
                    <span>{stepLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
