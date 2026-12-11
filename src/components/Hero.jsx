import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';
import ArenaBackground from './ArenaBackground';
import FeaturedSpotlight from './FeaturedSpotlight';
import PowerRoll from './PowerRoll';
import './Hero.css';

const RIPPLE_COLORS = ['#06e5ff', '#ffd54a', '#22ff88', '#ff7a1a', '#ff3b4e'];
const TRAIL_COUNT = 12;

function useCountUp(target, duration = 1150, disabled = false) {
  const [value, setValue] = useState(() => (disabled ? target : 0));

  useEffect(() => {
    if (disabled) {
      setValue(target);
      return undefined;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * target));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration, disabled]);

  return value;
}

function splitLetters(text, startIndex, accent = false) {
  return text.split('').map((ch, idx) => {
    const order = startIndex + idx;
    if (ch === ' ') {
      return (
        <span key={`${startIndex}-${idx}`} className="hero-space" aria-hidden="true">
          &nbsp;
        </span>
      );
    }
    return (
      <span
        key={`${startIndex}-${idx}`}
        aria-hidden="true"
        className={`hero-letter${accent ? ' hero-accent-letter' : ''}`}
        style={{
          '--char-delay': `${(order * 0.032).toFixed(3)}s`,
        }}
      >
        {ch}
      </span>
    );
  });
}

