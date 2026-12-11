import React from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import {
  useStore,
  amountToIndianWords,
  computeGstIncluded,
  getPaymentStatusLabel,
  getRefundNoteForOrder,
  normalizeOrderStatus,
} from '../context/StoreContext';
import '../styles/checkout-invoice.css';

export default function Invoice() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const { currentUser } = useAuth();
  const { orders } = useStore();

  const order = orders.find((o) => o.id === orderId);
  if (!order) {
    return <Navigate to="/profile?tab=orders" replace />;
  }

  const canView = currentUser
    ? currentUser.role === 'admin' ||
      order.userId === currentUser.id ||
      order.email?.toLowerCase() === currentUser.email?.toLowerCase()
    : order.userId === 'guest';

  if (!canView) {
    return <Navigate to="/profile?tab=orders" replace />;
  }

  const isCancelled = normalizeOrderStatus(order.status) === 'cancelled';
  const paymentStatusText = getPaymentStatusLabel(order);
  const grandTotal = Number(order.finalAmount ?? order.total ?? 0);
  const mrpSubtotal =
    order.mrpSubtotal ??
    order.items.reduce(
      (s, it) => s + Number(it.originalPrice ?? it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? 1),
      0
    );
  const sellingSubtotal =
    order.subtotal ??
    order.items.reduce(
      (s, it) => s + Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? 1),
      0
    );
  const productDiscount =
    order.productDiscount ?? Math.max(0, mrpSubtotal - sellingSubtotal);
  const couponDiscount = Number(order.discount ?? 0);
  const deliveryCharge = Number(order.deliveryCharge ?? 0);
  const gstIncluded = order.gstIncluded ?? computeGstIncluded(grandTotal);
  const amountWords = amountToIndianWords(grandTotal);

  const invoiceDate = new Date(order.date || order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const backTarget =
    state?.from === 'admin' || currentUser?.role === 'admin' && state?.from !== 'profile'
      ? '/admin'
      : '/profile?tab=orders';

  const paymentMethodLine = order.maskedCard
    ? `${order.paymentMethod} (${order.maskedCard})`
    : order.upiApp
    ? `${order.paymentMethod} (${order.upiApp})`
    : order.netBankingBank
    ? `${order.paymentMethod} (${order.netBankingBank})`
    : order.paymentMethod;

  return (
    <div className="invoice-page">
      <div className="container">
        <div className="invoice-toolbar no-print">
          <Link to={backTarget} className="btn-ghost">
            <Icon name="ArrowLeft" size={16} /> Back to orders
          </Link>
          <div className="invoice-toolbar-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => window.print()}
            >
              <Icon name="Printer" size={16} /> Print
            </button>
            <button
              type="button"
              className="btn-neon"
              onClick={() => window.print()}
            >
              <Icon name="Download" size={16} tone="dark" /> Download PDF
            </button>
          </div>
        </div>

        <article className="invoice-sheet" aria-label={`Invoice for order ${order.id}`}>
          {isCancelled && (
            <div className="invoice-cancelled-stamp" aria-hidden="true">
              CANCELLED
            </div>
          )}

          <header className="invoice-head">
            <div className="invoice-brand-block">
              <svg
                width="44"
                height="44"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="pfInvoiceLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f5b942" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
                <rect width="64" height="64" rx="16" fill="#09090d" stroke="url(#pfInvoiceLogoGrad)" strokeWidth="2.5" />
                <rect x="10" y="21" width="8" height="22" rx="3" fill="url(#pfInvoiceLogoGrad)" />
                <rect x="46" y="21" width="8" height="22" rx="3" fill="url(#pfInvoiceLogoGrad)" />
                <rect x="18" y="28" width="28" height="8" rx="3" fill="#ffffff" />
                <polygon
                  points="35,12 24,33 32,33 29,52 40,30 32,30"
                  fill="#06e5ff"
                  stroke="#09090d"
                  strokeWidth="1.5"
                />
              </svg>
              <div>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '0.04em' }}>
                  PRO-FIT HUB
                </strong>
                <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.45 }}>
                  PRO-FIT HUB Fitness Pvt. Ltd. (Sample Store Address)<br />
                  100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038<br />
                  support@profithub.in • +91 1800-000-FITHUB • GSTIN: 29AABCP4821F1Z5
                </div>
              </div>
            </div>

            <div className="invoice-title-block">
              <h1>TAX INVOICE</h1>
              <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.55 }}>
                <div><strong>Invoice No:</strong> {order.invoiceNumber}</div>
                <div><strong>Invoice Date:</strong> {invoiceDate}</div>
                <div><strong>Order ID:</strong> {order.id}</div>
                {order.transactionId && (
                  <div><strong>Transaction ID:</strong> {order.transactionId}</div>
                )}
              </div>
            </div>
          </header>

          {isCancelled && (
            <div className="invoice-credit-note">
              CREDIT NOTE / CANCELLED ORDER: Order {order.id} was cancelled
              {order.cancelledAt
                ? ` on ${new Date(order.cancelledAt).toLocaleDateString('en-IN')}`
                : ''}
              {order.cancelReason ? ` (${order.cancelReason})` : ''}.{' '}
              {order.refundNote || getRefundNoteForOrder(order)}
            </div>
          )}

          <section className="invoice-two-col">
            <div className="invoice-box">
              <h2>Billing &amp; Shipping Details</h2>
              <div><strong>{order.customerName}</strong></div>
              <div>{order.address}</div>
              <div>
                {order.city}, {order.state} - {order.pinCode}
              </div>
              <div>Phone: {order.phone}</div>
              <div>Email: {order.email}</div>
            </div>

            <div className="invoice-box">
              <h2>Payment &amp; Fulfillment Summary</h2>
              <div><strong>Payment Method:</strong> {paymentMethodLine}</div>
              <div><strong>Payment Status:</strong> {paymentStatusText}</div>
              <div>
                <strong>Order Status:</strong>{' '}
                {isCancelled ? 'Cancelled' : normalizeOrderStatus(order.status).toUpperCase()}
              </div>
              {order.couponCode && (
                <div><strong>Promo Coupon:</strong> {order.couponCode}</div>
              )}
              <div><strong>Place of Supply:</strong> {order.state}</div>
            </div>
          </section>

          <div className="invoice-table-wrap">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product Details</th>
                  <th>Variant</th>
                  <th className="num">Qty</th>
                  <th className="num">MRP</th>
                  <th className="num">Discount</th>
                  <th className="num">Unit Price</th>
                  <th className="num">Line Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => {
                  const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
                  const mrp = Number(item.originalPrice ?? unitPrice);
                  const qty = Number(item.quantity ?? 1);
                  const rowDiscount = Math.max(0, (mrp - unitPrice) * qty);
                  const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
                  return (
                    <tr key={`${item.id}-${idx}`}>
                      <td>{idx + 1}</td>
                      <td>
                        <div className="invoice-item-cell">
                          <ProductImage
                            src={item.image}
                            alt={item.name}
                            width={36}
                            height={36}
                            hideBadge
                            style={{ width: '36px', height: '36px', borderRadius: '6px', flexShrink: 0 }}
                          />
                          <div>
                            <strong>{item.name}</strong>
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                              {item.brand}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{item.variant || 'Standard'}</td>
                      <td className="num">{qty}</td>
                      <td className="num">₹{mrp.toLocaleString('en-IN')}</td>
                      <td className="num">-₹{rowDiscount.toLocaleString('en-IN')}</td>
                      <td className="num">₹{unitPrice.toLocaleString('en-IN')}</td>
                      <td className="num">
                        <strong>₹{lineTotal.toLocaleString('en-IN')}</strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <section className="invoice-summary-grid">
            <div className="invoice-box">
              <h2>Amount in Words</h2>
              <strong>{amountWords}</strong>
              <p style={{ margin: '10px 0 0', color: '#475569', fontSize: '0.82rem' }}>
                Thank you for shopping with PRO-FIT HUB.
              </p>
            </div>

            <div className="invoice-totals-box">
              <div className="invoice-total-row">
                <span>MRP Subtotal</span>
                <span>₹{mrpSubtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="invoice-total-row" style={{ color: '#047857' }}>
                <span>Product Discount</span>
                <span>-₹{productDiscount.toLocaleString('en-IN')}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="invoice-total-row" style={{ color: '#6d28d9' }}>
                  <span>Coupon ({order.couponCode || 'PROMO'})</span>
                  <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="invoice-total-row">
                <span>Delivery</span>
                <span>{deliveryCharge === 0 ? 'FREE' : `₹${deliveryCharge.toLocaleString('en-IN')}`}</span>
              </div>
              <div className="invoice-total-row" style={{ fontSize: '0.82rem', color: '#475569' }}>
                <span>Tax Summary</span>
                <span>includes GST ₹{gstIncluded.toLocaleString('en-IN')} (18%)</span>
              </div>
              <div className="invoice-total-row invoice-grand-row">
                <span>{isCancelled ? 'Original Order Total (Cancelled)' : 'Grand Total'}</span>
                <span>₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </section>

          <footer className="invoice-footer-notes">
            <div>
              <strong>Terms &amp; Return Policy (Sample):</strong> Returns or replacements are accepted
              within 7 days of delivery for unopened supplements with intact seals and unworn apparel
              or gear in original packaging.
            </div>
            <div>
              Portfolio project. No real payments are processed. This computer-generated tax invoice
              contains a saved snapshot of order pricing at the time of checkout.
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}

