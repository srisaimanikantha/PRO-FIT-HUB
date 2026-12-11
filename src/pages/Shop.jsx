import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import useOverlayClass from '../hooks/useOverlayClass';
import { ALL_BRANDS, CATEGORY_DEFINITIONS } from '../data/brands';
import '../styles/shop.css';

export default function Shop() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveCat = (raw) => {
    if (!raw || raw === 'All') return 'All';
    const hit = CATEGORY_DEFINITIONS.find(
      (c) => c.name.toLowerCase() === raw.toLowerCase()
    );
    return hit ? hit.name : raw;
  };

  const [search, setSearch] = useState(
    () => searchParams.get('q') || searchParams.get('search') || ''
  );
  const [category, setCategory] = useState(() =>
    resolveCat(searchParams.get('category'))
  );
  const [subcategory, setSubcategory] = useState(() => searchParams.get('sub') || 'All');
  const [brand, setBrand] = useState(() => searchParams.get('brand') || 'All');
  const [maxPrice, setMaxPrice] = useState(55000);
  const [minDiscount, setMinDiscount] = useState(0);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'featured');
  const [indianFilter, setIndianFilter] = useState(() =>
    searchParams.get('veg') === 'true' ? 'veg' : 'all'
  );
  const [loadingPulse, setLoadingPulse] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  useOverlayClass('shop-filters', mobileFilters);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileFilters(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setCategory(resolveCat(searchParams.get('category')));
    setSubcategory(searchParams.get('sub') || 'All');
    setBrand(searchParams.get('brand') || 'All');
    setSearch(searchParams.get('q') || searchParams.get('search') || '');
    setSortBy(searchParams.get('sort') || 'featured');
    if (searchParams.get('veg') === 'true') setIndianFilter('veg');
  }, [searchParams]);

  // Brief skeleton feedback when switching category/brand
  const triggerSkeleton = () => {
    setLoadingPulse(true);
    setTimeout(() => setLoadingPulse(false), 180);
  };

  const brandCounts = useMemo(() => {
    const map = {};
    for (const p of products) map[p.brand] = (map[p.brand] || 0) + 1;
    return map;
  }, [products]);

  const activeCatObj = CATEGORY_DEFINITIONS.find((c) => c.name === category);
  const subOptions = activeCatObj ? activeCatObj.subcategories : [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.enabled === false) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (subcategory !== 'All' && p.subcategory !== subcategory) return false;
      if (brand !== 'All' && p.brand !== brand) return false;
      if (p.discountedPrice > maxPrice) return false;
      const disc =
        p.originalPrice > p.discountedPrice
          ? Math.round(((p.originalPrice - p.discountedPrice) / p.originalPrice) * 100)
          : 0;
      if (disc < minDiscount) return false;
      if (p.rating < minRating) return false;

      if (indianFilter === 'veg' && !(p.isSupplement && p.isVeg)) return false;
      if (indianFilter === 'lactoseFree' && !p.lactoseFree) return false;
      if (indianFilter === 'under1000' && p.discountedPrice >= 1000) return false;
      if (indianFilter === 'beginner' && !p.beginnerFriendly) return false;

      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.subcategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.discountedPrice - b.discountedPrice);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.discountedPrice - a.discountedPrice);
        break;
      case 'newest':
        sorted.sort(
          (a, b) =>
            (b.tags?.includes('new') ? 1 : 0) - (a.tags?.includes('new') ? 1 : 0)
        );
        break;
      case 'bestselling':
        sorted.sort(
          (a, b) =>
            (b.tags?.includes('bestseller') ? 1 : 0) -
              (a.tags?.includes('bestseller') ? 1 : 0) ||
            b.reviewsCount - a.reviewsCount
        );
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }
    return sorted;
  }, [
    products,
    search,
    category,
    subcategory,
    brand,
    maxPrice,
    minDiscount,
    minRating,
    indianFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setSubcategory('All');
    setBrand('All');
    setMaxPrice(55000);
    setMinDiscount(0);
    setMinRating(0);
    setIndianFilter('all');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="section-silver shop-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>Shop</span>
          {category !== 'All' && (
            <>
              <span>/</span>
              <span>{category}</span>
            </>
          )}
        </nav>

        <div className="section-header">
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
              <Icon name="Store" size={16} tone="purple" /> {products.length} SAMPLE ITEMS
            </span>
            <h1 className="section-title">PRO-FIT HUB CATALOGUE</h1>
            <p className="section-subtitle">
              Showing <strong>{filtered.length}</strong> products matching your filters.
            </p>
          </div>

          <div className="shop-toolbar">
            <div className="shop-search input-with-icon">
              <span className="input-lead-icon">
                <Icon name="Search" size={16} tone="purple" />
              </span>
              <input
                type="search"
                className="form-input"
                placeholder="Search name, brand, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="shop-sticky-bar">
              <button
                type="button"
                className="btn-ghost mobile-filter-btn"
                onClick={() => setMobileFilters((p) => !p)}
              >
                <Icon name="SlidersHorizontal" size={16} tone="purple" /> Filters
              </button>

              <select
                className="form-select shop-sort"
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">New Arrivals</option>
                <option value="bestselling">Best Selling</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Made for Indian Athletes Filter Chips */}
        <div className="indian-athlete-chips" role="group" aria-label="Made for Indian athletes filters">
          <span className="chips-label">Made for Indian athletes:</span>
          {[
            { id: 'all', label: 'All Gear', icon: 'Sparkles' },
            { id: 'veg', label: 'Vegetarian Supplements', icon: 'Leaf' },
            { id: 'lactoseFree', label: 'Lactose-Free', icon: 'ShieldCheck' },
            { id: 'under1000', label: 'Budget under ₹1,000', icon: 'Tag' },
            { id: 'beginner', label: 'Beginner Kits', icon: 'Award' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip ${indianFilter === c.id ? 'active' : ''}`}
              onClick={() => {
                setIndianFilter(c.id);
                triggerSkeleton();
              }}
            >
              <Icon
                name={c.icon}
                size={16}
                tone={indianFilter === c.id ? 'white' : 'purple'}
              />
              {c.label}
            </button>
          ))}
        </div>

        <div className="shop-layout">
          {mobileFilters && (
            <div
              className="shop-drawer-backdrop"
              aria-hidden="true"
              onClick={() => setMobileFilters(false)}
            />
          )}
          <aside className={`shop-sidebar card-light ${mobileFilters ? 'open' : ''}`}>
            <div className="sidebar-top">
              <strong>
                <Icon name="Filter" size={16} tone="purple" /> Filters
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button type="button" onClick={resetFilters} className="reset-btn">
                  Reset All
                </button>
                <button
                  type="button"
                  className="shop-drawer-close"
                  aria-label="Close filters"
                  onClick={() => setMobileFilters(false)}
                >
                  <Icon name="X" size={18} tone="dark" />
                </button>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSubcategory('All');
                  triggerSkeleton();
                }}
              >
                <option value="All">All Categories</option>
                {CATEGORY_DEFINITIONS.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {subOptions.length > 0 && (
              <div className="form-field">
                <label className="form-label">Subcategory</label>
                <select
                  className="form-select"
                  value={subcategory}
                  onChange={(e) => {
                    setSubcategory(e.target.value);
                    triggerSkeleton();
                  }}
                >
                  <option value="All">All Subcategories</option>
                  {subOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-field">
              <label className="form-label">Brand (with count)</label>
              <select
                className="form-select"
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  triggerSkeleton();
                }}
              >
                <option value="All">All Brands ({products.length})</option>
                {ALL_BRANDS.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name} ({brandCounts[b.name] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label className="form-label">Max Price</label>
                <strong style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-purple)' }}>
                  ₹{maxPrice.toLocaleString('en-IN')}
                </strong>
              </div>
              <input
                type="range"
                min="400"
                max="55000"
                step="250"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                style={{ accentColor: 'var(--color-purple)' }}
              />
            </div>

            <div className="form-field">
              <label className="form-label">Minimum Discount</label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[0, 15, 25, 35].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`chip ${minDiscount === pct ? 'active' : ''}`}
                    onClick={() => setMinDiscount(pct)}
                  >
                    {pct === 0 ? 'Any' : `${pct}%+`}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">Minimum Rating</label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[0, 4.5, 4.8].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`chip ${minRating === r ? 'active' : ''}`}
                    onClick={() => setMinRating(r)}
                  >
                    {r === 0 ? 'All' : `${r}★+`}
                  </button>
                ))}
              </div>
            </div>

            <div className="shop-drawer-apply">
              <button
                type="button"
                className="btn-neon"
                style={{ width: '100%' }}
                onClick={() => setMobileFilters(false)}
              >
                Apply Filters ({filtered.length} items)
              </button>
            </div>
          </aside>

          <main>
            {loadingPulse ? (
              <div className="products-grid">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: '380px' }} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state card-light">
                <Icon name="Search" size={32} tone="purple" chip chipSize="lg" />
                <h3>No matching products found</h3>
                <p style={{ color: 'var(--text-muted-light)' }}>
                  Try adjusting your price cap or clearing the active brand/diet chip.
                </p>
                <button type="button" className="btn-neon" onClick={resetFilters}>
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

