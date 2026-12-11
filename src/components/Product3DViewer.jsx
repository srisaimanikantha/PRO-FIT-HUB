import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import ProductImage from './ProductImage';
import './Product3DViewer.css';

const ProductGLBCanvas = lazy(() => import('./ProductGLBCanvas'));

export default function Product3DViewer({ product }) {
  const [glbBuffer, setGlbBuffer] = useState(null);
  const [rotY, setRotY] = useState(0);
  const [rotX, setRotX] = useState(-6);
  const [zoom, setZoom] = useState(1);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });

  // Probe optional real GLB in /public/models/<slug>.glb
  useEffect(() => {
    let active = true;
    setGlbBuffer(null);
    async function probe() {
      try {
        const res = await fetch(`/models/${product.slug}.glb`);
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        const magic = new TextDecoder().decode(buf.slice(0, 4));
        if ((magic === 'glTF' || magic.trim().startsWith('{')) && active) {
          setGlbBuffer(buf);
        }
      } catch {
        // Fallback to CSS 3D multi-angle viewer
      }
    }
    probe();
    return () => {
      active = false;
    };
  }, [product.slug]);

  useEffect(() => {
    if (!autoRotate || glbBuffer) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      setRotY((r) => (r + 0.65) % 360);
    }, 30);
    return () => clearInterval(id);
  }, [autoRotate, glbBuffer]);

  const onPointerDown = (e) => {
    draggingRef.current = true;
    setAutoRotate(false);
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    setRotY((r) => r + dx * 0.6);
    setRotX((r) => Math.max(-22, Math.min(22, r - dy * 0.3)));
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  const snapAngle = (idx) => {
    setAutoRotate(false);
    setActiveAngleIdx(idx);
    setRotY(idx * 90);
    setRotX(-4);
  };

  const angles = ['Front', 'Side', 'Back', 'Label / Specs'];

  if (glbBuffer) {
    return (
      <div className="p3d-shell glass-dark" data-cursor="drag">
        <Suspense fallback={<div className="skeleton" style={{ height: '420px' }} />}>
          <ProductGLBCanvas buffer={glbBuffer} autoRotate={autoRotate} />
        </Suspense>
        <div className="p3d-controls">
          <span className="badge badge-cyan">
            <Icon name="RotateCw" size={16} tone="cyan" /> 360° GLB Model
          </span>
          <button
            type="button"
            className="btn-glass"
            onClick={() => setAutoRotate((p) => !p)}
          >
            {autoRotate ? 'Pause Rotate' : 'Auto Rotate'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p3d-shell glass-dark">
      <div
        className="p3d-stage"
        data-cursor="drag"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={(e) => {
          e.preventDefault();
          setZoom((z) => Math.max(0.85, Math.min(1.45, z - e.deltaY * 0.001)));
        }}
        role="region"
        aria-label="Interactive 360 degree CSS 3D product viewer"
      >
        <div
          className="p3d-cube"
          style={{
            transform: `scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          {/* Front Face */}
          <div className="p3d-face p3d-front">
            <ProductImage
              product={product}
              src={product.gallery?.[0] || product.image}
              fallbackSrc={product.image}
              alt={`${product.name} front view`}
              width={260}
              height={260}
              eager
            />
            <span className="p3d-face-tag">FRONT</span>
          </div>

          {/* Right Side Face */}
          <div className="p3d-face p3d-right">
            <ProductImage
              product={product}
              src={product.gallery?.[1] || product.image}
              fallbackSrc={product.image}
              alt={`${product.name} side view`}
              width={260}
              height={260}
              hideBadge
            />
            <span className="p3d-face-tag">SIDE • {product.brand}</span>
          </div>

          {/* Back Face */}
          <div className="p3d-face p3d-back">
            <div className="p3d-info-card">
              <h4>{product.name}</h4>
              <p>{product.description}</p>
              <ul>
                {(product.highlights || []).slice(0, 3).map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
            <span className="p3d-face-tag">BACK OVERVIEW</span>
          </div>

          {/* Left Label / Nutrition Face */}
          <div className="p3d-face p3d-left">
            <div className="p3d-info-card">
              <h4>{product.nutrition ? 'Nutrition Facts' : 'Build Specs'}</h4>
              {product.nutrition ? (
                <div className="p3d-nutri-grid">
                  <span>Serving: {product.nutrition.servingSize}</span>
                  <span>Calories: {product.nutrition.calories}</span>
                  <span>Protein: {product.nutrition.protein}</span>
                  <span>Carbs: {product.nutrition.carbs}</span>
                  <span>Fat: {product.nutrition.fat}</span>
                </div>
              ) : (
                <p>{product.ingredients}</p>
              )}
              <small style={{ opacity: 0.7 }}>{product.usage}</small>
            </div>
            <span className="p3d-face-tag">LABEL / SPECS</span>
          </div>
        </div>

        <div className="p3d-floor" aria-hidden="true" />
      </div>

      {/* Angle Switcher + Honest CSS 3D Badge */}
      <div className="p3d-controls">
        <span className="badge badge-cyan">
          <Icon name="RotateCw" size={16} tone="cyan" /> 360° CSS 3D Multi-Angle • Drag
        </span>

        <div className="p3d-angle-pills">
          {angles.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              className={`p3d-angle-btn ${activeAngleIdx === idx ? 'active' : ''}`}
              onClick={() => snapAngle(idx)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="p3d-zoom-wrap">
          <button
            type="button"
            className="btn-glass"
            style={{ padding: '7px 12px', fontSize: '0.72rem' }}
            onClick={() => setAutoRotate((p) => !p)}
          >
            {autoRotate ? 'Pause Spin' : 'Auto Spin'}
          </button>
          <input
            type="range"
            min="0.85"
            max="1.45"
            step="0.05"
            value={zoom}
            aria-label="Zoom 3D product view"
            onChange={(e) => setZoom(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}

