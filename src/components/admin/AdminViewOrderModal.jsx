import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import ProductImage from '../ProductImage';
import useOverlayClass from '../../hooks/useOverlayClass';
import {
  ORDER_STATUSES,
  ORDER_STATUS_ADMIN_LABELS,
  normalizeOrderStatus,
  formatOrderStatusLabel,
  formatPaymentMethodName,
  getPaymentStatusLabel,
  canCancelOrder,
} from '../../context/StoreContext';

const PROGRESSION_STATUSES = ['confirmed', 'processing', 'shipped', 'delivered'];

export default function AdminViewOrderModal({
  order,
  onClose,
  onUpdateStatus,
  onCancelOrder,
}) {
  useOverlayClass('admin-view-order-modal', Boolean(order));

  useEffect(() => {
    if (!order) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  if (!order) return null;

  const normStatus = normalizeOrderStatus(order.status);
  const isCancelled = normStatus === 'cancelled';
  const cancellable = canCancelOrder(order);
  const payLabel = getPaymentStatusLabel(order);
  const total = order.finalAmount ?? order.total ?? 0;

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="admin-modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-order-modal-title"
      >
        <div className="admin-modal-head">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge badge-tech">{formatOrderStatusLabel(normStatus)}</span>
              <span
                className={
                  payLabel === 'Paid'
                    ? 'badge badge-cyan'
                    : payLabel === 'Cancelled'
                    ? 'badge badge-sale'
                    : 'badge badge-gold'
                }
              >
                {payLabel}
              </span>
            </div>
            <h2
              id="view-order-modal-title"
              style={{ marginTop: '6px', fontSize: '1.35rem', fontFamily: 'var(--font-display)' }}
            >
              ORDER DETAILS: {order.id}
            </h2>
          </div>
          <button
            type="button"
            className="shop-drawer-close"
            aria-label="Close order details modal"
            onClick={onClose}
          >
            <Icon name="X" size={18} tone="dark" />
          </button>
        </div>

        <div className="admin-modal-body">
          {/* Customer & Shipping Info */}
          <div className="admin-2up">
            <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--color-silver)' }}>
              <strong style={{ display: 'block', marginBottom: '6px', fontSize: 'var(--fs-sm)' }}>
                Customer &amp; Contact
              </strong>
              <div style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.6 }}>
                <div><b>Name:</b> {order.customerName || 'Deleted user'}</div>
                <div><b>Email:</b> {order.email || '—'}</div>
                <div><b>Phone:</b> {order.phone || '—'}</div>
                <div><b>Placed:</b> {new Date(order.date).toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--color-silver)' }}>
              <strong style={{ display: 'block', marginBottom: '6px', fontSize: 'var(--fs-sm)' }}>
                Delivery &amp; Payment
              </strong>
              <div style={{ fontSize: 'var(--fs-xs)', lineHeight: 1.6 }}>
                <div>
                  <b>Address:</b> {order.address}, {order.city}, {order.state} - {order.pinCode}
                </div>
                <div>
                  <b>Method:</b> {formatPaymentMethodName(order.paymentMethod)}
                  {order.maskedCard ? ` (${order.maskedCard})` : ''}
                </div>
                {order.transactionId && <div><b>Transaction ID:</b> {order.transactionId}</div>}
                {order.invoiceNumber && <div><b>Invoice #:</b> {order.invoiceNumber}</div>}
              </div>
            </div>
          </div>

          {isCancelled && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'rgba(255, 59, 78, 0.1)',
                border: '1px solid rgba(255, 59, 78, 0.28)',
                fontSize: 'var(--fs-xs)',
                color: 'var(--color-red)',
                fontWeight: 700,
              }}
            >
              Cancelled on{' '}
              {order.cancelledAt ? new Date(order.cancelledAt).toLocaleString('en-IN') : 'N/A'} •
              Reason: {order.cancelReason || 'No reason recorded'}
            </div>
          )}

          {/* Items Snapshot */}
          <div>
            <strong style={{ display: 'block', marginBottom: '8px', fontSize: 'var(--fs-sm)' }}>
              Ordered Items ({order.items?.length || 0})
            </strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(order.items || []).map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="admin-item-row">
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    productName={item.name}
                    brand={item.brand}
                    category={item.category}
                    width={48}
                    height={48}
                    hideBadge
                    style={{ width: '48px', height: '48px', borderRadius: '8px', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: '160px' }}>
                    <div style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{item.name}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                      {item.brand} • {item.variant || 'Standard'} • Qty: {item.quantity}
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--color-purple)' }}>
                    ₹{((item.lineTotal ?? (item.unitPrice ?? item.price ?? 0) * item.quantity)).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Price Breakdown */}
          <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--color-silver)', fontSize: 'var(--fs-xs)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>Subtotal</span>
              <b>₹{(order.subtotal ?? total).toLocaleString('en-IN')}</b>
            </div>
            {order.couponCode && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#059669' }}>
                <span>Coupon ({order.couponCode})</span>
                <b>-₹{(order.discount ?? 0).toLocaleString('en-IN')}</b>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>Delivery</span>
              <b>{(order.deliveryCharge ?? 0) === 0 ? 'FREE' : `₹${order.deliveryCharge}`}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: 'var(--text-muted-light)' }}>
              <span>GST Included (18%)</span>
              <span>₹{(order.gstIncluded ?? 0).toLocaleString('en-IN')}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-light)',
                fontSize: 'var(--fs-sm)',
                fontWeight: 800,
              }}
            >
              <span>Total</span>
              <span className={isCancelled ? 'order-total-strike' : ''}>
                ₹{total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Status Timeline & Quick Transitions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <strong style={{ fontSize: 'var(--fs-sm)' }}>Status Timeline &amp; Controls</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {(order.statusHistory || [{ status: normStatus, timestamp: order.date }]).map((step, i) => (
                <span key={`${step.status}-${i}`} className="chip" style={{ cursor: 'default' }}>
                  <b>{formatOrderStatusLabel(step.status)}</b> •{' '}
                  {new Date(step.timestamp).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              ))}
            </div>

            {!isCancelled && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                {PROGRESSION_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`chip ${normStatus === st ? 'active' : ''}`}
                    onClick={() => onUpdateStatus(order.id, st)}
                  >
                    {ORDER_STATUS_ADMIN_LABELS[st]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="admin-modal-foot">
          {cancellable && (
            <button
              type="button"
              className="btn-ghost order-cancel-btn"
              onClick={() => onCancelOrder(order.id, 'Cancelled by admin')}
            >
              <Icon name="XCircle" size={16} tone="sale" /> Cancel Order
            </button>
          )}
          <Link
            to={`/invoice/${order.id}`}
            state={{ from: 'admin' }}
            className="btn-ghost"
            onClick={onClose}
          >
            <Icon name="FileText" size={16} tone="purple" /> Open Invoice
          </Link>
          <button type="button" className="btn-neon" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
