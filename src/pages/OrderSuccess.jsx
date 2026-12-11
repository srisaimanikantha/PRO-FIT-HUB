import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductImage from '../components/ProductImage';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import {
  useStore,
  isCodMethod,
  normalizeOrderStatus,
} from '../context/StoreContext';
import '../styles/order-success.css';

const CONFETTI_COLORS = ['#f5b942', '#22ff88', '#ff7a1a', '#7c3aed', '#06e5ff'];

const FLOATING_SIDE_ITEMS = [
  { icon: 'Dumbbell', tone: 'gold', glow: 'rgba(245, 185, 66, 0.38)', top: '8%', left: '3%', depth: '16px', dur: '5.4s', delay: '0s' },
  { icon: 'Trophy', tone: 'neon', glow: 'rgba(34, 255, 136, 0.38)', top: '20%', right: '3%', depth: '18px', dur: '6.1s', delay: '0.6s' },
  { icon: 'Zap', tone: 'cyan', glow: 'rgba(6, 229, 255, 0.42)', top: '36%', left: '2%', depth: '12px', dur: '4.9s', delay: '1.1s' },
  { icon: 'Flame', tone: 'sale', glow: 'rgba(255, 122, 26, 0.4)', top: '48%', right: '2%', depth: '15px', dur: '5.8s', delay: '0.3s' },
  { icon: 'Medal', tone: 'gold', glow: 'rgba(245, 185, 66, 0.36)', top: '63%', left: '3%', depth: '14px', dur: '6.4s', delay: '1.5s' },
  { icon: 'Award', tone: 'purple', glow: 'rgba(124, 58, 237, 0.42)', top: '76%', right: '3%', depth: '16px', dur: '5.2s', delay: '0.9s' },
  { icon: 'Sparkles', tone: 'cyan', glow: 'rgba(6, 229, 255, 0.36)', top: '88%', left: '4%', depth: '10px', dur: '5.9s', delay: '1.8s' },
];

const DELIVERY_STEPS = [
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'packed', label: 'Packed' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'out', label: 'Out for delivery' },
  { id: 'delivered', label: 'Delivered' },
];