export default function Hero({ themeClass = '' }) {
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const shopBtnRef = useRef(null);
  const trailPoolRef = useRef(null);
  const rippleCounterRef = useRef(0);

  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isTablet, setIsTablet] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth >= 768 && window.innerWidth < 1024
      : false
  );
  const [isTouch] = useState(() =>
    typeof window !== 'undefined'
      ? 'ontouchstart' in window || navigator.maxTouchPoints > 0
      : false
  );
  const [scrolledPastCue, setScrolledPastCue] = useState(false);
  const [ripples, setRipples] = useState([]);

  const productCount = useCountUp(132, 1100, reducedMotion);
  const brandCount = useCountUp(33, 950, reducedMotion);

  // Pointer tracking refs for zero-rerender comet trail
  const pointerStateRef = useRef({
    active: false,
    targetX: 0,
    targetY: 0,
    nx: 0,
    ny: 0,
    lastMoveAt: 0,
    points: Array.from({ length: TRAIL_COUNT }, () => ({ x: 0, y: 0 })),
  });

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 768);
      setIsTablet(w >= 768 && w < 1024);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastCue(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const paused = !inView || tabHidden;

  // Smoothed rAF loop for desktop comet cursor trail
  useEffect(() => {
    if (isMobile || isTouch || reducedMotion || paused) return undefined;
    let rafId = 0;

    const frame = () => {
      const state = pointerStateRef.current;

      const poolEl = trailPoolRef.current;
      if (poolEl) {
        const sparks = poolEl.children;
        const idleMs = performance.now() - state.lastMoveAt;
        const fade = state.active ? Math.max(0, 1 - idleMs / 550) : 0;

        let leadX = state.targetX;
        let leadY = state.targetY;
        for (let i = 0; i < sparks.length; i++) {
          const pt = state.points[i];
          const ease = i === 0 ? 0.42 : 0.34;
          pt.x += (leadX - pt.x) * ease;
          pt.y += (leadY - pt.y) * ease;
          leadX = pt.x;
          leadY = pt.y;

          const scale = Math.max(0.28, 1 - i / (TRAIL_COUNT + 1));
          const alpha = fade * Math.max(0, 0.9 - i * 0.072);
          const spark = sparks[i];
          spark.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(
            1
          )}px, 0) scale(${scale.toFixed(2)})`;
          spark.style.opacity = alpha.toFixed(2);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isMobile, isTouch, reducedMotion, paused]);

  const handleMouseMove = (e) => {
    if (isMobile || isTouch || reducedMotion) return;
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const py = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const nx = px / rect.width - 0.5;
    const ny = py / rect.height - 0.5;

    const pState = pointerStateRef.current;
    if (!pState.active) {
      for (let i = 0; i < pState.points.length; i++) {
        pState.points[i].x = px;
        pState.points[i].y = py;
      }
    }
    pState.active = true;
    pState.targetX = px;
    pState.targetY = py;
    pState.nx = nx;
    pState.ny = ny;
    pState.lastMoveAt = performance.now();

    el.style.setProperty('--mx', `${px.toFixed(1)}px`);
    el.style.setProperty('--my', `${py.toFixed(1)}px`);
    el.style.setProperty('--nx', nx.toFixed(4));
    el.style.setProperty('--ny', ny.toFixed(4));
  };

  const handleMouseLeave = () => {
    const pState = pointerStateRef.current;
    pState.active = false;
    pState.nx = 0;
    pState.ny = 0;

    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty('--nx', '0');
    el.style.setProperty('--ny', '0');
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
  };

  const handleMagneticMove = (e) => {
    if (isMobile || isTouch || reducedMotion || !shopBtnRef.current) return;
    const rect = shopBtnRef.current.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 14;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 10;
    shopBtnRef.current.style.setProperty('--bx', `${dx.toFixed(1)}px`);
    shopBtnRef.current.style.setProperty('--by', `${dy.toFixed(1)}px`);
  };

  const handleMagneticLeave = () => {
    if (!shopBtnRef.current) return;
    shopBtnRef.current.style.setProperty('--bx', '0px');
    shopBtnRef.current.style.setProperty('--by', '0px');
  };

  const handleHeroClick = (e) => {
    if (reducedMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = ++rippleCounterRef.current;
    const color = RIPPLE_COLORS[id % RIPPLE_COLORS.length];
    setRipples((prev) => [...prev.slice(-4), { id, x, y, color }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 760);
  };

  return (
    <section
      ref={heroRef}
      className={`hero-section ${themeClass || 'theme-arena'}${reducedMotion ? ' hero-reduced' : ''
        }`.trim()}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleHeroClick}
    >
      <ArenaBackground
        paused={paused}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        isTouch={isTouch}
        ripples={ripples}
        trailPoolRef={trailPoolRef}
      />

      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="badge badge-gold hero-badge-reveal">
            <Icon name="Zap" size={16} tone="dark" /> PRO-FIT HUB • INDIA PERFORMANCE STORE
          </span>

          <h1 className="hero-heading" aria-label="UNLEASH YOUR INNER BEAST">
            <span className="hero-line-plain">{splitLetters('UNLEASH YOUR', 0, false)}</span>
            <span className="hero-heading-accent">
              {splitLetters('INNER ', 13, true)}
              <span className="hero-beast-flicker">{splitLetters('BEAST', 19, true)}</span>
            </span>
          </h1>

          <p className="hero-sub">
            Everything you need to build strength, power and performance.
            <span className="hero-sub-underline" aria-hidden="true" />
          </p>

          <div className="hero-ctas">
            <button
              ref={shopBtnRef}
              type="button"
              className="hero-btn-neon"
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              onClick={(e) => {
                e.stopPropagation();
                navigate('/shop');
              }}
            >
              <span>SHOP NOW</span>
              <span className="hero-btn-arrow" aria-hidden="true">
                <Icon name="ArrowRight" size={16} tone="dark" />
              </span>
            </button>

            <button
              type="button"
              className="hero-btn-glass"
              onClick={(e) => {
                e.stopPropagation();
                document
                  .getElementById('categories')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span className="hero-btn-glass-label">EXPLORE PRODUCTS</span>
            </button>
          </div>

          <div className="hero-stats-grid">
            <div className="hero-stat-card stat-gold">
              <div className="hero-stat-icon">
                <Icon name="Package" size={18} tone="gold" />
              </div>
              <div>
                <strong>{productCount}+</strong>
                <span>Indian-Market Products</span>
              </div>
            </div>

            <div className="hero-stat-card stat-neon">
              <div className="hero-stat-icon">
                <Icon name="BadgeCheck" size={18} tone="neon" />
              </div>
              <div>
                <strong>{brandCount}</strong>
                <span>Top Fitness Brands</span>
              </div>
            </div>

            <button
              type="button"
              className="hero-stat-card hero-stat-btn stat-cyan"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/shop');
              }}
            >
              <div className="hero-stat-icon">
                <Icon name="Sparkles" size={18} tone="cyan" />
              </div>
              <div>
                <strong>PRO-FIT AI</strong>
                <span>Product Assistant</span>
              </div>
            </button>
          </div>
        </div>

        {/* Right Column: Featured Product Spotlight Stage */}
        <FeaturedSpotlight
          paused={paused}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          isTablet={isTablet}
        />
      </div>

      {/* Animated scroll cue directly above the rolling showcase */}
      <button
        type="button"
        aria-label="Scroll to explore categories"
        className={`hero-scroll-cue${scrolledPastCue ? ' is-hidden' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
        }}
      >
        <span className="hero-mouse-shell" aria-hidden="true">
          <span className="hero-mouse-dot" />
        </span>
        <Icon name="ChevronDown" size={16} tone="gold" className="hero-scroll-chevron" />
      </button>

      {/* Two-row Protein Power + Creatine Power rolling showcase */}
      <PowerRoll paused={paused} reducedMotion={reducedMotion} />

      {/* Soft wave divider bridging the dark hero smoothly to the gold offer marquee */}
      <div className="hero-wave-divider" aria-hidden="true">
        <svg viewBox="0 0 1440 56" preserveAspectRatio="none">
          <defs>
            <linearGradient id="heroWaveGoldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffd54a" />
              <stop offset="50%" stopColor="#ffa726" />
              <stop offset="100%" stopColor="#ff8a00" />
            </linearGradient>
          </defs>
          <path
            d="M0,24 C260,54 520,4 780,28 C1040,52 1260,12 1440,30 L1440,56 L0,56 Z"
            fill="url(#heroWaveGoldGrad)"
          />
          <path
            d="M0,24 C260,54 520,4 780,28 C1040,52 1260,12 1440,30"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </section>
  );
}
