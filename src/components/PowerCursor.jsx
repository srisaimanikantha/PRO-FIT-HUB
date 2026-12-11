import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Eye,
  ShoppingCart,
  Heart,
  MoveHorizontal,
  Pause,
  Ban,
  Dumbbell,
} from 'lucide-react';
import '../styles/power-cursor.css';

export const CURSOR_STORAGE_KEY = 'pfh_v2_power_cursor';
export const CURSOR_TOGGLE_EVENT = 'pfh:cursor-toggle';

const TRAIL_COUNT = 12;
const BURST_COUNT = 8;
const BURST_COLORS = ['#ffd54a', '#22ff88', '#06e5ff', '#ff7a1a'];

function readEnabledPref() {
  try {
    return localStorage.getItem(CURSOR_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function classifyTarget(el, pathname) {
  if (pathname.startsWith('/admin') || pathname.startsWith('/invoice')) {
    return { mode: 'system', hero: false, magneticEl: null };
  }
  if (!el || !(el instanceof Element)) {
    return { mode: 'default', hero: false, magneticEl: null };
  }

  // Keep native system cursor inside inputs, selects, textareas, admin, checkout form fields, and input modals
  if (
    el.closest(
      'input, textarea, select, [contenteditable="true"], .admin-page, .invoice-page, .checkout-form, .checkout-pay-box, .checkout-methods'
    )
  ) {
    return { mode: 'system', hero: false, magneticEl: null };
  }

  const dialog = el.closest('[role="dialog"], .admin-modal-box');
  if (dialog && dialog.querySelector('input, textarea, select')) {
    return { mode: 'system', hero: false, magneticEl: null };
  }

  const hero = Boolean(el.closest('.hero-section'));

  const disabledEl = el.closest('button:disabled, [aria-disabled="true"], .disabled');
  if (disabledEl) {
    return { mode: 'disabled', hero, magneticEl: null };
  }

  const dataNode = el.closest('[data-cursor]');
  const explicit = dataNode?.getAttribute('data-cursor');
  if (explicit === 'wishlist' || el.closest('.pcard-wish')) {
    return { mode: 'wishlist', hero, magneticEl: null };
  }
  if (explicit === 'cart' || el.closest('.pcard-add, .pd-add-btn')) {
    const btn = el.closest('[data-cursor="cart"], .pcard-add, .pd-add-btn');
    return { mode: 'cart', hero, magneticEl: btn };
  }
  if (explicit === 'drag' || el.closest('.p3d-stage, .p3d-shell canvas')) {
    return { mode: 'drag', hero, magneticEl: null };
  }
  if (explicit === 'pause' || el.closest('.power-roll')) {
    return { mode: 'pause', hero, magneticEl: null };
  }
  if (explicit === 'view' || el.closest('.pcard, .pcard-img-wrap, .site-ai-card')) {
    return { mode: 'view', hero, magneticEl: null };
  }

  if (el.closest('a, button, .chip, .cat-bento-card, .br-card, [role="button"]')) {
    return { mode: 'interactive', hero, magneticEl: null };
  }

  return { mode: 'default', hero, magneticEl: null };
}

export default function PowerCursor() {
  const { pathname } = useLocation();
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(() => readEnabledPref());
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('default');
  const [inHero, setInHero] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [idle, setIdle] = useState(false);
  const [rippleState, setRippleState] = useState({ seq: 0, x: 0, y: 0, dbl: false });

  const dotRef = useRef(null);
  const ringTrackRef = useRef(null);
  const heroSpotRef = useRef(null);
  const trailPoolRef = useRef(null);
  const burstPoolRef = useRef(null);
  const flyDumbbellRef = useRef(null);

  const stateRef = useRef({
    mouseX: -100,
    mouseY: -100,
    ringX: -100,
    ringY: -100,
    hasMoved: false,
    lastMoveAt: 0,
    mode: 'default',
    magneticEl: null,
    points: Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 })),
    burstEndAt: 0,
    burstX: 0,
    burstY: 0,
    burstVecs: Array.from({ length: BURST_COUNT }, (_, i) => {
      const a = (i / BURST_COUNT) * Math.PI * 2;
      return { dx: Math.cos(a) * 42, dy: Math.sin(a) * 42 };
    }),
    flyEndAt: 0,
    flyFrom: { x: 0, y: 0 },
    flyTo: { x: 0, y: 0 },
  });

  // Match strict desktop fine-pointer query + reduced-motion + Footer toggle listener
  useEffect(() => {
    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncSupport = () => setSupported(pointerMq.matches);
    const syncMotion = (e) => setReducedMotion(e.matches);
    const onTogglePref = (e) => {
      const next = e?.detail?.enabled !== undefined ? Boolean(e.detail.enabled) : readEnabledPref();
      setEnabled(next);
    };

    syncSupport();
    pointerMq.addEventListener?.('change', syncSupport);
    motionMq.addEventListener?.('change', syncMotion);
    window.addEventListener(CURSOR_TOGGLE_EVENT, onTogglePref);
    return () => {
      pointerMq.removeEventListener?.('change', syncSupport);
      motionMq.removeEventListener?.('change', syncMotion);
      window.removeEventListener(CURSOR_TOGGLE_EVENT, onTogglePref);
    };
  }, []);

  const active = supported && enabled;
  const routeSystemOnly = pathname.startsWith('/admin') || pathname.startsWith('/invoice');
  const hideSystemCursor = active && visible && !routeSystemOnly && mode !== 'system';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('pc-hide-system-cursor', hideSystemCursor);
    return () => root.classList.remove('pc-hide-system-cursor');
  }, [hideSystemCursor]);

  useEffect(() => {
    if (!active) return undefined;

    let rafId = 0;
    let tabHidden = document.hidden;

    const resetMagnetic = () => {
      const prevEl = stateRef.current.magneticEl;
      if (prevEl && prevEl instanceof HTMLElement) {
        prevEl.style.transform = '';
      }
      stateRef.current.magneticEl = null;
    };

    const onMouseMove = (e) => {
      const st = stateRef.current;
      st.mouseX = e.clientX;
      st.mouseY = e.clientY;
      st.lastMoveAt = performance.now();

      if (!st.hasMoved) {
        st.hasMoved = true;
        st.ringX = e.clientX;
        st.ringY = e.clientY;
        st.points.forEach((p) => {
          p.x = e.clientX;
          p.y = e.clientY;
        });
      }

      setVisible(true);
      setIdle(false);

      const info = classifyTarget(e.target, pathname);
      if (info.mode !== st.mode) {
        st.mode = info.mode;
        setMode(info.mode);
      }
      setInHero(info.hero);

      if (st.magneticEl !== info.magneticEl) {
        resetMagnetic();
        st.magneticEl = info.magneticEl;
      }

      if (!reducedMotion && st.magneticEl instanceof HTMLElement) {
        const rect = st.magneticEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const pullX = Math.max(-8, Math.min(8, (e.clientX - cx) * 0.25));
        const pullY = Math.max(-8, Math.min(8, (e.clientY - cy) * 0.25));
        st.magneticEl.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0)`;
      }
    };

    const onMouseLeave = () => {
      setVisible(false);
      resetMagnetic();
    };

    const onMouseDown = () => setPressed(true);
    const onMouseUp = () => setPressed(false);

    const onClick = (e) => {
      if (reducedMotion || stateRef.current.mode === 'system') return;
      const now = performance.now();
      const st = stateRef.current;
      st.burstX = e.clientX;
      st.burstY = e.clientY;
      st.burstEndAt = now + 420;
      setRippleState((prev) => ({ seq: prev.seq + 1, x: e.clientX, y: e.clientY, dbl: false }));

      // Add-to-cart dumbbell +1 spark flying toward cart icon
      const addTarget = e.target instanceof Element ? e.target.closest('.pcard-add, .pd-add-btn, [data-cursor="cart"]') : null;
      if (addTarget) {
        const cartBtn = document.querySelector('[aria-label*="cart" i]');
        const toRect = cartBtn?.getBoundingClientRect();
        if (toRect) {
          st.flyFrom = { x: e.clientX, y: e.clientY };
          st.flyTo = { x: toRect.left + toRect.width / 2, y: toRect.top + toRect.height / 2 };
          st.flyEndAt = now + 560;
        }
      }
    };

    const onDblClick = (e) => {
      if (reducedMotion || stateRef.current.mode === 'system') return;
      if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea, .pcard')) {
        return;
      }
      setRippleState((prev) => ({ seq: prev.seq + 1, x: e.clientX, y: e.clientY, dbl: true }));
    };

    const onVisChange = () => {
      tabHidden = document.hidden;
    };

    const frame = (now) => {
      if (!tabHidden) {
        const st = stateRef.current;
        if (st.hasMoved) {
          // 1. Core dot (exact mouse)
          if (dotRef.current) {
            dotRef.current.style.transform = `translate3d(${st.mouseX}px, ${st.mouseY}px, 0)`;
          }

          // Hero cursor spotlight
          if (heroSpotRef.current && !reducedMotion) {
            heroSpotRef.current.style.transform = `translate3d(${st.mouseX}px, ${st.mouseY}px, 0)`;
          }

          // 2. Lerp ring + velocity stretch/rotation (snaps round cleanly when settled)
          const lerp = reducedMotion ? 1 : 0.18;
          const dx = st.mouseX - st.ringX;
          const dy = st.mouseY - st.ringY;
          st.ringX += dx * lerp;
          st.ringY += dy * lerp;

          const speed = Math.hypot(dx, dy);
          const allowStretch = !reducedMotion && st.mode === 'default' && speed > 1.2;
          const stretchX = allowStretch ? Math.min(1.6, 1 + speed * 0.015) : 1;
          const stretchY = allowStretch ? 1 / Math.sqrt(stretchX) : 1;
          const angleDeg = allowStretch ? (Math.atan2(dy, dx) * 180) / Math.PI : 0;

          if (ringTrackRef.current) {
            ringTrackRef.current.style.transform = `translate3d(${st.ringX.toFixed(1)}px, ${st.ringY.toFixed(
              1
            )}px, 0) rotate(${angleDeg.toFixed(1)}deg) scale(${stretchX.toFixed(3)}, ${stretchY.toFixed(3)})`;
          }

          // Check 2s idle heartbeat
          if (!reducedMotion && now - st.lastMoveAt > 2000) {
            setIdle(true);
          }

          // 3. Pooled 12 comet sparks (no DOM allocations)
          if (trailPoolRef.current && !reducedMotion) {
            const sparks = trailPoolRef.current.children;
            const moveFade = Math.max(0, 1 - (now - st.lastMoveAt) / 420);
            let lx = st.mouseX;
            let ly = st.mouseY;
            for (let i = 0; i < sparks.length; i++) {
              const pt = st.points[i];
              pt.x += (lx - pt.x) * 0.36;
              pt.y += (ly - pt.y) * 0.36;
              lx = pt.x;
              ly = pt.y;
              const scale = Math.max(0.25, 1 - i / (TRAIL_COUNT + 1));
              const alpha = moveFade * Math.max(0, 0.86 - i * 0.068);
              sparks[i].style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
              sparks[i].style.opacity = st.mode === 'system' ? '0' : alpha.toFixed(2);
            }
          }

          // 4. Pooled 8 click burst sparks
          if (burstPoolRef.current && !reducedMotion) {
            const bChildren = burstPoolRef.current.children;
            if (now < st.burstEndAt) {
              const t = 1 - (st.burstEndAt - now) / 420;
              const ease = 1 - Math.pow(1 - t, 3);
              for (let i = 0; i < bChildren.length; i++) {
                const v = st.burstVecs[i];
                const px = st.burstX + v.dx * ease;
                const py = st.burstY + v.dy * ease;
                bChildren[i].style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${(1 - t * 0.6).toFixed(2)})`;
                bChildren[i].style.opacity = (1 - t).toFixed(2);
              }
            } else {
              for (let i = 0; i < bChildren.length; i++) {
                bChildren[i].style.opacity = '0';
              }
            }
          }

          // 5. Add-to-cart flying dumbbell +1
          if (flyDumbbellRef.current && !reducedMotion) {
            if (now < st.flyEndAt) {
              const t = 1 - (st.flyEndAt - now) / 560;
              const ease = 1 - Math.pow(1 - t, 2);
              const fx = st.flyFrom.x + (st.flyTo.x - st.flyFrom.x) * ease;
              const fy = st.flyFrom.y + (st.flyTo.y - st.flyFrom.y) * ease - Math.sin(t * Math.PI) * 34;
              flyDumbbellRef.current.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) scale(${(1 - t * 0.3).toFixed(2)})`;
              flyDumbbellRef.current.style.opacity = (t < 0.8 ? 1 : (1 - t) * 5).toFixed(2);
            } else {
              flyDumbbellRef.current.style.opacity = '0';
            }
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    document.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('click', onClick);
    document.addEventListener('dblclick', onDblClick);
    document.addEventListener('visibilitychange', onVisChange);
    rafId = requestAnimationFrame(frame);

    return () => {
      resetMagnetic();
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('click', onClick);
      document.removeEventListener('dblclick', onDblClick);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [active, pathname, reducedMotion]);

  if (!active) return null;

  const isSystemHidden = !visible || routeSystemOnly || mode === 'system';

  return (
    <div
      className={`pc-layer${isSystemHidden ? ' is-hidden' : ''}${
        reducedMotion ? ' is-reduced' : ''
      }`}
      aria-hidden="true"
    >
      {/* Hero Cursor Spotlight Glow */}
      <div
        ref={heroSpotRef}
        className={`pc-hero-spotlight${inHero && !isSystemHidden ? ' is-on' : ''}`}
      />

      {/* 12 Pooled Comet Sparks */}
      <div ref={trailPoolRef}>
        {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
          <span
            key={i}
            className={`pc-trail-spark ${i % 2 === 0 ? 'gold' : 'cyan'}`}
          />
        ))}
      </div>

      {/* 8 Pooled Click Burst Sparks */}
      <div ref={burstPoolRef}>
        {Array.from({ length: BURST_COUNT }).map((_, i) => (
          <span
            key={i}
            className="pc-burst-spark"
            style={{ background: BURST_COLORS[i % BURST_COLORS.length] }}
          />
        ))}
      </div>

      {/* Click / Double-click Shockwave */}
      {rippleState.seq > 0 && (
        <span
          key={rippleState.seq}
          className={`pc-ripple is-active${rippleState.dbl ? ' is-dbl' : ''}`}
          style={{
            '--rx': `${rippleState.x}px`,
            '--ry': `${rippleState.y}px`,
          }}
        />
      )}

      {/* Flying Add-to-Cart Dumbbell +1 */}
      <span ref={flyDumbbellRef} className="pc-fly-dumbbell">
        <Dumbbell size={14} strokeWidth={2.2} /> +1
      </span>

      {/* Morphing Velocity-Responsive Glass Ring */}
      <div
        ref={ringTrackRef}
        data-mode={mode}
        className={`pc-ring-track${idle ? ' is-idle' : ''}${pressed ? ' is-pressed' : ''}`}
      >
        <div className="pc-ring-bubble">
          <span className="pc-ring-outline" />
          <span className="pc-ring-fill" />
          <span className="pc-ring-content">
            {mode === 'view' && (
              <>
                <Eye size={13} strokeWidth={2} /> VIEW
              </>
            )}
            {mode === 'cart' && <ShoppingCart size={15} strokeWidth={2.2} />}
            {mode === 'wishlist' && <Heart size={15} fill="currentColor" strokeWidth={2} />}
            {mode === 'drag' && (
              <>
                <MoveHorizontal size={13} strokeWidth={2.2} /> DRAG
              </>
            )}
            {mode === 'pause' && (
              <>
                <Pause size={12} strokeWidth={2.2} /> PAUSE
              </>
            )}
            {mode === 'disabled' && <Ban size={15} strokeWidth={2.2} />}
          </span>
        </div>
      </div>

      {/* Core 8px Neon Green Dot */}
      <span ref={dotRef} className="pc-dot" />
    </div>
  );
}
