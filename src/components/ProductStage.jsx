import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { selectHeroFloatingGear } from '../data/heroGearSelector';
import '../styles/product-stage.css';

const KNOWN_MISSING_SLUGS = new Set([
  'as-it-is-nutrition-atom-fury-pre-workout',
  'avvatar-nitro-energy-pre-workout',
  'nakpro-impact-mass-gainer-3kg',
  'strauss-rubber-hex-dumbbell-pair-15kg-x-2',
  'strauss-5ft-chrome-barbell-rod-20kg-plates',
  'protoner-1-litre-insulated-gym-water-bottle',
]);

export const STAGE_WORDS = [
  {
    key: 'PROTEIN',
    text: 'PROTEIN',
    grad: 'linear-gradient(135deg, #a855f7 0%, #3b82f6 100%)',
    glow: 'rgba(124, 58, 237, 0.58)',
    radial: 'rgba(124, 58, 237, 0.36)',
    fitScale: 1,
    match: (p) => p.category === 'Protein',
  },
  {
    key: 'CREATINE',
    text: 'CREATINE',
    grad: 'linear-gradient(135deg, #06e5ff 0%, #38bdf8 100%)',
    glow: 'rgba(6, 229, 255, 0.6)',
    radial: 'rgba(6, 229, 255, 0.34)',
    fitScale: 0.94,
    match: (p) => /creatine/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'PRE-WORKOUT',
    text: 'PRE-WORKOUT',
    grad: 'linear-gradient(135deg, #06e5ff 0%, #22ff88 100%)',
    glow: 'rgba(6, 229, 255, 0.56)',
    radial: 'rgba(34, 255, 136, 0.28)',
    fitScale: 0.68,
    match: (p) => /pre.?workout|amino/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'SHOES',
    text: 'SHOES',
    grad: 'linear-gradient(135deg, #ff7a1a 0%, #ff3b4e 100%)',
    glow: 'rgba(255, 122, 26, 0.62)',
    radial: 'rgba(255, 59, 78, 0.34)',
    fitScale: 1,
    match: (p) => p.category === 'Shoes',
  },
  {
    key: 'CLOTHING',
    text: 'CLOTHING',
    grad: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
    glow: 'rgba(236, 72, 153, 0.58)',
    radial: 'rgba(236, 72, 153, 0.34)',
    fitScale: 0.9,
    match: (p) => p.category === 'Clothing',
  },
  {
    key: 'EQUIPMENT',
    text: 'EQUIPMENT',
    grad: 'linear-gradient(135deg, #ffd54a 0%, #ff8a00 100%)',
    glow: 'rgba(255, 213, 74, 0.62)',
    radial: 'rgba(255, 213, 74, 0.34)',
    fitScale: 0.8,
    match: (p) => p.category === 'Equipment',
  },
];

