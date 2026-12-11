import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import ProductImage from '../components/ProductImage';
import useOverlayClass from '../hooks/useOverlayClass';
import { useAuth } from '../context/AuthContext';
import {
  useStore,
  CANCEL_REASONS,
  normalizeOrderStatus,
  formatOrderStatusLabel,
  formatPaymentMethodName,
  getPaymentStatusLabel,
  getRefundNoteForOrder,
  canCancelOrder,
} from '../context/StoreContext';

const ORDER_STATUS_BADGE = {
  confirmed: 'badge badge-tech',
  processing: 'badge badge-gold',
  shipped: 'badge badge-cyan',
  delivered: 'badge badge-success',
  cancelled: 'badge badge-sale',
};

const TIMELINE_FLOW_DEFAULT = ['confirmed', 'processing', 'shipped', 'delivered'];
const TIMELINE_FLOW_CANCELLED = ['confirmed', 'cancelled'];
const TIMELINE_LABELS = {
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function formatOrderDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN');
}

function formatTimelineDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Profile() {
  const { currentUser, logout, updateUserProfile } = useAuth();
  const { orders, wishlist, products, cart, cartSubtotal, notify, cancelOrder } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState(() => searchParams.get('tab') || 'info');
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [addrForm, setAddrForm] = useState({
    label: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
  });

  const [orderFilter, setOrderFilter] = useState('all');
  const [expandedOrderIds, setExpandedOrderIds] = useState({});
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [otherReason, setOtherReason] = useState('');
  const modalRef = useRef(null);
  const lastFocusedRef = useRef(null);

  useOverlayClass('cancel-order-modal', Boolean(cancelTarget));

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setTab(t);
  }, [searchParams]);

  useEffect(() => {
    if (!cancelTarget) return undefined;
    lastFocusedRef.current = document.activeElement;
    const node = modalRef.current;
    const focusTimer = setTimeout(() => {
      if (!node) return;
      const first = node.querySelector(
        'select, textarea, input, button:not([disabled])'
      );
      if (first) first.focus();
    }, 0);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCancelTarget(null);
        return;
      }
      if (e.key === 'Tab' && node) {
        const focusables = Array.from(
          node.querySelectorAll(
            'button:not([disabled]), select:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
        lastFocusedRef.current.focus();
      }
    };
  }, [cancelTarget]);

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter(
      (o) =>
        o.userId === currentUser.id ||
        o.email?.toLowerCase() === currentUser.email?.toLowerCase()
    );
  }, [orders, currentUser]);

  const orderCounts = useMemo(() => {
    let active = 0;
    let delivered = 0;
    let cancelled = 0;
    for (const o of userOrders) {
      const s = normalizeOrderStatus(o.status);
      if (s === 'cancelled') cancelled += 1;
      else if (s === 'delivered') delivered += 1;
      else active += 1;
    }
    return { all: userOrders.length, active, delivered, cancelled };
  }, [userOrders]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return userOrders;
    return userOrders.filter((o) => {
      const s = normalizeOrderStatus(o.status);
      if (orderFilter === 'cancelled') return s === 'cancelled';
      if (orderFilter === 'delivered') return s === 'delivered';
      return s !== 'cancelled' && s !== 'delivered';
    });
  }, [userOrders, orderFilter]);

  if (!currentUser) return null;

  const wishlistItems = products.filter((p) => wishlist.includes(p.id));

  const openCancelModal = (order) => {
    setCancelReason(CANCEL_REASONS[0]);
    setOtherReason('');
    setCancelTarget(order);
  };

  const confirmCancelOrder = (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    const finalReason =
      cancelReason === 'Other'
        ? otherReason.trim() || 'Other'
        : cancelReason;
    cancelOrder(cancelTarget.id, finalReason);
    setCancelTarget(null);
  };

  const toggleOrderDetails = (orderId) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const saveProfile = (e) => {
    e.preventDefault();
    updateUserProfile({ name: name.trim(), phone: phone.trim() });
    notify('Profile updated');
  };

  const addAddress = (e) => {
    e.preventDefault();
    if (!addrForm.street || !addrForm.city || !addrForm.pinCode) {
      notify('Please enter street, city, and PIN code.', 'error');
      return;
    }
    updateUserProfile({
      addresses: [
        ...(currentUser.addresses || []),
        { ...addrForm, id: `addr-${Date.now()}` },
      ],
    });
    setAddrForm({ label: '', street: '', city: '', state: '', pinCode: '' });
    notify('Address saved');
  };

  const removeAddress = (id) => {
    updateUserProfile({
      addresses: (currentUser.addresses || []).filter((a) => a.id !== id),
    });
    notify('Address removed', 'info');
  };

  return (
    <div className="section-silver" style={{ padding: '32px 0 80px' }}>
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          className="card-light"
          style={{
            padding: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            flexWrap: 'wrap',
          }}
        >
          <Icon name="User" size={32} tone="cyan" chip chipSize="lg" />
          <div>
            <span className="badge badge-tech">{currentUser.role.toUpperCase()}</span>
            <h1 className="section-title" style={{ marginTop: '4px' }}>
              {currentUser.name}
            </h1>
            <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted-light)' }}>
              {currentUser.email}
            </p>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {currentUser.role === 'admin' && (
              <Link to="/admin" className="btn-gold">
                <Icon name="LayoutDashboard" size={16} tone="dark" /> Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              <Icon name="LogOut" size={16} tone="sale" /> Logout
            </button>
          </div>
        </div>

        <div className="tabs-row">
          {[
            { id: 'info', label: 'User Info', icon: 'User' },
            { id: 'orders', label: `Order History (${userOrders.length})`, icon: 'Package' },
            { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: 'Heart' },
            { id: 'addresses', label: `Addresses (${currentUser.addresses?.length || 0})`, icon: 'MapPin' },
            { id: 'cart', label: `Cart (${cart.length})`, icon: 'ShoppingCart' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <Icon name={t.icon} size={16} /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'info' && (
          <form
            onSubmit={saveProfile}
            className="card-light"
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '520px' }}
          >
            <div className="form-field">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Email</label>
              <input type="email" className="form-input" value={currentUser.email} disabled />
            </div>
            <div className="form-field">
              <label className="form-label">Phone</label>
              <input
                type="tel"
                className="form-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-neon" style={{ alignSelf: 'flex-start' }}>
              Save Changes
            </button>
          </form>
        )}

        {tab === 'orders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {userOrders.length > 0 && (
              <div className="order-filter-bar" role="group" aria-label="Filter order history">
                {[
                  { id: 'all', label: `All (${orderCounts.all})` },
                  { id: 'active', label: `Active (${orderCounts.active})` },
                  { id: 'delivered', label: `Delivered (${orderCounts.delivered})` },
                  { id: 'cancelled', label: `Cancelled (${orderCounts.cancelled})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`chip ${orderFilter === f.id ? 'active' : ''}`}
                    onClick={() => setOrderFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {userOrders.length === 0 ? (
              <div className="empty-state card-light">
                <p>No orders yet.</p>
                <Link to="/shop" className="btn-neon">Shop Now</Link>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="empty-state card-light">
                <p>
                  {orderFilter === 'cancelled'
                    ? 'No cancelled orders.'
                    : orderFilter === 'delivered'
                    ? 'No delivered orders yet.'
                    : 'No active orders right now.'}
                </p>
              </div>
            ) : (
              filteredOrders.map((o) => {
                const normStatus = normalizeOrderStatus(o.status);
                const isCancelled = normStatus === 'cancelled';
                const isShippedOrDelivered =
                  normStatus === 'shipped' || normStatus === 'delivered';
                const cancellable = canCancelOrder(o);
                const isExpanded = Boolean(expandedOrderIds[o.id]);
                const orderDate = formatOrderDate(o.date || o.createdAt);
                const orderTotal = o.finalAmount ?? o.total ?? 0;
                const steps = isCancelled
                  ? TIMELINE_FLOW_CANCELLED
                  : TIMELINE_FLOW_DEFAULT;
                const historyByStatus = new Map(
                  (o.statusHistory || []).map((h) => [
                    normalizeOrderStatus(h.status),
                    h.timestamp,
                  ])
                );

                return (
                  <div
                    key={o.id}
                    className={`card-light ${isCancelled ? 'order-card-cancelled' : ''}`}
                    style={{
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <strong>{o.id}</strong> •{' '}
                        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                          {orderDate} • {formatPaymentMethodName(o.paymentMethod)}
                          {o.maskedCard ? ` (${o.maskedCard})` : ''}
                          {o.transactionId ? ` • ${o.transactionId}` : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          className={
                            getPaymentStatusLabel(o) === 'Paid'
                              ? 'badge badge-cyan'
                              : getPaymentStatusLabel(o) === 'Cancelled'
                              ? 'badge badge-sale'
                              : 'badge badge-gold'
                          }
                        >
                          {getPaymentStatusLabel(o)}
                        </span>
                        <span className={ORDER_STATUS_BADGE[normStatus] || 'badge badge-tech'}>
                          {formatOrderStatusLabel(normStatus)}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      {o.items.map((it) => (
                        <div
                          key={it.id}
                          style={{
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center',
                            padding: '6px 10px',
                            background: 'var(--color-silver)',
                            borderRadius: '8px',
                            fontSize: 'var(--fs-xs)',
                          }}
                        >
                          <ProductImage
                            src={it.image}
                            alt={it.name}
                            width={34}
                            height={34}
                            hideBadge
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '6px',
                              flexShrink: 0,
                            }}
                          />
                          <span>
                            {it.name} × {it.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    {isCancelled && (
                      <div className="order-cancel-meta">
                        <div>
                          Cancelled on {formatOrderDate(o.cancelledAt || o.createdAt)} • Reason:{' '}
                          <strong>{o.cancelReason || 'Not specified'}</strong>
                        </div>
                        <small>{o.refundNote || getRefundNoteForOrder(o)}</small>
                      </div>
                    )}

                    {isShippedOrDelivered && (
                      <div
                        style={{
                          fontSize: 'var(--fs-xs)',
                          color: 'var(--text-muted-light)',
                        }}
                      >
                        Cancellation not available after shipping
                      </div>
                    )}

                    <div className="order-card-footer">
                      <span style={{ fontSize: 'var(--fs-sm)' }}>
                        {o.address}, {o.city} - {o.pinCode}
                      </span>
                      <div className="order-card-actions">
                        <Link
                          to={`/invoice/${o.id}`}
                          state={{ from: 'profile' }}
                          className="chip"
                          aria-label={`Open invoice for order ${o.id}`}
                        >
                          <Icon name="FileText" size={14} tone="purple" /> Invoice
                        </Link>
                        <button
                          type="button"
                          className="chip"
                          aria-expanded={isExpanded}
                          aria-label={`View timeline details for order ${o.id}`}
                          onClick={() => toggleOrderDetails(o.id)}
                        >
                          <Icon name={isExpanded ? 'ChevronUp' : 'ChevronDown'} size={14} />
                          {isExpanded ? 'Hide details' : 'View details'}
                        </button>
                        <strong className={isCancelled ? 'order-total-strike' : ''}>
                          Total: ₹{Number(orderTotal).toLocaleString('en-IN')}
                        </strong>
                        {cancellable && (
                          <button
                            type="button"
                            className="btn-ghost order-cancel-btn"
                            aria-label={`Cancel order ${o.id}`}
                            onClick={() => openCancelModal(o)}
                          >
                            <Icon name="XCircle" size={16} tone="sale" /> Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="order-timeline" aria-label={`Status timeline for order ${o.id}`}>
                        {steps.map((step) => {
                          const ts = historyByStatus.get(step);
                          const currentIdx = steps.indexOf(normStatus);
                          const stepIdx = steps.indexOf(step);
                          const reached = Boolean(ts) || (currentIdx >= 0 && stepIdx <= currentIdx);
                          return (
                            <div
                              key={step}
                              className={`order-timeline-step ${
                                reached ? 'reached' : ''
                              } ${step === 'cancelled' ? 'cancelled' : ''}`}
                            >
                              <span className="order-timeline-dot" aria-hidden="true" />
                              <div className="order-timeline-text">
                                <strong>{TIMELINE_LABELS[step]}</strong>
                                <small>{ts ? formatTimelineDate(ts) : 'Pending'}</small>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          wishlistItems.length === 0 ? (
            <div className="empty-state card-light">
              <p>Your wishlist is empty.</p>
              <Link to="/shop" className="btn-neon">Explore Shop</Link>
            </div>
          ) : (
            <div className="products-grid">
              {wishlistItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )
        )}

        {tab === 'addresses' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(currentUser.addresses || []).map((a) => (
                <div key={a.id} className="card-light" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <span className="badge badge-tech">{a.label || 'Saved'}</span>
                    <p style={{ marginTop: '6px', fontWeight: 600 }}>{a.street}</p>
                    <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                      {a.city}, {a.state} - {a.pinCode}
                    </p>
                  </div>
                  <button type="button" aria-label="Delete address" onClick={() => removeAddress(a.id)}>
                    <Icon name="Trash2" size={16} tone="sale" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={addAddress} className="card-light" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <strong>Add Address</strong>
              <input type="text" className="form-input" placeholder="Label (Home / Gym)" value={addrForm.label} onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))} />
              <input type="text" className="form-input" placeholder="Street Address" value={addrForm.street} onChange={(e) => setAddrForm((p) => ({ ...p, street: e.target.value }))} required />
              <input type="text" className="form-input" placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))} required />
              <input type="text" className="form-input" placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))} required />
              <input type="text" maxLength={6} className="form-input" placeholder="PIN Code" value={addrForm.pinCode} onChange={(e) => setAddrForm((p) => ({ ...p, pinCode: e.target.value }))} required />
              <button type="submit" className="btn-neon">Save Address</button>
            </form>
          </div>
        )}

        {tab === 'cart' && (
          <div className="card-light" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <strong>Cart Subtotal: ₹{cartSubtotal.toLocaleString('en-IN')} ({cart.length} lines)</strong>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Link to="/cart" className="btn-neon">Go to Cart</Link>
              <Link to="/checkout" className="btn-ghost">Checkout</Link>
            </div>
          </div>
        )}
      </div>

      {cancelTarget && (
        <div
          className="pfh-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCancelTarget(null);
          }}
        >
          <div
            ref={modalRef}
            className="card-light pfh-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-modal-title"
          >
            <div className="pfh-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Icon name="XCircle" size={22} tone="sale" chip chipSize="md" />
                <h2 id="cancel-order-modal-title" className="pfh-modal-title">
                  Cancel order {cancelTarget.id}?
                </h2>
              </div>
              <button
                type="button"
                className="chip"
                aria-label="Close cancel order dialog"
                onClick={() => setCancelTarget(null)}
              >
                <Icon name="X" size={16} />
              </button>
            </div>

            <form onSubmit={confirmCancelOrder} className="pfh-modal-form">
              <div className="form-field">
                <label htmlFor="cancel-reason-select" className="form-label">
                  Reason for cancellation
                </label>
                <select
                  id="cancel-reason-select"
                  className="form-select"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                >
                  {CANCEL_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {cancelReason === 'Other' && (
                <div className="form-field">
                  <label htmlFor="cancel-other-reason" className="form-label">
                    Tell us more (optional)
                  </label>
                  <textarea
                    id="cancel-other-reason"
                    className="form-textarea"
                    rows={3}
                    placeholder="Enter cancellation reason..."
                    value={otherReason}
                    onChange={(e) => setOtherReason(e.target.value)}
                  />
                </div>
              )}

              <p className="pfh-modal-note">
                <Icon name="Info" size={16} tone="cyan" /> {getRefundNoteForOrder(cancelTarget)}
              </p>

              <div className="pfh-modal-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  aria-label={`Keep order ${cancelTarget.id}`}
                  onClick={() => setCancelTarget(null)}
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  className="btn-danger-confirm"
                  aria-label={`Confirm cancellation of order ${cancelTarget.id}`}
                >
                  <Icon name="XCircle" size={16} /> Yes, Cancel Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

