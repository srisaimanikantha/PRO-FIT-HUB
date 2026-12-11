import React, { useMemo } from 'react';
import '../styles/arena-background.css';

// Two softer volumetric beams: 1 purple, 1 orange
const BEAMS = [
  { id: 'b-purple', left: '34%', colorVar: '--beam-purple', angle: -12, sway: '10.5s', delay: '0s' },
  { id: 'b-orange', left: '72%', colorVar: '--beam-orange', angle: 11, sway: '11.8s', delay: '-2.8s' },
];

export default function ArenaBackground({
  paused = false,
  reducedMotion = false,
  isMobile = false,
  isTouch = false,
  ripples = [],
  trailPoolRef,
}) {
  const dustCount = isMobile ? 8 : 12;
  const dustParticles = useMemo(
    () =>
      Array.from({ length: dustCount }).map((_, i) => ({
        id: i,
        left: `${((i * 31 + 11) % 88) + 6}%`,
        size: i % 2 === 0 ? 3 : 2,
        dur: `${(6.2 + (i % 4) * 1.1).toFixed(2)}s`,
        delay: `-${((i * 0.85) % 6.0).toFixed(2)}s`,
      })),
    [dustCount]
  );

  const showDesktopCursor = !isMobile && !isTouch && !reducedMotion;

  return (
    <div
      className={`arena-bg${paused ? ' ab-paused' : ''}${reducedMotion ? ' ab-reduced' : ''}${
        isMobile || isTouch ? ' ab-touch' : ''
      }`}
      aria-hidden="true"
    >
      {/* Layer 1: Charcoal base gradient & soft vignette */}
      <div className="ab-layer ab-base" />
      <div className="ab-layer ab-vignette" />

      {/* Color-shifting soft radial glow behind featured product (purple -> orange -> cyan via opacity only) */}
      <div className="ab-layer ab-aura-wrap">
        <span className="ab-aura ab-aura-purple" />
        <span className="ab-aura ab-aura-orange" />
        <span className="ab-aura ab-aura-cyan" />
      </div>

      {/* Layer 2: 2 soft blurry spotlight beams (purple & orange, ~35% brightness) */}
      <div className="ab-layer ab-rig">
        {BEAMS.map((beam) => (
          <div
            key={beam.id}
            className="ab-beam-slot"
            style={{
              left: beam.left,
              '--beam-color': `var(${beam.colorVar})`,
              '--beam-rest': `${beam.angle}deg`,
              '--beam-sway-dur': beam.sway,
              '--beam-delay': beam.delay,
            }}
          >
            <span className="ab-lamp-head" />
            <div className="ab-beam-lean">
              <div className="ab-beam-cone" />
            </div>
          </div>
        ))}
      </div>

      {/* Layer 3: 12 tiny gold dust particles */}
      {!reducedMotion && (
        <div className="ab-layer ab-dust-layer">
          {dustParticles.map((p) => (
            <span
              key={p.id}
              className="ab-dust ab-gold-dust"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--dust-dur': p.dur,
                '--dust-delay': p.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Layer 4: Glossy dark arena floor */}
      <div className="ab-layer ab-floor">
        <div className="ab-floor-pool pool-1" />
        <div className="ab-floor-pool pool-2" />
        <div className="ab-floor-stage-glow" />
        {showDesktopCursor && <div className="ab-floor-cursor-pool" />}
        <div className="ab-floor-fade" />
      </div>

      {/* Dark gradient scrim behind left text column for strong contrast */}
      <div className="ab-layer ab-text-scrim" />

      {/* Desktop cursor trail & click ripples */}
      {showDesktopCursor && (
        <div className="ab-layer pa-trail-layer" ref={trailPoolRef}>
          {Array.from({ length: 12 }).map((_, idx) => (
            <span
              key={idx}
              className={`pa-trail-spark ${idx % 2 === 0 ? 'spark-gold' : 'spark-cyan'}`}
            />
          ))}
        </div>
      )}

      <div className="pa-ripples">
        {ripples.map((r) => (
          <span
            key={r.id}
            className="pa-click-ripple"
            style={{
              left: `${r.x}px`,
              top: `${r.y}px`,
              borderColor: r.color,
              boxShadow: `0 0 22px ${r.color}`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