const DESKTOP_SLOTS = [
  {
    id: 'b0',
    layer: 'back',
    depthPx: 8,
    pos: { top: '6%', left: '6%' },
    enter: { x: '-140px', y: '-160px', delay: '0.06s' },
    drift: { x: '11px', y: '-13px', dur: '10.6s', delay: '-1.1s', rx: '9deg', ry: '14deg', rz: '5deg' },
  },
  {
    id: 'b1',
    layer: 'back',
    depthPx: 8,
    pos: { bottom: '10%', left: '10%' },
    enter: { x: '-120px', y: '160px', delay: '0.14s' },
    drift: { x: '-11px', y: '12px', dur: '11.4s', delay: '-3.6s', rx: '8deg', ry: '-16deg', rz: '-4deg' },
  },
  {
    id: 'b2',
    layer: 'back',
    depthPx: 8,
    pos: { top: '8%', right: '20%' },
    enter: { x: '160px', y: '-160px', delay: '0.22s' },
    drift: { x: '10px', y: '11px', dur: '9.8s', delay: '-2.5s', rx: '-10deg', ry: '12deg', rz: '6deg' },
  },
  {
    id: 'b3',
    layer: 'back',
    depthPx: 8,
    pos: { bottom: '12%', right: '22%' },
    enter: { x: '140px', y: '160px', delay: '0.30s' },
    drift: { x: '-10px', y: '-12px', dur: '10.2s', delay: '-4.9s', rx: '7deg', ry: '-13deg', rz: '-5deg' },
  },
  {
    id: 'm0',
    layer: 'middle',
    depthPx: 18,
    orbitPhase: 0,
    pos: {},
    enter: { x: '220px', y: '-120px', delay: '0.38s' },
    drift: { x: '9px', y: '-10px', dur: '8.2s', delay: '-0.8s', rx: '12deg', ry: '18deg', rz: '7deg' },
  },
  {
    id: 'm1',
    layer: 'middle',
    depthPx: 18,
    orbitPhase: Math.PI * 0.5,
    pos: {},
    enter: { x: '240px', y: '110px', delay: '0.46s' },
    drift: { x: '-10px', y: '11px', dur: '8.9s', delay: '-2.8s', rx: '-11deg', ry: '16deg', rz: '-6deg' },
  },
  {
    id: 'm2',
    layer: 'middle',
    depthPx: 18,
    orbitPhase: Math.PI,
    pos: {},
    enter: { x: '-180px', y: '180px', delay: '0.54s' },
    drift: { x: '11px', y: '9px', dur: '7.8s', delay: '-4.1s', rx: '10deg', ry: '-17deg', rz: '5deg' },
  },
  {
    id: 'm3',
    layer: 'middle',
    depthPx: 18,
    orbitPhase: Math.PI * 1.5,
    pos: {},
    enter: { x: '180px', y: '-190px', delay: '0.62s' },
    drift: { x: '-9px', y: '-12px', dur: '9.1s', delay: '-1.6s', rx: '-9deg', ry: '14deg', rz: '-7deg' },
  },
  {
    id: 'm4',
    layer: 'middle',
    depthPx: 18,
    pos: { top: '4%', left: '42%' },
    enter: { x: '60px', y: '-200px', delay: '0.70s' },
    drift: { x: '13px', y: '10px', dur: '8.4s', delay: '-3.1s', rx: '11deg', ry: '15deg', rz: '8deg' },
  },
  {
    id: 'f0',
    layer: 'front',
    depthPx: 34,
    pos: { top: '4%', right: '24px' },
    enter: { x: '280px', y: '-160px', delay: '0.78s' },
    drift: { x: '-15px', y: '16px', dur: '6.8s', delay: '-0.5s', rx: '10deg', ry: '-18deg', rz: '6deg' },
  },
  {
    id: 'f1',
    layer: 'front',
    depthPx: 34,
    pos: { top: '42%', right: '24px' },
    enter: { x: '310px', y: '30px', delay: '0.86s' },
    drift: { x: '14px', y: '-15px', dur: '7.4s', delay: '-2.2s', rx: '-12deg', ry: '16deg', rz: '-6deg' },
  },
  {
    id: 'f2',
    layer: 'front',
    depthPx: 34,
    pos: { bottom: '6%', right: '24px' },
    enter: { x: '270px', y: '190px', delay: '0.94s' },
    drift: { x: '-14px', y: '-15px', dur: '6.5s', delay: '-4.0s', rx: '11deg', ry: '17deg', rz: '7deg' },
  },
];

const TABLET_SLOT_INDICES = [0, 2, 4, 5, 6, 8, 9, 11];
const MOBILE_SLOTS = [
  { top: '8%', left: '8%' },
  { top: '6%', right: '24px' },
  { bottom: '12%', left: '12%' },
  { bottom: '8%', right: '24px' },
  { top: '42%', right: '24px' },
];