export default function OrderSuccess() {
  const { orderId } = useParams();
  const { currentUser } = useAuth();
  const { orders, products, coupons, notify } = useStore();

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [isPaused, setIsPaused] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const [copiedId, setCopiedId] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [displayPoints, setDisplayPoints] = useState(0);

  const order = orders.find((o) => o.id === orderId);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onMq = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onMq);

    const onVisibility = () => setIsPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mq.removeEventListener('change', onMq);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const amountVal = Number(order?.finalAmount ?? order?.total ?? 0);
  const targetPoints = useMemo(() => Math.max(40, Math.round(amountVal / 50)), [amountVal]);

  useEffect(() => {
    if (!order) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayPoints(targetPoints);
      return undefined;
    }
    let frameId;
    const start = performance.now();
    const duration = 900;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayPoints(Math.round(targetPoints * progress));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [order, targetPoints]);

  const recommendations = useMemo(() => {
    if (!order) return [];
    const boughtIds = new Set((order.items || []).map((it) => it.id));
    const boughtCats = new Set(
      (order.items || [])
        .map((it) => it.category || products.find((p) => p.id === it.id)?.category)
        .filter(Boolean)
    );
    const sameCat = products.filter(
      (p) => boughtCats.has(p.category) && !boughtIds.has(p.id)
    );
    const fallbackPool = products.filter(
      (p) => !boughtIds.has(p.id) && !boughtCats.has(p.category)
    );
    return [...sameCat, ...fallbackPool].slice(0, 6);
  }, [order, products]);

  const nextCoupon = useMemo(() => {
    const enabled = (coupons || []).filter((c) => c.enabled);
    return enabled.find((c) => c.code === 'FIT500') || enabled[0] || null;
  }, [coupons]);

  const confettiPieces = useMemo(() => {
    // 3 bursts (0s main, 1.5s wave 2, 3s wave 3), capped at 60 desktop / 25 mobile
    const counts = isMobile ? [15, 5, 5] : [36, 12, 12];
    const delays = [0, 1.5, 3.0];
    const pieces = [];
    counts.forEach((cnt, burstIdx) => {
      for (let i = 0; i < cnt; i += 1) {
        pieces.push({
          key: `b${burstIdx}-${i}`,
          left: `${((i * 23 + burstIdx * 13 + 5) % 94) + 2}%`,
          color: CONFETTI_COLORS[(i + burstIdx) % CONFETTI_COLORS.length],
          dur: `${2.2 + ((i + burstIdx) % 5) * 0.32}s`,
          delay: `${(delays[burstIdx] + (i % 5) * 0.06).toFixed(2)}s`,
          dx: `${(((i % 7) - 3) * 20)}px`,
        });
      }
    });
    return pieces;
  }, [isMobile]);

  if (!order) {
    return <Navigate to="/profile?tab=orders" replace />;
  }

  const isOwner = currentUser
    ? currentUser.role === 'admin' ||
      order.userId === currentUser.id ||
      order.email?.toLowerCase() === currentUser.email?.toLowerCase()
    : order.userId === 'guest';

  if (!isOwner) {
    return <Navigate to="/profile?tab=orders" replace />;
  }

  const isCod = isCodMethod(order.paymentMethod, order.paymentStatus);
  const rawName = (currentUser?.name || order.customerName || 'Athlete').trim();
  const firstName = rawName.split(/\s+/)[0] || 'Athlete';
  const greetingPrefix = 'THANK YOU, ';
  const greetingName = `${firstName.toUpperCase()}!`;
  const fullGreeting = `${greetingPrefix}${greetingName}`;

  const createdDate = new Date(order.date || order.createdAt);
  const estStart = new Date(createdDate.getTime() + 3 * 86400000);
  const estEnd = new Date(createdDate.getTime() + 5 * 86400000);
  const estRange = `${estStart.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} – ${estEnd.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
  const estMonth = estStart.toLocaleDateString('en-IN', { month: 'short' });
  const estDays = `${estStart.getDate()}–${estEnd.getDate()}`;

  const normStatus = normalizeOrderStatus(order.status);
  const activeStepIdx =
    normStatus === 'delivered'
      ? 4
      : normStatus === 'shipped'
      ? 2
      : normStatus === 'processing'
      ? 1
      : 0;
  const trackRatio = normStatus === 'cancelled' ? 0 : Math.max(0.08, activeStepIdx / 4);

  const mrpSubtotal =
    order.mrpSubtotal ??
    (order.items || []).reduce(
      (s, it) => s + Number(it.originalPrice ?? it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? 1),
      0
    );
  const sellingSubtotal =
    order.subtotal ??
    (order.items || []).reduce(
      (s, it) => s + Number(it.unitPrice ?? it.price ?? 0) * Number(it.quantity ?? 1),
      0
    );
  const productDiscount =
    order.productDiscount ?? Math.max(0, mrpSubtotal - sellingSubtotal);
  const couponDiscount = Number(order.discount ?? 0);
  const deliveryCharge = Number(order.deliveryCharge ?? 0);
  const totalSavings = productDiscount + couponDiscount;

  const paymentSummary = order.maskedCard
    ? `${order.paymentMethod} (${order.maskedCard})`
    : order.upiApp
    ? `${order.paymentMethod} (${order.upiApp})`
    : order.netBankingBank
    ? `${order.paymentMethod} (${order.netBankingBank})`
    : order.paymentMethod;

  const handlePageMouseMove = (e) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) });
  };

  const handleDetailsMouseMove = (e) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -py * 6, ry: px * 6 });
  };

  const copyText = async (text, msg, onDone) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    notify(msg);
    if (onDone) {
      onDone(true);
      setTimeout(() => onDone(false), 1800);
    }
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/shop` : 'https://profithub.in';
  const shareMessage = 'Just ordered from PRO-FIT HUB!';

  return (
    <div
      className={`os-page ${isPaused ? 'is-paused' : ''}`}
      onMouseMove={handlePageMouseMove}
      style={{ '--os-px': parallax.x, '--os-py': parallax.y }}
    >
      {/* 7. Animated Aurora Mesh + Dot Grid + Vignette */}
      <div className="os-bg-aurora" aria-hidden="true">
        <div className="os-aurora-blob os-blob-purple" />
        <div className="os-aurora-blob os-blob-blue" />
        <div className="os-aurora-blob os-blob-green" />
        <div className="os-aurora-blob os-blob-gold" />
      </div>
      <div className="os-bg-grid" aria-hidden="true" />
      <div className="os-bg-vignette" aria-hidden="true" />

      {/* Confetti Waves */}
      <div className="os-confetti-layer" aria-hidden="true">
        {confettiPieces.map((c) => (
          <span
            key={c.key}
            className="os-confetti-piece"
            style={{
              left: c.left,
              background: c.color,
              '--os-dur': c.dur,
              '--os-delay': c.delay,
              '--os-dx': c.dx,
            }}
          />
        ))}
      </div>

      {/* 7 Floating Side 3D Gym Badges */}
      {FLOATING_SIDE_ITEMS.map((item, idx) => (
        <div
          key={`${item.icon}-${idx}`}
          className="os-float-orb"
          aria-hidden="true"
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            '--orb-glow': item.glow,
            '--orb-depth': item.depth,
          }}
        >
          <div
            className="os-float-orb-inner"
            style={{ '--orb-dur': item.dur, '--orb-delay': item.delay }}
          >
            <Icon name={item.icon} size={24} tone={item.tone} />
          </div>
        </div>
      ))}

      <div className="container os-shell">
        {/* 1. Hero Celebration Coin + 3 Pulse Rings + Sunburst */}
        <div className="os-celebration-stage" aria-hidden="true">
          <div className="os-sunburst" />
          <div className="os-pulse-ring os-ring-green" />
          <div className="os-pulse-ring os-ring-gold" />
          <div className="os-pulse-ring os-ring-cyan" />
          <div className="os-coin-float-wrap">
            <div className="os-coin-3d">
              <svg className="os-check-svg" viewBox="0 0 64 64">
                <path className="os-check-path" d="M16 33 L27 44 L48 21" />
              </svg>
            </div>
          </div>
        </div>

        {/* 2. Pills, Headline + Shine Sweep, Rewards Chip */}
        <div className="os-header-block">
          <div className="os-pills-row">
            {!isCod && (
              <span className="os-pill-paid">
                <Icon name="ShieldCheck" size={16} tone="dark" /> PAYMENT SUCCESSFUL
              </span>
            )}
            <span className="os-pill-order">
              <Icon name="PackageCheck" size={16} tone="dark" /> ORDER PLACED SUCCESSFULLY
            </span>
          </div>

          <h1 className="os-headline" aria-label={fullGreeting}>
            {Array.from(greetingPrefix).map((ch, idx) => (
              <span
                key={`p-${idx}`}
                className="os-letter"
                style={{ animationDelay: `${0.1 + idx * 0.028}s` }}
                aria-hidden="true"
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
            {Array.from(greetingName).map((ch, idx) => (
              <span
                key={`n-${idx}`}
                className="os-letter os-letter-name"
                style={{
                  animationDelay: `${0.1 + (greetingPrefix.length + idx) * 0.028}s`,
                }}
                aria-hidden="true"
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </h1>

          <p className="os-subline">
            Your order has been placed successfully.{' '}
            {!isCod
              ? `Payment of ₹${amountVal.toLocaleString('en-IN')} received successfully.`
              : `Pay ₹${amountVal.toLocaleString('en-IN')} when your order arrives.`}
          </p>

          <div className="os-rewards-chip">
            <Icon name="Trophy" size={16} tone="gold" />
            <span>
              You earned <strong>{displayPoints}</strong> PRO Points (Sample loyalty points)
            </span>
          </div>
        </div>

        {/* 3. Two-Column Order Summary + Glass Details Card */}
        <div className="os-main-grid">
          {/* Left: Your Items */}
          <section className="os-card" aria-label="Your items">
            <div className="os-card-head">
              <h2>Your items ({(order.items || []).length})</h2>
              {totalSavings > 0 && (
                <span className="os-saved-ribbon">
                  <Icon name="Sparkles" size={14} tone="dark" /> You saved ₹
                  {totalSavings.toLocaleString('en-IN')}
                </span>
              )}
            </div>

            <div className="os-items-list">
              {(order.items || []).map((item, idx) => {
                const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
                const qty = Number(item.quantity ?? 1);
                const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
                const matchedProd = products.find((p) => p.id === item.id);
                return (
                  <div key={`${item.id}-${idx}`} className="os-item-row">
                    <ProductImage
                      product={matchedProd}
                      productId={item.id}
                      productName={item.name}
                      brand={item.brand}
                      category={item.category || matchedProd?.category}
                      src={item.image}
                      alt={item.name}
                      width={52}
                      height={52}
                      hideBadge
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '10px',
                        flexShrink: 0,
                      }}
                    />
                    <div className="os-item-meta">
                      <strong>{item.name}</strong>
                      <span>
                        {item.variant || 'Standard'} • Qty {qty}
                      </span>
                    </div>
                    <strong style={{ color: '#ffffff', whiteSpace: 'nowrap' }}>
                      ₹{lineTotal.toLocaleString('en-IN')}
                    </strong>
                  </div>
                );
              })}
            </div>

            <div className="os-totals-box">
              <div className="os-total-line">
                <span>Subtotal</span>
                <span>₹{sellingSubtotal.toLocaleString('en-IN')}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="os-total-line" style={{ color: 'var(--color-cyan)' }}>
                  <span>Coupon {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="os-total-line">
                <span>Delivery</span>
                <span>
                  {deliveryCharge === 0
                    ? 'FREE'
                    : `₹${deliveryCharge.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="os-total-line os-total-grand">
                <span>Total</span>
                <span>₹{amountVal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </section>

          {/* Right: Rotating Gradient Border Glass Details Card */}
          <div
            className="os-details-tilt-wrap"
            onMouseMove={handleDetailsMouseMove}
            onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
            style={{
              transform: `perspective(900px) rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
            }}
          >
            <section className="os-details-card" aria-label="Order details">
              <div className="os-card-head">
                <h2>Order Details</h2>
              </div>

              <div className="os-detail-row">
                <Icon name="Hash" size={16} tone="cyan" chip chipSize="sm" />
                <div className="os-detail-copy">
                  <small>Order ID</small>
                  <strong>{order.id}</strong>
                </div>
                <button
                  type="button"
                  className="os-copy-btn"
                  aria-label="Copy Order ID"
                  onClick={() => copyText(order.id, 'Order ID copied', setCopiedId)}
                >
                  <Icon name={copiedId ? 'Check' : 'Copy'} size={14} tone="cyan" />
                  {copiedId ? 'Copied' : 'Copy'}
                </button>
              </div>

              {!isCod && order.transactionId && (
                <div className="os-detail-row">
                  <Icon name="ShieldCheck" size={16} tone="neon" chip chipSize="sm" />
                  <div className="os-detail-copy">
                    <small>Transaction ID</small>
                    <strong>{order.transactionId}</strong>
                  </div>
                </div>
              )}

              <div className="os-detail-row">
                <Icon
                  name={isCod ? 'Banknote' : 'CreditCard'}
                  size={16}
                  tone="purple"
                  chip
                  chipSize="sm"
                />
                <div className="os-detail-copy">
                  <small>Payment Method</small>
                  <strong>{paymentSummary}</strong>
                </div>
              </div>

              <div className="os-detail-row">
                <Icon name="IndianRupee" size={16} tone="neon" chip chipSize="sm" />
                <div className="os-detail-copy">
                  <small>Amount</small>
                  <strong>
                    ₹{amountVal.toLocaleString('en-IN')} •{' '}
                    {isCod ? 'Pay on Delivery' : 'Paid'}
                  </strong>
                </div>
              </div>

              <div className="os-detail-row">
                <Icon name="Clock" size={16} tone="gold" chip chipSize="sm" />
                <div className="os-detail-copy">
                  <small>Order Date</small>
                  <strong>
                    {createdDate.toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
              </div>

              <div className="os-detail-row">
                <Icon name="Calendar" size={16} tone="gold" chip chipSize="sm" />
                <div className="os-detail-copy">
                  <small>Estimated Delivery</small>
                  <div className="os-cal-tile">
                    <div className="os-cal-badge" aria-hidden="true">
                      <span>{estMonth}</span>
                      <strong>{estDays}</strong>
                    </div>
                    <strong>{estRange}</strong>
                  </div>
                </div>
              </div>

              <div className="os-detail-row">
                <Icon name="MapPin" size={16} tone="sale" chip chipSize="sm" />
                <div className="os-detail-copy">
                  <small>Delivery Address</small>
                  <strong>
                    {order.customerName} • {order.address}, {order.city}, {order.state} -{' '}
                    {order.pinCode}
                  </strong>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* 4. 5-Step Animated Delivery Tracker */}
        <section className="os-card os-tracker-card" aria-label="Delivery progress">
          <div className="os-card-head">
            <h2>Live Delivery Progress</h2>
          </div>

          <div
            className="os-stepper"
            style={{ '--step-pct': trackRatio }}
          >
            <div className="os-stepper-track" aria-hidden="true">
              <div className="os-stepper-fill" />
            </div>

            {DELIVERY_STEPS.map((st, idx) => {
              const isCurrent = normStatus !== 'cancelled' && idx === activeStepIdx;
              const isReached = normStatus !== 'cancelled' && idx <= activeStepIdx;
              return (
                <div
                  key={st.id}
                  className={`os-step-item ${isReached ? 'reached' : ''} ${
                    isCurrent ? 'current' : ''
                  }`}
                >
                  <span className="os-step-node" aria-hidden="true">
                    {isCurrent ? (
                      <Icon name="Truck" size={18} tone="dark" className="os-truck-bob" />
                    ) : isReached ? (
                      <Icon name="Check" size={16} tone="dark" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="os-step-label">{st.label}</span>
                </div>
              );
            })}
          </div>

          <div className="os-tracker-eta">
            <Icon name="Calendar" size={16} tone="gold" />
            <span>
              Estimated Delivery: <strong>{estRange}</strong> (3–5 business days)
            </span>
          </div>
        </section>

        {/* 6. Action Buttons */}
        <div className="os-actions-row">
          <Link to={`/invoice/${order.id}`} className="btn-neon os-btn-invoice">
            <Icon name="FileText" size={16} tone="dark" /> DOWNLOAD INVOICE
          </Link>
          <Link to="/profile?tab=orders" className="os-btn-orders">
            <Icon name="Package" size={16} tone="white" /> VIEW MY ORDERS
          </Link>
          <Link to="/shop" className="btn-glass">
            <Icon name="Store" size={16} tone="cyan" /> CONTINUE SHOPPING
          </Link>
        </div>

        {/* 5A. What Happens Next */}
        <section className="os-next-grid" aria-label="What happens next">
          {[
            {
              icon: 'Mail',
              tone: 'cyan',
              title: 'Order confirmation sent to your email',
              desc: `Receipt & invoice details dispatched to ${order.email}.`,
              delay: '0.15s',
            },
            {
              icon: 'Package',
              tone: 'gold',
              title: 'We pack your gear',
              desc: 'Quality-checked items sealed and prepped for dispatch.',
              delay: '0.3s',
            },
            {
              icon: 'Navigation',
              tone: 'neon',
              title: 'Track it in My Orders',
              desc: 'View live status, delivery timeline & invoice anytime.',
              delay: '0.45s',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="os-next-card"
              style={{ '--next-delay': card.delay }}
            >
              <Icon name={card.icon} size={20} tone={card.tone} chip chipSize="md" />
              <div>
                <strong>{card.title}</strong>
                <p>{card.desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* 5B. Share Your Gains (Public message only, zero PII) */}
        <section className="os-share-row" aria-label="Share your gains">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="Dumbbell" size={20} tone="gold" chip chipSize="sm" />
            <div>
              <strong style={{ display: 'block', fontSize: 'var(--fs-sm)' }}>
                Share your gains
              </strong>
              <span style={{ fontSize: 'var(--fs-xs)', color: '#cbd5e1' }}>
                Celebrate your workout upgrade — no personal details shared.
              </span>
            </div>
          </div>

          <div className="os-share-btns">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => copyText(shareUrl, 'Link copied')}
            >
              <Icon name="Copy" size={16} tone="cyan" /> Copy link
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${shareUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              <Icon name="MessageCircle" size={16} tone="neon" /> WhatsApp
            </a>
            {canNativeShare && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  navigator
                    .share({ title: 'PRO-FIT HUB', text: shareMessage, url: shareUrl })
                    .catch(() => {});
                }}
              >
                <Icon name="Share2" size={16} tone="gold" /> Share
              </button>
            )}
          </div>
        </section>

        {/* 5D. Slim Coupon Banner (uses real enabled coupon from coupons data) */}
        {nextCoupon && (
          <section className="os-coupon-banner" aria-label="Next order reward coupon">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Icon name="Ticket" size={20} tone="gold" chip chipSize="sm" />
              <span>
                Use <strong>{nextCoupon.code}</strong> on your next order —{' '}
                {nextCoupon.description}
              </span>
            </div>
            <button
              type="button"
              className="btn-gold"
              style={{ minHeight: '42px', padding: '8px 16px' }}
              onClick={() =>
                copyText(
                  nextCoupon.code,
                  `Coupon ${nextCoupon.code} copied!`,
                  setCopiedCoupon
                )
              }
            >
              <Icon name={copiedCoupon ? 'Check' : 'Copy'} size={15} tone="dark" />
              {copiedCoupon ? 'COPIED' : `COPY ${nextCoupon.code}`}
            </button>
          </section>
        )}

        {/* 5C. You May Also Like Snap-Scroll Carousel */}
        {recommendations.length > 0 && (
          <section className="os-reco-section" aria-label="You may also like">
            <div className="os-reco-header">
              <h2>You may also like</h2>
              <Link
                to="/shop"
                className="btn-glass"
                style={{ minHeight: '40px', padding: '8px 16px' }}
              >
                Explore All <Icon name="ArrowRight" size={15} />
              </Link>
            </div>
            <div className="os-reco-track">
              {recommendations.map((rec) => (
                <div key={rec.id} className="os-reco-slide">
                  <ProductCard product={rec} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
