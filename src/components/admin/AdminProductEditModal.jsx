import React, { useEffect, useState } from 'react';
import Icon from '../Icon';
import ProductImage from '../ProductImage';
import useOverlayClass from '../../hooks/useOverlayClass';
import { ALL_BRANDS, CATEGORY_DEFINITIONS } from '../../data/brands';

function calcDiscountPct(orig, disc) {
  const o = Number(orig) || 0;
  const d = Number(disc) || 0;
  if (o <= 0 || d >= o) return 0;
  return Math.round(((o - d) / o) * 100);
}

export default function AdminProductEditModal({
  product,
  onClose,
  onSave,
  notify,
}) {
  useOverlayClass('admin-product-edit-modal', Boolean(product));

  const [form, setForm] = useState(null);
  const [previewMissing, setPreviewMissing] = useState(false);

  useEffect(() => {
    if (!product) {
      setForm(null);
      return;
    }
    const tags = Array.isArray(product.tags) ? product.tags : [];
    const nut = product.nutrition || {};
    setForm({
      name: product.name || '',
      brand: product.brand || ALL_BRANDS[0].name,
      category: product.category || CATEGORY_DEFINITIONS[0].name,
      subcategory: product.subcategory || CATEGORY_DEFINITIONS[0].subcategories[0],
      originalPrice: String(product.originalPrice ?? ''),
      discountedPrice: String(product.discountedPrice ?? ''),
      discountPct: String(calcDiscountPct(product.originalPrice, product.discountedPrice)),
      stock: String(product.stock ?? 0),
      variantsText: Array.isArray(product.variants) ? product.variants.join(', ') : '',
      image: product.image || '',
      description: product.description || '',
      ingredients: product.ingredients || '',
      servingSize: nut.servingSize || '',
      protein: nut.protein || '',
      calories: nut.calories || '',
      carbs: nut.carbs || '',
      fat: nut.fat || '',
      usage: product.usage || '',
      suitableFor: product.suitableFor || '',
      warnings: product.warnings || '',
      faqsText: (product.faqs || []).map((f) => `${f.question} | ${f.answer}`).join('\n'),
      isBestSeller:
        tags.includes('best-seller') ||
        (product.badge || '').toLowerCase().includes('best'),
      isNew:
        tags.includes('new') ||
        (product.badge || '').toLowerCase().includes('new'),
      enabled: product.enabled !== false,
    });
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product || !form) return null;

  const activeCatObj =
    CATEGORY_DEFINITIONS.find((c) => c.name === form.category) ||
    CATEGORY_DEFINITIONS[0];

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1400000) {
      notify?.('Please pick an image under 1.4 MB for LocalStorage.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: reader.result }));
      notify?.('Image uploaded (base64)');
    };
    reader.readAsDataURL(file);
  };

  const handlePriceChange = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      const orig = Number(next.originalPrice) || 0;
      const disc = Number(next.discountedPrice) || 0;
      if (field === 'discountPct') {
        const pct = Math.max(0, Math.min(95, Number(val) || 0));
        next.discountPct = val;
        if (orig > 0) {
          next.discountedPrice = String(Math.max(1, Math.round(orig * (1 - pct / 100))));
        }
      } else {
        next.discountPct = String(calcDiscountPct(orig, disc));
      }
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const origPrice = Number(form.originalPrice);
    const discPrice = Number(form.discountedPrice);
    const stockVal = Number(form.stock);

    if (!name) {
      notify?.('Product name is required.', 'error');
      return;
    }
    if (!Number.isFinite(origPrice) || origPrice < 1 || !Number.isFinite(discPrice) || discPrice < 1) {
      notify?.('Original price and sale price must be at least ₹1.', 'error');
      return;
    }
    if (!Number.isFinite(stockVal) || stockVal < 0) {
      notify?.('Stock cannot be negative.', 'error');
      return;
    }

    const baseTags = (product.tags || []).filter((t) => t !== 'best-seller' && t !== 'new');
    if (form.isBestSeller) baseTags.push('best-seller');
    if (form.isNew) baseTags.push('new');

    const badge = form.isBestSeller ? 'BEST SELLER' : form.isNew ? 'NEW' : '';
    const variants = form.variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const faqs = form.faqsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [q, a] = line.split('|').map((s) => (s || '').trim());
        return q && a ? { question: q, answer: a } : null;
      })
      .filter(Boolean);

    const nutrition =
      form.servingSize || form.protein || form.calories || form.carbs || form.fat
        ? {
            ...(product.nutrition || {}),
            servingSize: form.servingSize.trim(),
            protein: form.protein.trim(),
            calories: form.calories.trim(),
            carbs: form.carbs.trim(),
            fat: form.fat.trim(),
          }
        : product.nutrition;

    onSave(product.id, {
      name,
      brand: form.brand,
      category: form.category,
      subcategory: form.subcategory,
      originalPrice: Math.max(discPrice, Math.round(origPrice)),
      discountedPrice: Math.max(1, Math.round(discPrice)),
      stock: Math.max(0, Math.round(stockVal)),
      variants: variants.length > 0 ? variants : product.variants || ['Standard'],
      image: form.image,
      isSupplement: ['Protein', 'Performance', 'Health'].includes(form.category),
      description: form.description.trim(),
      ingredients: form.ingredients.trim(),
      nutrition,
      usage: form.usage.trim(),
      suitableFor: form.suitableFor.trim(),
      warnings: form.warnings.trim(),
      faqs,
      tags: baseTags,
      badge,
      enabled: form.enabled,
    });
    onClose();
  };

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
        aria-labelledby="edit-prod-modal-title"
      >
        <div className="admin-modal-head">
          <div>
            <span className="badge badge-tech">LIVE CATALOG EDIT</span>
            <h2 id="edit-prod-modal-title" style={{ marginTop: '4px', fontSize: '1.35rem', fontFamily: 'var(--font-display)' }}>
              EDIT PRODUCT: {product.name}
            </h2>
          </div>
          <button
            type="button"
            className="shop-drawer-close"
            aria-label="Close edit product modal"
            onClick={onClose}
          >
            <Icon name="X" size={18} tone="dark" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal-body">
            <div className="admin-2up">
              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-name">Product Name *</label>
                <input
                  id="edit-prod-name"
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-brand">Brand</label>
                <select
                  id="edit-prod-brand"
                  className="form-select"
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                >
                  {ALL_BRANDS.map((b) => (
                    <option key={b.name} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-cat">Category</label>
                <select
                  id="edit-prod-cat"
                  className="form-select"
                  value={form.category}
                  onChange={(e) => {
                    const cat = CATEGORY_DEFINITIONS.find((c) => c.name === e.target.value);
                    setForm((p) => ({
                      ...p,
                      category: e.target.value,
                      subcategory: cat?.subcategories[0] || '',
                    }));
                  }}
                >
                  {CATEGORY_DEFINITIONS.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-sub">Sub-category</label>
                <select
                  id="edit-prod-sub"
                  className="form-select"
                  value={form.subcategory}
                  onChange={(e) => setForm((p) => ({ ...p, subcategory: e.target.value }))}
                >
                  {activeCatObj.subcategories.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-2up" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-disc">Sale Price (₹) *</label>
                <input
                  id="edit-prod-disc"
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.discountedPrice}
                  onChange={(e) => handlePriceChange('discountedPrice', e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-mrp">MRP (₹) *</label>
                <input
                  id="edit-prod-mrp"
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.originalPrice}
                  onChange={(e) => handlePriceChange('originalPrice', e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-pct">Discount (%)</label>
                <input
                  id="edit-prod-pct"
                  type="number"
                  min="0"
                  max="95"
                  className="form-input"
                  value={form.discountPct}
                  onChange={(e) => handlePriceChange('discountPct', e.target.value)}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="edit-prod-stock">Stock *</label>
                <input
                  id="edit-prod-stock"
                  type="number"
                  min="0"
                  className="form-input"
                  value={form.stock}
                  onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-prod-variants">Sizes / Flavours (comma-separated)</label>
              <input
                id="edit-prod-variants"
                type="text"
                className="form-input"
                placeholder="e.g. Rich Chocolate • 1 kg, Kesar Kulfi • 2 kg"
                value={form.variantsText}
                onChange={(e) => setForm((p) => ({ ...p, variantsText: e.target.value }))}
              />
            </div>

            <div className="admin-flag-row">
              <label className="admin-flag-check">
                <input
                  type="checkbox"
                  checked={form.isBestSeller}
                  onChange={(e) => setForm((p) => ({ ...p, isBestSeller: e.target.checked }))}
                />
                Best Seller Badge
              </label>
              <label className="admin-flag-check">
                <input
                  type="checkbox"
                  checked={form.isNew}
                  onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))}
                />
                New Arrival Flag
              </label>
              <label className="admin-flag-check">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                />
                Enabled in Storefront
              </label>
            </div>

            <div className="form-field">
              <label className="form-label">Product Image (Live Preview)</label>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <ProductImage
                  src={form.image}
                  alt={form.name || 'Product preview'}
                  productName={form.name}
                  brand={form.brand}
                  category={form.category}
                  subcategory={form.subcategory}
                  width={84}
                  height={84}
                  onMissingChange={(isMiss) => setPreviewMissing(isMiss)}
                  style={{ width: '84px', height: '84px', borderRadius: '10px', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <label className="btn-ghost" style={{ cursor: 'pointer' }}>
                      <Icon name="Upload" size={16} tone="purple" /> Upload Base64 Photo
                      <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                    </label>
                    {form.image && (
                      <button
                        type="button"
                        className="chip"
                        onClick={() => setForm((p) => ({ ...p, image: '' }))}
                      >
                        <Icon name="Trash2" size={14} tone="sale" /> Clear
                      </button>
                    )}
                  </div>
                  {(!form.image || previewMissing) ? (
                    <span className="badge badge-sale" style={{ alignSelf: 'flex-start' }}>
                      <Icon name="AlertTriangle" size={12} tone="white" /> No image
                    </span>
                  ) : (
                    <span className="badge badge-success" style={{ alignSelf: 'flex-start' }}>
                      <Icon name="CheckCircle2" size={12} tone="neon" /> Image ready
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-prod-desc">Description</label>
              <textarea
                id="edit-prod-desc"
                rows={2}
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-prod-ing">Ingredients / Specs</label>
              <textarea
                id="edit-prod-ing"
                rows={2}
                className="form-textarea"
                value={form.ingredients}
                onChange={(e) => setForm((p) => ({ ...p, ingredients: e.target.value }))}
              />
            </div>

            <div className="admin-2up" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
              <div className="form-field">
                <label className="form-label">Serving Size</label>
                <input type="text" className="form-input" value={form.servingSize} onChange={(e) => setForm((p) => ({ ...p, servingSize: e.target.value }))} />
              </div>
              <div className="form-field">
                <label className="form-label">Protein</label>
                <input type="text" className="form-input" value={form.protein} onChange={(e) => setForm((p) => ({ ...p, protein: e.target.value }))} />
              </div>
              <div className="form-field">
                <label className="form-label">Calories</label>
                <input type="text" className="form-input" value={form.calories} onChange={(e) => setForm((p) => ({ ...p, calories: e.target.value }))} />
              </div>
              <div className="form-field">
                <label className="form-label">Carbs / Fat</label>
                <input type="text" className="form-input" value={form.carbs} placeholder="Carbs" onChange={(e) => setForm((p) => ({ ...p, carbs: e.target.value }))} />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Usage</label>
              <input
                type="text"
                className="form-input"
                value={form.usage}
                onChange={(e) => setForm((p) => ({ ...p, usage: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label className="form-label">FAQs (Question | Answer per line)</label>
              <textarea
                rows={2}
                className="form-textarea"
                value={form.faqsText}
                onChange={(e) => setForm((p) => ({ ...p, faqsText: e.target.value }))}
              />
            </div>
          </div>

          <div className="admin-modal-foot">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-neon">
              <Icon name="CheckCircle2" size={16} tone="dark" /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