export default function ProductStage({
  heroRef,
  pointerStateRef,
  paused = false,
  reducedMotion = false,
  isMobile = false,
  isTablet = false,
  isTouch = false,
}) {
  const { products } = useStore();
  const stageRef = useRef(null);
  const itemRefs = useRef([]);

  const [wordIdx, setWordIdx] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [cutoutFailed, setCutoutFailed] = useState({});
  const [discFailed, setDiscFailed] = useState({});
  const [shineIndex, setShineIndex] = useState(0);

  const activeWord = reducedMotion ? STAGE_WORDS[0] : STAGE_WORDS[wordIdx];
  const countLimit = isMobile ? 5 : isTablet ? 7 : 12;

  useEffect(() => {
    if (paused || reducedMotion) {
      setExiting(false);
      return undefined;
    }
    let exitTimer = 0;
    const cycleTimer = window.setTimeout(() => {
      setExiting(true);
      exitTimer = window.setTimeout(() => {
        setExiting(false);
        setWordIdx((prev) => (prev + 1) % STAGE_WORDS.length);
      }, 260);
    }, 2740);

    return () => {
      clearTimeout(cycleTimer);
      clearTimeout(exitTimer);
    };
  }, [wordIdx, paused, reducedMotion]);

  const gearList = useMemo(() => {
    const selected = selectHeroFloatingGear(products, {
      maxItems: countLimit,
      missingSlugs: KNOWN_MISSING_SLUGS,
    });
    const chosenIndices = isMobile
      ? [0, 1, 2, 3, 4]
      : isTablet
        ? TABLET_SLOT_INDICES.slice(0, countLimit)
        : DESKTOP_SLOTS.map((_, idx) => idx);

    return selected.map((entry, idx) => {
      const slot = DESKTOP_SLOTS[chosenIndices[idx % chosenIndices.length]];
      const effectivePos = isMobile ? MOBILE_SLOTS[idx] || slot.pos : slot.pos;
      const isOrbit = !isMobile && slot.orbitPhase !== undefined;
      return {
        ...entry,
        slot,
        pos: effectivePos,
        isOrbit,
      };
    });
  }, [products, countLimit, isMobile, isTablet]);

  useEffect(() => {
    if (paused || reducedMotion || gearList.length === 0) return undefined;
    const id = setInterval(() => {
      setShineIndex((prev) => {
        if (gearList.length <= 1) return 0;
        let next = Math.floor(Math.random() * gearList.length);
        if (next === prev) next = (prev + 1) % gearList.length;
        return next;
      });
    }, 2000);
    return () => clearInterval(id);
  }, [paused, reducedMotion, gearList.length]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const onScroll = () => {
      const heroEl = heroRef?.current;
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
      gearList.forEach((item, idx) => {
        const el = itemRefs.current[idx];
        if (!el) return;
        const speed = item.slot.layer === 'front' ? -135 : item.slot.layer === 'middle' ? -90 : -50;
        el.style.setProperty('--scroll-dy', `${(progress * speed).toFixed(1)}px`);
        el.style.setProperty('--scroll-alpha', `${Math.max(0, 1 - progress * 1.35).toFixed(3)}`);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [heroRef, gearList, reducedMotion]);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;
    let rafId = 0;
    const startMs = performance.now();
    const orbitStartOffset = startMs * 0.00032;
    const smooth = gearList.map(() => ({ x: 0, y: 0, rx: 0, ry: 0 }));

    const tick = (now) => {
      const ptr = pointerStateRef?.current;
      const heroRect = heroRef?.current?.getBoundingClientRect();
      const stageRect = stageRef.current?.getBoundingClientRect();
      const rxOrbit = stageRect ? Math.min(220, Math.max(110, stageRect.width * 0.34)) : 185;
      const ryOrbit = stageRect ? Math.min(130, Math.max(68, stageRect.height * 0.28)) : 96;
      const baseAngle = now * 0.00032 - orbitStartOffset + 0.35;

      gearList.forEach((item, idx) => {
        const el = itemRefs.current[idx];
        if (!el) return;
        const sm = smooth[idx];

        if (item.isOrbit) {
          const theta = baseAngle + item.slot.orbitPhase;
          const ox = Math.cos(theta) * rxOrbit;
          const oy = Math.sin(theta) * ryOrbit * 0.72;
          const depthFactor = (Math.sin(theta) + 1) * 0.5;
          const oScale = 0.78 + depthFactor * 0.3;
          const oAlpha = 0.62 + depthFactor * 0.38;
          const zVal = Math.sin(theta) >= 0 ? 6 : 3;
          el.style.setProperty('--orbit-x', `${ox.toFixed(1)}px`);
          el.style.setProperty('--orbit-y', `${oy.toFixed(1)}px`);
          el.style.setProperty('--orbit-scale', oScale.toFixed(3));
          el.style.setProperty('--orbit-alpha', oAlpha.toFixed(3));
          el.style.setProperty('--ps-z', String(zVal));
        }

        if (!isMobile && !isTouch && ptr) {
          const targetPx = ptr.active ? ptr.nx * item.slot.depthPx * 2 : 0;
          const targetPy = ptr.active ? ptr.ny * item.slot.depthPx * 2 : 0;
          sm.x += (targetPx - sm.x) * 0.1;
          sm.y += (targetPy - sm.y) * 0.1;

          let targetRepX = 0;
          let targetRepY = 0;
          if (ptr.active && heroRect) {
            const clientPtrX = heroRect.left + ptr.targetX;
            const clientPtrY = heroRect.top + ptr.targetY;
            const r = el.getBoundingClientRect();
            const dx = r.left + r.width / 2 - clientPtrX;
            const dy = r.top + r.height / 2 - clientPtrY;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.5 && dist < 120) {
              const push = ((120 - dist) / 120) * 26;
              targetRepX = (dx / dist) * push;
              targetRepY = (dy / dist) * push;
            }
          }
          sm.rx += (targetRepX - sm.rx) * 0.14;
          sm.ry += (targetRepY - sm.ry) * 0.14;

          el.style.setProperty('--par-x', `${sm.x.toFixed(1)}px`);
          el.style.setProperty('--par-y', `${sm.y.toFixed(1)}px`);
          el.style.setProperty('--repel-x', `${sm.rx.toFixed(1)}px`);
          el.style.setProperty('--repel-y', `${sm.ry.toFixed(1)}px`);
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [paused, reducedMotion, isMobile, isTouch, gearList, heroRef, pointerStateRef]);

  return (
    <div
      ref={stageRef}
      className={`ps-stage-col${paused ? ' is-paused' : ''}${reducedMotion ? ' is-reduced' : ''
        }`}
    >
      <div
        className="ps-word-glow"
        aria-hidden="true"
        style={{ '--word-radial': activeWord.radial }}
      />

      <div className="ps-ambient-layer" aria-hidden="true">
        <span className="ps-orb ps-orb-1" />
        <span className="ps-orb ps-orb-2" />
        <span className="ps-orb ps-orb-3" />
      </div>

      <div
        className="ps-letters-wrap"
        style={{
          '--word-grad': activeWord.grad,
          '--word-glow': activeWord.glow,
          '--word-fit-scale': isMobile ? Math.min(1, activeWord.fitScale + 0.08) : activeWord.fitScale,
        }}
      >
        <div className="ps-letters-parallax">
          <div
            key={activeWord.key}
            className={`ps-letters-group${exiting ? ' is-exiting' : ''}`}
            aria-label={activeWord.text}
          >
            <div className="ps-letters-back-blur" aria-hidden="true">
              {activeWord.text.split('').map((ch, idx) => (
                <span
                  key={`b-${activeWord.key}-${idx}`}
                  className="ps-char"
                  style={{ '--c-delay': `${(idx * 0.04).toFixed(2)}s` }}
                >
                  {ch}
                </span>
              ))}
            </div>

            {activeWord.text.split('').map((ch, idx) => (
              <span
                key={`f-${activeWord.key}-${idx}`}
                aria-hidden="true"
                className="ps-char"
                style={{ '--c-delay': `${(idx * 0.04).toFixed(2)}s` }}
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="ps-products-layer">
        {gearList.map((entry, idx) => {
          const { product, slot, pos, isOrbit, theme } = entry;
          const customUpload = product.image?.startsWith('data:image/');
          const cutoutKey = `${product.id}:${product.image}`;
          const tryCutout = !customUpload && !cutoutFailed[cutoutKey];
          const discAlsoBroken = Boolean(discFailed[cutoutKey]);

          if (discAlsoBroken) return null;

          const matched = activeWord.match(product);
          const cutoutSrc = `/images/hero-cutouts/${product.slug}.webp`;
          const priceStr = Number(product.discountedPrice || 0).toLocaleString('en-IN');

          return (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              className={`ps-item layer-${slot.layer}${isOrbit ? ' is-orbit' : ''}${matched ? ' is-matched' : ' is-dimmed'
                }${idx === shineIndex && !reducedMotion ? ' is-shining' : ''}`}
              aria-label={`${product.name}, ₹${priceStr}`}
              style={{
                ...pos,
                '--ps-color': theme.color,
                '--ps-glow': theme.glow,
                '--enter-x': slot.enter.x,
                '--enter-y': slot.enter.y,
                '--enter-delay': slot.enter.delay,
                '--drift-x': slot.drift.x,
                '--drift-y': slot.drift.y,
                '--drift-dur': slot.drift.dur,
                '--drift-delay': slot.drift.delay,
                '--rot-x': slot.drift.rx,
                '--rot-y': slot.drift.ry,
                '--rot-z': slot.drift.rz,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="ps-enter-wrap">
                <span className="ps-float-wrap">
                  <span className="ps-media-shell">
                    <span className="ps-contact-shadow" aria-hidden="true" />

                    {tryCutout ? (
                      <img
                        src={cutoutSrc}
                        alt={product.name}
                        width={168}
                        height={168}
                        loading="lazy"
                        className="ps-cutout-img"
                        onError={() =>
                          setCutoutFailed((prev) => ({ ...prev, [cutoutKey]: true }))
                        }
                      />
                    ) : (
                      <span className="ps-disc">
                        <img
                          src={product.image}
                          alt={product.name}
                          width={150}
                          height={150}
                          loading="lazy"
                          className="ps-disc-img"
                          onError={() =>
                            setDiscFailed((prev) => ({ ...prev, [cutoutKey]: true }))
                          }
                        />
                      </span>
                    )}

                    <span className="ps-shine-sweep" aria-hidden="true" />

                    {slot.layer === 'front' && !isMobile && !reducedMotion && (
                      <>
                        <span className="ps-spark s-1" aria-hidden="true" />
                        <span className="ps-spark s-2" aria-hidden="true" />
                        <span className="ps-spark s-3" aria-hidden="true" />
                      </>
                    )}

                    <span className="ps-price-tag">
                      <span>{product.name}</span>
                      <b>₹{priceStr}</b>
                    </span>
                  </span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

