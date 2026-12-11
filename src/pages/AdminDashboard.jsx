import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductImage from '../components/ProductImage';
import AdminProductEditModal from '../components/admin/AdminProductEditModal';
import AdminViewOrderModal from '../components/admin/AdminViewOrderModal';
import AdminUserDrawer from '../components/admin/AdminUserDrawer';
import { useAuth } from '../context/AuthContext';
import {
  useStore,
  ORDER_STATUSES,
  ORDER_STATUS_ADMIN_LABELS,
  normalizeOrderStatus,
  formatOrderStatusLabel,
  formatPaymentMethodName,
  getPaymentStatusLabel,
  canCancelOrder,
} from '../context/StoreContext';
import { computeOrderStats } from '../utils/orderUtils';
import useOverlayClass from '../hooks/useOverlayClass';
import { ALL_BRANDS, CATEGORY_DEFINITIONS } from '../data/brands';
import '../styles/admin.css';

const EMPTY_PRODUCT = {
  name: '',
  brand: ALL_BRANDS[0].name,
  category: CATEGORY_DEFINITIONS[0].name,
  subcategory: CATEGORY_DEFINITIONS[0].subcategories[0],
  originalPrice: '',
  discountedPrice: '',
  stock: 20,
  image: '',
  isSupplement: true,
  isVeg: true,
  description: '',
  highlightsText: '',
  ingredients: '',
  usage: '',
  suitableFor: '',
  warnings: '',
  faqsText: '',
};

const EMPTY_COUPON = {
  code: '',
  type: 'flat',
  value: 250,
  minPurchase: 1500,
  enabled: true,
  description: '',
};

const VIEW_LABELS = {
  overview: 'Catalog Overview',
  'products-table': 'All Products',
  orders: 'All Orders',
  'cancelled-orders': 'Cancelled Orders',
  users: 'User Management',
  revenue: 'Revenue & Analytics',
  coupons: 'Coupons Manager',
  'low-stock': 'Low-Stock Inventory',
};

export default function AdminDashboard() {
  const { users, currentUser, toggleBlockUser, deleteUserAccount } = useAuth();
  const {
    products,
    coupons,
    orders,
    cart,
    wishlist,
    addProduct,
    updateProduct,
    duplicateProduct,
    deleteProduct,
    adjustProductPrice,
    adjustProductStock,
    handleUserOrdersCleanup,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    updateOrderStatus,
    cancelOrder,
    notify,
  } = useStore();

  const [activeView, setActiveView] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Catalog filters
  const [adminSearch, setAdminSearch] = useState('');
  const [catalogMissingOnly, setCatalogMissingOnly] = useState(false);
  const [tableCatFilter, setTableCatFilter] = useState('All');
  const [tableBrandFilter, setTableBrandFilter] = useState('All');
  const [missingImages, setMissingImages] = useState({});
  const [previewMissing, setPreviewMissing] = useState(true);

  // Orders filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderSort, setOrderSort] = useState('newest');

  // Users filters
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // all | active | blocked | admin

  // Inline low-stock edits
  const [stockDrafts, setStockDrafts] = useState({});

  // Modals & Drawers
  const [editModalProduct, setEditModalProduct] = useState(null);
  const [deleteProdTarget, setDeleteProdTarget] = useState(null);
  const [viewOrderId, setViewOrderId] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [deleteUserOrdersToo, setDeleteUserOrdersToo] = useState(false);

  // Add Product Form & Coupon Form
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [cpnForm, setCpnForm] = useState(EMPTY_COUPON);

  useOverlayClass('admin-nav-drawer', drawerOpen);
  useOverlayClass('admin-confirm-modal', Boolean(deleteProdTarget || deleteUserTarget));

  const reportRowMissing = React.useCallback((isMissing, prodId) => {
    if (!prodId) return;
    setMissingImages((prev) => {
      if (Boolean(prev[prodId]) === Boolean(isMissing)) return prev;
      return { ...prev, [prodId]: Boolean(isMissing) };
    });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setDeleteProdTarget(null);
        setDeleteUserTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const viewOrder = useMemo(
    () => (viewOrderId ? orders.find((o) => o.id === viewOrderId) || null : null),
    [orders, viewOrderId]
  );

  const selectedUser = useMemo(
    () => (selectedUserId ? users.find((u) => u.id === selectedUserId) || null : null),
    [users, selectedUserId]
  );

  const stats = useMemo(() => {
    const orderStats = computeOrderStats(orders);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
    const outStock = products.filter((p) => p.stock <= 0).length;
    const activeCoupons = coupons.filter((c) => c.enabled).length;
    return {
      totalProducts: products.length,
      totalOrders: orderStats.activeOrders,
      cancelledOrders: orderStats.cancelledOrders,
      totalUsers: users.length,
      demoRevenue: orderStats.demoRevenue,
      availableCoupons: activeCoupons,
      lowStock: lowStock + outStock,
      healthyStock: products.length - lowStock - outStock,
      outStock,
    };
  }, [products, orders, users, coupons]);

  const missingCount = useMemo(
    () => products.filter((p) => !p.image || Boolean(missingImages[p.id])).length,
    [products, missingImages]
  );

  const catChartData = useMemo(() => {
    const counts = {};
    for (const c of CATEGORY_DEFINITIONS) counts[c.name] = 0;
    for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;
    const maxVal = Math.max(1, ...Object.values(counts));
    return CATEGORY_DEFINITIONS.map((c) => ({
      name: c.name,
      count: counts[c.name] || 0,
      pct: Math.round(((counts[c.name] || 0) / maxVal) * 100),
    }));
  }, [products]);

  // Revenue analytics computations
  const revenueAnalytics = useMemo(() => {
    const activeNonCancelled = orders.filter(
      (o) => normalizeOrderStatus(o.status) !== 'cancelled'
    );
    const paidOrActiveOrders = activeNonCancelled;
    const byCat = {};
    for (const c of CATEGORY_DEFINITIONS) byCat[c.name] = 0;
    for (const o of activeNonCancelled) {
      for (const item of o.items || []) {
        const cat = item.category || products.find((p) => p.id === item.id)?.category || 'Accessories';
        const lineAmt = Number(item.lineTotal ?? (item.unitPrice ?? item.price ?? 0) * (item.quantity || 1)) || 0;
        byCat[cat] = (byCat[cat] || 0) + lineAmt;
      }
    }
    const maxCatRev = Math.max(1, ...Object.values(byCat));
    const categoryRows = CATEGORY_DEFINITIONS.map((c) => ({
      name: c.name,
      revenue: byCat[c.name] || 0,
      pct: Math.round(((byCat[c.name] || 0) / maxCatRev) * 100),
    }));

    // Orders over time by day (last 6 dates present)
    const byDate = {};
    for (const o of activeNonCancelled) {
      const label = new Date(o.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      byDate[label] = (byDate[label] || 0) + (Number(o.finalAmount ?? o.total ?? 0) || 0);
    }
    const timePoints = Object.entries(byDate).slice(-7);
    const maxDayRev = Math.max(1, ...timePoints.map(([, v]) => v));

    return {
      paidOrders: paidOrActiveOrders,
      categoryRows,
      timeSeries: timePoints.map(([label, amount]) => ({
        label,
        amount,
        pct: Math.round((amount / maxDayRev) * 100),
      })),
    };
  }, [orders, products]);

  // Order lookup stats per user
  const userOrderStatsMap = useMemo(() => {
    const map = {};
    for (const u of users) map[u.id] = { orders: [], count: 0, spent: 0 };
    for (const o of orders) {
      const owner =
        users.find((u) => u.id === o.userId) ||
        users.find((u) => o.email && u.email.toLowerCase() === o.email.toLowerCase());
      if (!owner) continue;
      map[owner.id].orders.push(o);
      map[owner.id].count += 1;
      if (normalizeOrderStatus(o.status) !== 'cancelled') {
        map[owner.id].spent += Number(o.finalAmount ?? o.total ?? 0) || 0;
      }
    }
    return map;
  }, [users, orders]);

  const activeCatObj =
    CATEGORY_DEFINITIONS.find((c) => c.name === prodForm.category) ||
    CATEGORY_DEFINITIONS[0];

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1400000) {
      notify('Please pick an image under 1.4 MB for LocalStorage.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProdForm((p) => ({ ...p, image: reader.result }));
      notify('Image uploaded (base64)');
    };
    reader.readAsDataURL(file);
  };

  const parseFaqs = (text) =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [q, a] = line.split('|').map((s) => (s || '').trim());
        return q && a ? { question: q, answer: a } : null;
      })
      .filter(Boolean);

  const handleAddProductSubmit = (e) => {
    e.preventDefault();
    if (!prodForm.name.trim() || !prodForm.originalPrice || !prodForm.discountedPrice) {
      notify('Name, original price, and discounted price are required.', 'error');
      return;
    }
    addProduct({
      name: prodForm.name.trim(),
      brand: prodForm.brand,
      category: prodForm.category,
      subcategory: prodForm.subcategory,
      originalPrice: Math.max(1, Number(prodForm.originalPrice)),
      discountedPrice: Math.max(1, Number(prodForm.discountedPrice)),
      stock: Math.max(0, Number(prodForm.stock)),
      image: prodForm.image,
      isSupplement: prodForm.isSupplement,
      isVeg: prodForm.isVeg,
      enabled: true,
      description: prodForm.description.trim(),
      highlights: prodForm.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      ingredients: prodForm.ingredients.trim(),
      usage: prodForm.usage.trim(),
      suitableFor: prodForm.suitableFor.trim(),
      warnings: prodForm.warnings.trim(),
      faqs: parseFaqs(prodForm.faqsText),
    });
    setProdForm(EMPTY_PRODUCT);
  };

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    if (!cpnForm.code.trim()) {
      notify('Coupon code is required.', 'error');
      return;
    }
    const payload = {
      ...cpnForm,
      code: cpnForm.code.trim().toUpperCase(),
      value: Number(cpnForm.value),
      minPurchase: Number(cpnForm.minPurchase),
      description:
        cpnForm.description.trim() ||
        `${cpnForm.type === 'percent' ? `${cpnForm.value}% OFF` : `₹${cpnForm.value} OFF`} (Min ₹${cpnForm.minPurchase})`,
    };
    if (editingCouponId) {
      updateCoupon(editingCouponId, payload);
      setEditingCouponId(null);
      setCpnForm(EMPTY_COUPON);
    } else {
      const res = addCoupon(payload);
      if (!res.ok) notify(res.error, 'error');
      else setCpnForm(EMPTY_COUPON);
    }
  };

  const handleSelectKpi = (viewKey) => {
    if (viewKey === 'cancelled-orders') {
      setOrderStatusFilter('cancelled');
    } else if (viewKey === 'orders') {
      setOrderStatusFilter('All');
    }
    setActiveView((prev) => (prev === viewKey ? 'overview' : viewKey));
  };

  const handleConfirmDeleteProduct = () => {
    if (!deleteProdTarget) return;
    deleteProduct(deleteProdTarget.id);
    setDeleteProdTarget(null);
  };

  const handleToggleBlock = (userId) => {
    const res = toggleBlockUser(userId);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    notify(res.blocked ? `${res.user.name} blocked` : `${res.user.name} unblocked`, 'info');
  };

  const handleConfirmDeleteUser = () => {
    if (!deleteUserTarget) return;
    const res = deleteUserAccount(deleteUserTarget.id);
    if (!res.ok) {
      notify(res.error, 'error');
      setDeleteUserTarget(null);
      return;
    }
    handleUserOrdersCleanup(deleteUserTarget.id, deleteUserTarget.email, deleteUserOrdersToo);
    notify(
      deleteUserOrdersToo
        ? `Deleted ${deleteUserTarget.name} and their orders`
        : `Deleted ${deleteUserTarget.name} (orders retained as Deleted user)`,
      'info'
    );
    if (selectedUserId === deleteUserTarget.id) setSelectedUserId(null);
    setDeleteUserTarget(null);
    setDeleteUserOrdersToo(false);
  };

  const visibleCatalogProducts = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (catalogMissingOnly && p.image && !missingImages[p.id]) return false;
      if (tableCatFilter !== 'All' && p.category !== tableCatFilter) return false;
      if (tableBrandFilter !== 'All' && p.brand !== tableBrandFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q);
    });
  }, [products, adminSearch, catalogMissingOnly, missingImages, tableCatFilter, tableBrandFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const list = orders.filter((o) => {
      const st = normalizeOrderStatus(o.status);
      if (activeView === 'cancelled-orders' && st !== 'cancelled') return false;
      if (orderStatusFilter !== 'All' && st !== orderStatusFilter) return false;
      if (!q) return true;
      return `${o.id} ${o.customerName} ${o.email} ${o.city} ${o.cancelReason || ''}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (orderSort === 'oldest') return new Date(a.date) - new Date(b.date);
      if (orderSort === 'highest') return (b.finalAmount ?? b.total ?? 0) - (a.finalAmount ?? a.total ?? 0);
      if (orderSort === 'lowest') return (a.finalAmount ?? a.total ?? 0) - (b.finalAmount ?? b.total ?? 0);
      return new Date(b.date) - new Date(a.date);
    });
  }, [orders, activeView, orderStatusFilter, orderSearch, orderSort]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === 'active' && u.blocked) return false;
      if (userFilter === 'blocked' && !u.blocked) return false;
      if (userFilter === 'admin' && u.role !== 'admin') return false;
      if (!q) return true;
      return `${u.name} ${u.email} ${u.phone || ''}`.toLowerCase().includes(q);
    });
  }, [users, userFilter, userSearch]);

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.stock <= 10)
        .sort((a, b) => a.stock - b.stock),
    [products]
  );

  const healthyPct = Math.round(
    (stats.healthyStock / Math.max(1, stats.totalProducts)) * 100
  );

  const KPI_CARDS = [
    { key: 'products-table', label: 'Total Products', value: stats.totalProducts, icon: 'Package', tone: 'purple' },
    { key: 'orders', label: 'Total Orders', value: stats.totalOrders, icon: 'ShoppingBag', tone: 'blue' },
    { key: 'cancelled-orders', label: 'Cancelled Orders', value: stats.cancelledOrders, icon: 'XCircle', tone: 'sale' },
    { key: 'users', label: 'Users', value: stats.totalUsers, icon: 'Users', tone: 'cyan' },
    { key: 'revenue', label: 'Total Revenue', value: `₹${stats.demoRevenue.toLocaleString('en-IN')}`, icon: 'IndianRupee', tone: 'neon' },
    { key: 'coupons', label: 'Available Coupons', value: stats.availableCoupons, icon: 'Ticket', tone: 'gold' },
    { key: 'low-stock', label: 'Low-Stock (≤10)', value: stats.lowStock, icon: 'AlertTriangle', tone: 'sale' },
  ];

  return (
    <div className="section-silver admin-page">
      {drawerOpen && (
        <div
          className="admin-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside
        className={`admin-mobile-drawer card-light${drawerOpen ? ' open' : ''}`}
        aria-label="Admin sections drawer"
      >
        <div className="admin-mobile-drawer-head">
          <strong>Admin Sections</strong>
          <button
            type="button"
            className="shop-drawer-close"
            aria-label="Close admin menu"
            onClick={() => setDrawerOpen(false)}
          >
            <Icon name="X" size={18} tone="dark" />
          </button>
        </div>
        {['overview', 'products-table', 'orders', 'cancelled-orders', 'users', 'revenue', 'coupons', 'low-stock'].map((key) => (
          <button
            key={key}
            type="button"
            className={`admin-nav-btn${activeView === key ? ' active' : ''}`}
            onClick={() => {
              if (key === 'cancelled-orders') setOrderStatusFilter('cancelled');
              else if (key === 'orders') setOrderStatusFilter('All');
              setActiveView(key);
              setDrawerOpen(false);
            }}
          >
            {VIEW_LABELS[key]}
          </button>
        ))}
      </aside>

      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="section-eyebrow" style={{ color: 'var(--color-purple)' }}>
              <Icon name="LayoutDashboard" size={16} tone="purple" /> ADMIN CONTROL CENTER
            </span>
            <h1 className="section-title">STORE &amp; AI KNOWLEDGE DASHBOARD</h1>
            <p className="section-subtitle">
              Click any metric card to inspect live products, orders, users, revenue charts, or stock controls.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost admin-drawer-toggle"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="Menu" size={18} tone="purple" /> Admin Menu
          </button>
        </div>

        {/* 7 Clickable KPI Stat Cards */}
        <div className="admin-kpi-grid" role="region" aria-label="Dashboard statistics">
          {KPI_CARDS.map((card) => (
            <button
              key={card.key}
              type="button"
              className={`admin-kpi-btn card-light ${activeView === card.key ? 'active' : ''}`}
              aria-pressed={activeView === card.key}
              onClick={() => handleSelectKpi(card.key)}
            >
              <div className="admin-kpi-left">
                <Icon name={card.icon} size={24} tone={card.tone} chip chipSize="md" />
                <div>
                  <span>{card.label}</span>
                  <strong>{card.value}</strong>
                </div>
              </div>
              <span className="admin-kpi-view">
                View <Icon name="ArrowRight" size={14} tone="purple" />
              </span>
            </button>
          ))}
        </div>

        {/* Quick Navigation Tabs */}
        <div className="tabs-row">
          <button type="button" className={`tab-btn ${activeView === 'overview' ? 'active' : ''}`} onClick={() => setActiveView('overview')}>
            <Icon name="LayoutDashboard" size={16} /> Overview &amp; Add Product
          </button>
          <button type="button" className={`tab-btn ${activeView === 'products-table' ? 'active' : ''}`} onClick={() => setActiveView('products-table')}>
            <Icon name="Package" size={16} /> Products ({products.length})
          </button>
          <button type="button" className={`tab-btn ${activeView === 'orders' ? 'active' : ''}`} onClick={() => { setOrderStatusFilter('All'); setActiveView('orders'); }}>
            <Icon name="ShoppingBag" size={16} /> Orders ({orders.length})
          </button>
          <button type="button" className={`tab-btn ${activeView === 'users' ? 'active' : ''}`} onClick={() => setActiveView('users')}>
            <Icon name="Users" size={16} /> Users ({users.length})
          </button>
          <button type="button" className={`tab-btn ${activeView === 'coupons' ? 'active' : ''}`} onClick={() => setActiveView('coupons')}>
            <Icon name="Ticket" size={16} /> Coupons ({coupons.length})
          </button>
        </div>

        {/* === OVERVIEW VIEW === */}
        {activeView === 'overview' && (
          <>
            <div className="admin-charts-grid">
              <div className="card-light admin-chart-card">
                <h3>Catalog Distribution by Category (CSS Bar Chart)</h3>
                <div className="css-bar-chart">
                  {catChartData.map((row) => (
                    <div key={row.name} className="css-bar-row">
                      <span>{row.name}</span>
                      <div className="css-bar-track">
                        <div className="css-bar-fill" style={{ width: `${row.pct}%` }} />
                      </div>
                      <strong>{row.count}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-light admin-chart-card">
                <h3>Inventory Health (SVG Ring Chart)</h3>
                <div className="svg-donut-wrap">
                  <svg width="136" height="136" viewBox="0 0 120 120" aria-label="Inventory stock health chart">
                    <circle cx="60" cy="60" r="48" fill="none" stroke="#dde2ed" strokeWidth="14" />
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#10b960"
                      strokeWidth="14"
                      strokeDasharray={`${(healthyPct / 100) * 301.6} 301.6`}
                      transform="rotate(-90 60 60)"
                    />
                    <text x="60" y="65" textAnchor="middle" fontWeight="800" fontSize="20" fill="#0f121b">
                      {healthyPct}%
                    </text>
                  </svg>
                  <div className="donut-legend">
                    <div><b style={{ background: '#10b960' }} /> Healthy Stock: {stats.healthyStock}</div>
                    <div><b style={{ background: '#ff7a1a' }} /> Low/Out Stock: {stats.lowStock}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="admin-two-col">
              <form onSubmit={handleAddProductSubmit} className="card-light admin-form">
                <h2>Add Product + AI Knowledge</h2>

                <div className="form-field">
                  <label className="form-label">Product Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={prodForm.name}
                    onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="admin-2up">
                  <div className="form-field">
                    <label className="form-label">Brand</label>
                    <select className="form-select" value={prodForm.brand} onChange={(e) => setProdForm((p) => ({ ...p, brand: e.target.value }))}>
                      {ALL_BRANDS.map((b) => (
                        <option key={b.name} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={prodForm.category}
                      onChange={(e) => {
                        const cat = CATEGORY_DEFINITIONS.find((c) => c.name === e.target.value);
                        setProdForm((p) => ({
                          ...p,
                          category: e.target.value,
                          subcategory: cat?.subcategories[0] || '',
                          isSupplement: ['Protein', 'Performance', 'Health'].includes(e.target.value),
                        }));
                      }}
                    >
                      {CATEGORY_DEFINITIONS.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label">Subcategory</label>
                    <select className="form-select" value={prodForm.subcategory} onChange={(e) => setProdForm((p) => ({ ...p, subcategory: e.target.value }))}>
                      {activeCatObj.subcategories.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label">Stock</label>
                    <input type="number" min="0" className="form-input" value={prodForm.stock} onChange={(e) => setProdForm((p) => ({ ...p, stock: e.target.value }))} required />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Original Price (₹)</label>
                    <input type="number" min="1" className="form-input" value={prodForm.originalPrice} onChange={(e) => setProdForm((p) => ({ ...p, originalPrice: e.target.value }))} required />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Discounted Price (₹)</label>
                    <input type="number" min="1" className="form-input" value={prodForm.discountedPrice} onChange={(e) => setProdForm((p) => ({ ...p, discountedPrice: e.target.value }))} required />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Product Image (Upload Photo)</label>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <ProductImage
                      src={prodForm.image}
                      alt={prodForm.name || 'Upload preview'}
                      productName={prodForm.name || 'New Product'}
                      brand={prodForm.brand}
                      category={prodForm.category}
                      subcategory={prodForm.subcategory}
                      width={84}
                      height={84}
                      onMissingChange={(isMiss) => setPreviewMissing(isMiss)}
                      style={{ width: '84px', height: '84px', borderRadius: '10px', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <label className="btn-ghost" style={{ flex: 1, cursor: 'pointer' }}>
                          <Icon name="Upload" size={16} tone="purple" /> Upload Image
                          <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                        </label>
                        {prodForm.image && (
                          <button
                            type="button"
                            className="chip"
                            aria-label="Clear product image"
                            onClick={() => setProdForm((p) => ({ ...p, image: '' }))}
                          >
                            <Icon name="Trash2" size={14} tone="sale" /> Clear
                          </button>
                        )}
                      </div>
                      {(!prodForm.image || previewMissing) ? (
                        <span className="badge badge-sale" style={{ alignSelf: 'flex-start' }}>
                          <Icon name="AlertTriangle" size={13} tone="white" /> No image
                        </span>
                      ) : (
                        <span className="badge badge-success" style={{ alignSelf: 'flex-start' }}>
                          <Icon name="CheckCircle2" size={13} tone="neon" /> Image ready
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">AI Knowledge: Description</label>
                  <textarea rows={2} className="form-textarea" value={prodForm.description} onChange={(e) => setProdForm((p) => ({ ...p, description: e.target.value }))} />
                </div>

                <div className="form-field">
                  <label className="form-label">AI Knowledge: Ingredients / Specs</label>
                  <textarea rows={2} className="form-textarea" value={prodForm.ingredients} onChange={(e) => setProdForm((p) => ({ ...p, ingredients: e.target.value }))} />
                </div>

                <div className="form-field">
                  <label className="form-label">AI Knowledge: Usage &amp; Suitable For</label>
                  <input type="text" className="form-input" placeholder="Usage instructions..." value={prodForm.usage} onChange={(e) => setProdForm((p) => ({ ...p, usage: e.target.value }))} />
                  <input type="text" className="form-input" placeholder="Suitable for..." value={prodForm.suitableFor} onChange={(e) => setProdForm((p) => ({ ...p, suitableFor: e.target.value }))} />
                </div>

                <div className="form-field">
                  <label className="form-label">AI Knowledge: Warnings &amp; FAQs (Q | A per line)</label>
                  <input type="text" className="form-input" placeholder="Warnings..." value={prodForm.warnings} onChange={(e) => setProdForm((p) => ({ ...p, warnings: e.target.value }))} />
                  <textarea rows={2} className="form-textarea" placeholder="Is it veg? | Yes, 100% vegetarian." value={prodForm.faqsText} onChange={(e) => setProdForm((p) => ({ ...p, faqsText: e.target.value }))} />
                </div>

                <button type="submit" className="btn-neon">
                  <Icon name="Plus" size={16} tone="dark" /> Add Product
                </button>
              </form>

              {/* Product List with Scrollbar Spacing + Missing Image Filter */}
              <div className="card-light admin-list-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h2>Catalog ({visibleCatalogProducts.length})</h2>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`chip ${catalogMissingOnly ? 'active' : ''}`}
                      onClick={() => setCatalogMissingOnly((v) => !v)}
                    >
                      <span className="admin-missing-dot" /> Missing image ({missingCount})
                    </button>
                    <input
                      type="search"
                      className="form-input"
                      style={{ maxWidth: '210px' }}
                      placeholder="Filter catalog..."
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-scroll-list">
                  {visibleCatalogProducts.map((p) => {
                    const hasNoImg = !p.image || Boolean(missingImages[p.id]);
                    return (
                      <div key={p.id} className="admin-item-row">
                        <ProductImage
                          product={p}
                          src={p.image}
                          fallbackSrc={p.fallbackImage}
                          alt={p.name}
                          width={50}
                          height={50}
                          hideBadge
                          onMissingChange={reportRowMissing}
                          style={{ width: '50px', height: '50px', borderRadius: '8px', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: '170px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {hasNoImg && (
                              <span
                                className="admin-missing-dot"
                                title="Missing product photo"
                                aria-label="Missing image"
                              />
                            )}
                            <strong>{p.name}</strong>
                            {p.enabled === false && (
                              <span className="badge badge-sale">DISABLED</span>
                            )}
                            {hasNoImg && (
                              <span className="badge badge-sale">No image</span>
                            )}
                          </div>
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                            {p.brand} • {p.category} • Stock: <b>{p.stock}</b>
                          </div>
                          <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--color-purple)' }}>
                            ₹{p.discountedPrice.toLocaleString('en-IN')}{' '}
                            <span style={{ textDecoration: 'line-through', opacity: 0.6, fontSize: 'var(--fs-xs)' }}>
                              ₹{p.originalPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        <div className="admin-row-btns">
                          <button type="button" className="chip" onClick={() => adjustProductPrice(p.id, -100)}>-₹100</button>
                          <button type="button" className="chip" onClick={() => adjustProductPrice(p.id, 100)}>+₹100</button>
                          <button type="button" className="chip" onClick={() => adjustProductStock(p.id, 5)}>+5 Stock</button>
                          <button
                            type="button"
                            className="chip admin-chip-edit"
                            title="Edit product"
                            aria-label="Edit product"
                            onClick={() => setEditModalProduct(p)}
                          >
                            <Icon name="Pencil" size={16} tone="inherit" />
                          </button>
                          <button
                            type="button"
                            className="chip admin-chip-danger"
                            title="Delete product"
                            aria-label="Delete product"
                            onClick={() => setDeleteProdTarget(p)}
                          >
                            <Icon name="Trash2" size={16} tone="inherit" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {/* === DETAIL VIEWS (FROM KPI CARDS OR TABS) === */}
        {activeView !== 'overview' && (
          <div className="card-light admin-detail-panel">
            <div className="admin-detail-head">
              <div>
                <div className="admin-breadcrumb">
                  <button
                    type="button"
                    style={{ fontWeight: 800, color: 'var(--color-purple)' }}
                    onClick={() => setActiveView('overview')}
                  >
                    Dashboard
                  </button>
                  <span>/</span>
                  <span>{VIEW_LABELS[activeView]}</span>
                </div>
                <h2 style={{ marginTop: '4px', fontSize: '1.5rem', fontFamily: 'var(--font-display)' }}>
                  {VIEW_LABELS[activeView]}
                </h2>
              </div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setActiveView('overview')}
              >
                <Icon name="ArrowLeft" size={16} tone="purple" /> Back to Overview
              </button>
            </div>

            {/* 1. FULL PRODUCTS TABLE */}
            {activeView === 'products-table' && (
              <>
                <div className="admin-filter-toolbar">
                  <input
                    type="search"
                    className="form-input"
                    style={{ maxWidth: '240px' }}
                    placeholder="Search name, brand..."
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                  />
                  <select
                    className="form-select"
                    style={{ maxWidth: '180px' }}
                    value={tableCatFilter}
                    onChange={(e) => setTableCatFilter(e.target.value)}
                  >
                    <option value="All">All Categories</option>
                    {CATEGORY_DEFINITIONS.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    className="form-select"
                    style={{ maxWidth: '180px' }}
                    value={tableBrandFilter}
                    onChange={(e) => setTableBrandFilter(e.target.value)}
                  >
                    <option value="All">All Brands</option>
                    {ALL_BRANDS.map((b) => (
                      <option key={b.name} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`chip ${catalogMissingOnly ? 'active' : ''}`}
                    onClick={() => setCatalogMissingOnly((v) => !v)}
                  >
                    <span className="admin-missing-dot" /> Missing image ({missingCount})
                  </button>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleCatalogProducts.map((p) => {
                        const isMiss = !p.image || Boolean(missingImages[p.id]);
                        return (
                          <tr key={p.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <ProductImage
                                  product={p}
                                  src={p.image}
                                  alt={p.name}
                                  width={40}
                                  height={40}
                                  hideBadge
                                  onMissingChange={reportRowMissing}
                                  style={{ width: '40px', height: '40px', borderRadius: '6px', flexShrink: 0 }}
                                />
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                                    {isMiss && <span className="admin-missing-dot" title="Missing photo" />}
                                    <span>{p.name}</span>
                                  </div>
                                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                                    {p.subcategory}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>{p.brand}</td>
                            <td>{p.category}</td>
                            <td>
                              <b>₹{p.discountedPrice.toLocaleString('en-IN')}</b>{' '}
                              <span style={{ textDecoration: 'line-through', opacity: 0.55, fontSize: 'var(--fs-xs)' }}>
                                ₹{p.originalPrice.toLocaleString('en-IN')}
                              </span>
                            </td>
                            <td><b>{p.stock}</b></td>
                            <td>
                              <span className={`badge ${p.enabled === false ? 'badge-sale' : 'badge-success'}`}>
                                {p.enabled === false ? 'DISABLED' : 'ENABLED'}
                              </span>
                            </td>
                            <td>
                              <div className="admin-row-btns">
                                <button
                                  type="button"
                                  className="chip admin-chip-edit"
                                  title="Edit product"
                                  aria-label="Edit product"
                                  onClick={() => setEditModalProduct(p)}
                                >
                                  <Icon name="Pencil" size={14} tone="inherit" /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="chip"
                                  title="Duplicate product"
                                  aria-label={`Duplicate ${p.name}`}
                                  onClick={() => duplicateProduct(p.id)}
                                >
                                  <Icon name="Copy" size={14} tone="inherit" /> Duplicate
                                </button>
                                <button
                                  type="button"
                                  className="chip admin-chip-danger"
                                  title="Delete product"
                                  aria-label="Delete product"
                                  onClick={() => setDeleteProdTarget(p)}
                                >
                                  <Icon name="Trash2" size={14} tone="inherit" /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 2 & 3. ORDERS & CANCELLED ORDERS */}
            {(activeView === 'orders' || activeView === 'cancelled-orders') && (
              <>
                <div className="admin-filter-toolbar">
                  {activeView === 'orders' && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {['All', ...ORDER_STATUSES].map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`chip ${orderStatusFilter === st ? 'active' : ''}`}
                          onClick={() => setOrderStatusFilter(st)}
                        >
                          {st === 'All' ? `All (${orders.length})` : formatOrderStatusLabel(st)}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    type="search"
                    className="form-input"
                    style={{ maxWidth: '230px', marginLeft: 'auto' }}
                    placeholder="Search order ID, customer..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                  <select
                    className="form-select"
                    style={{ maxWidth: '170px' }}
                    value={orderSort}
                    onChange={(e) => setOrderSort(e.target.value)}
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="highest">Highest Total</option>
                    <option value="lowest">Lowest Total</option>
                  </select>
                </div>

                {filteredOrders.length === 0 ? (
                  <p style={{ color: 'var(--text-muted-light)' }}>No matching orders found.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Total</th>
                          <th>Payment</th>
                          <th>Status</th>
                          {activeView === 'cancelled-orders' && (
                            <>
                              <th>Cancel Reason</th>
                              <th>Cancelled Date</th>
                            </>
                          )}
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((o) => {
                          const normStatus = normalizeOrderStatus(o.status);
                          const isCancelled = normStatus === 'cancelled';
                          const total = o.finalAmount ?? o.total ?? 0;
                          const badgeClass =
                            isCancelled
                              ? 'badge badge-sale'
                              : normStatus === 'delivered'
                              ? 'badge badge-success'
                              : normStatus === 'shipped'
                              ? 'badge badge-cyan'
                              : normStatus === 'processing'
                              ? 'badge badge-gold'
                              : 'badge badge-tech';

                          return (
                            <tr key={o.id}>
                              <td><strong>{o.id}</strong></td>
                              <td>
                                <div>{o.customerName || 'Deleted user'}</div>
                                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                                  {o.email || '—'}
                                </div>
                              </td>
                              <td>{new Date(o.date).toLocaleDateString('en-IN')}</td>
                              <td>{o.items?.length || 0}</td>
                              <td>
                                <span className={isCancelled ? 'order-total-strike' : ''} style={{ fontWeight: 700 }}>
                                  ₹{total.toLocaleString('en-IN')}
                                </span>
                              </td>
                              <td>
                                <div>{formatPaymentMethodName(o.paymentMethod)}</div>
                                <span className="badge badge-gold" style={{ marginTop: '2px' }}>
                                  {getPaymentStatusLabel(o)}
                                </span>
                              </td>
                              <td>
                                <span className={badgeClass}>{formatOrderStatusLabel(normStatus)}</span>
                              </td>
                              {activeView === 'cancelled-orders' && (
                                <>
                                  <td>{o.cancelReason || '—'}</td>
                                  <td>
                                    {o.cancelledAt ? new Date(o.cancelledAt).toLocaleString('en-IN') : '—'}
                                  </td>
                                </>
                              )}
                              <td>
                                <div className="admin-row-btns">
                                  <button
                                    type="button"
                                    className="chip"
                                    title="View order"
                                    aria-label={`View order ${o.id}`}
                                    onClick={() => setViewOrderId(o.id)}
                                  >
                                    <Icon name="Eye" size={14} tone="inherit" /> View
                                  </button>
                                  <Link
                                    to={`/invoice/${o.id}`}
                                    state={{ from: 'admin' }}
                                    className="chip"
                                    title="Open invoice"
                                    aria-label={`Open invoice ${o.id}`}
                                  >
                                    <Icon name="FileText" size={14} tone="inherit" /> Invoice
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* 4. USERS MANAGEMENT */}
            {activeView === 'users' && (
              <>
                <div className="admin-filter-toolbar">
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      ['all', `All (${users.length})`],
                      ['active', 'Active'],
                      ['blocked', 'Blocked'],
                      ['admin', 'Admin'],
                    ].map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        className={`chip ${userFilter === k ? 'active' : ''}`}
                        onClick={() => setUserFilter(k)}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    className="form-input"
                    style={{ maxWidth: '240px', marginLeft: 'auto' }}
                    placeholder="Search name, email, phone..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Orders</th>
                        <th>Total Spent</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => {
                        const uStats = userOrderStatsMap[u.id] || { count: 0, spent: 0 };
                        const isProtected = u.role === 'admin' || u.id === currentUser?.id;
                        const initials = (u.name || 'U')
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase() || '')
                          .join('');
                        return (
                          <tr key={u.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span className="admin-user-avatar">{initials}</span>
                                <div>
                                  <div style={{ fontWeight: 700 }}>{u.name}</div>
                                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                                    {u.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>{u.phone || '—'}</td>
                            <td>
                              <span className={`badge ${u.role === 'admin' ? 'badge-gold' : 'badge-tech'}`}>
                                {u.role.toUpperCase()}
                              </span>
                            </td>
                            <td>{u.joinedAt ? new Date(u.joinedAt).toLocaleDateString('en-IN') : '—'}</td>
                            <td><b>{uStats.count}</b></td>
                            <td><b>₹{uStats.spent.toLocaleString('en-IN')}</b></td>
                            <td>
                              <span className={`badge ${u.blocked ? 'badge-sale' : 'badge-success'}`}>
                                {u.blocked ? 'BLOCKED' : 'ACTIVE'}
                              </span>
                            </td>
                            <td>
                              <div className="admin-row-btns">
                                <button
                                  type="button"
                                  className="chip"
                                  title="View user details"
                                  aria-label={`View user ${u.name}`}
                                  onClick={() => setSelectedUserId(u.id)}
                                >
                                  <Icon name="Eye" size={14} tone="inherit" /> View
                                </button>
                                <button
                                  type="button"
                                  className="chip"
                                  disabled={isProtected}
                                  title={isProtected ? 'Admin account protected' : u.blocked ? 'Unblock user' : 'Block user'}
                                  aria-label={u.blocked ? `Unblock ${u.name}` : `Block ${u.name}`}
                                  onClick={() => handleToggleBlock(u.id)}
                                >
                                  <Icon name={u.blocked ? 'CheckCircle2' : 'Ban'} size={14} tone="inherit" />
                                  {u.blocked ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  type="button"
                                  className="chip admin-chip-danger"
                                  disabled={isProtected}
                                  title={isProtected ? 'Admin account protected' : 'Delete user'}
                                  aria-label={`Delete user ${u.name}`}
                                  onClick={() => {
                                    setDeleteUserOrdersToo(false);
                                    setDeleteUserTarget(u);
                                  }}
                                >
                                  <Icon name="Trash2" size={14} tone="inherit" /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 5. REVENUE & ANALYTICS */}
            {activeView === 'revenue' && (
              <>
                <div className="admin-rev-grid">
                  <div className="card-light admin-chart-card">
                    <h3>Revenue by Category</h3>
                    <div className="css-bar-chart">
                      {revenueAnalytics.categoryRows.map((row) => (
                        <div key={row.name} className="css-bar-row" style={{ gridTemplateColumns: '100px 1fr 80px' }}>
                          <span>{row.name}</span>
                          <div className="css-bar-track">
                            <div className="css-bar-fill" style={{ width: `${row.pct}%` }} />
                          </div>
                          <strong>₹{row.revenue.toLocaleString('en-IN')}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card-light admin-chart-card">
                    <h3>Orders Over Time (Revenue Trend)</h3>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: '14px',
                        minHeight: '150px',
                        paddingTop: '14px',
                      }}
                    >
                      {revenueAnalytics.timeSeries.map((pt) => (
                        <div
                          key={pt.label}
                          style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--color-purple)' }}>
                            ₹{pt.amount.toLocaleString('en-IN')}
                          </span>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: '48px',
                              height: `${Math.max(16, Math.round(pt.pct * 0.9))}px`,
                              borderRadius: '8px 8px 4px 4px',
                              background: 'var(--grad-tech)',
                            }}
                          />
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted-light)' }}>{pt.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Amount</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenueAnalytics.paidOrders.map((o) => (
                        <tr key={o.id}>
                          <td><strong>{o.id}</strong></td>
                          <td>{o.customerName || 'Deleted user'}</td>
                          <td>{formatPaymentMethodName(o.paymentMethod)}</td>
                          <td><span className="badge badge-success">{getPaymentStatusLabel(o)}</span></td>
                          <td><b>₹{(o.finalAmount ?? o.total ?? 0).toLocaleString('en-IN')}</b></td>
                          <td>
                            <button type="button" className="chip" onClick={() => setViewOrderId(o.id)}>
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* 6. COUPONS MANAGER */}
            {activeView === 'coupons' && (
              <div className="admin-two-col">
                <form onSubmit={handleCouponSubmit} className="card-light admin-form">
                  <h3>{editingCouponId ? 'Edit Coupon' : 'Create Coupon'}</h3>
                  <div className="form-field">
                    <label className="form-label">Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={cpnForm.code}
                      onChange={(e) => setCpnForm((c) => ({ ...c, code: e.target.value.toUpperCase() }))}
                      required
                    />
                  </div>
                  <div className="admin-2up">
                    <div className="form-field">
                      <label className="form-label">Type</label>
                      <select className="form-select" value={cpnForm.type} onChange={(e) => setCpnForm((c) => ({ ...c, type: e.target.value }))}>
                        <option value="flat">Flat (₹)</option>
                        <option value="percent">Percent (%)</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Value</label>
                      <input type="number" min="1" className="form-input" value={cpnForm.value} onChange={(e) => setCpnForm((c) => ({ ...c, value: e.target.value }))} required />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Min Purchase (₹)</label>
                      <input type="number" min="0" className="form-input" value={cpnForm.minPurchase} onChange={(e) => setCpnForm((c) => ({ ...c, minPurchase: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Description</label>
                    <input type="text" className="form-input" value={cpnForm.description} onChange={(e) => setCpnForm((c) => ({ ...c, description: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn-neon">
                    <Icon name="Plus" size={16} tone="dark" /> {editingCouponId ? 'Update Coupon' : 'Create Coupon'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {coupons.map((c) => (
                    <div key={c.id} className="admin-item-row">
                      <div style={{ flex: 1 }}>
                        <strong>{c.code}</strong>{' '}
                        <span className={`badge ${c.enabled ? 'badge-success' : 'badge-sale'}`}>
                          {c.enabled ? 'ENABLED' : 'DISABLED'}
                        </span>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)', marginTop: '4px' }}>
                          {c.type === 'percent' ? `${c.value}%` : `₹${c.value}`} OFF • Min ₹{c.minPurchase}
                        </div>
                      </div>
                      <div className="admin-row-btns">
                        <button
                          type="button"
                          className="chip"
                          title={c.enabled ? 'Disable coupon' : 'Enable coupon'}
                          aria-label={c.enabled ? `Disable ${c.code}` : `Enable ${c.code}`}
                          onClick={() => updateCoupon(c.id, { enabled: !c.enabled })}
                        >
                          <Icon name="ToggleLeft" size={16} tone="inherit" /> {c.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="chip admin-chip-edit"
                          title="Edit coupon"
                          aria-label={`Edit ${c.code}`}
                          onClick={() => {
                            setEditingCouponId(c.id);
                            setCpnForm(c);
                          }}
                        >
                          <Icon name="Pencil" size={16} tone="inherit" />
                        </button>
                        <button
                          type="button"
                          className="chip admin-chip-danger"
                          title="Delete coupon"
                          aria-label={`Delete ${c.code}`}
                          onClick={() => deleteCoupon(c.id)}
                        >
                          <Icon name="Trash2" size={16} tone="inherit" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. LOW-STOCK PRODUCTS */}
            {activeView === 'low-stock' && (
              <>
                {lowStockProducts.length === 0 ? (
                  <p style={{ color: 'var(--text-muted-light)' }}>All products have healthy stock above 10 units.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Current Stock</th>
                          <th>Set Stock</th>
                          <th>Quick Replenish</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lowStockProducts.map((p) => {
                          const draftVal = stockDrafts[p.id] ?? String(p.stock);
                          return (
                            <tr key={p.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <ProductImage
                                    product={p}
                                    src={p.image}
                                    alt={p.name}
                                    width={40}
                                    height={40}
                                    hideBadge
                                    style={{ width: '40px', height: '40px', borderRadius: '6px' }}
                                  />
                                  <div>
                                    <b>{p.name}</b>
                                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>{p.brand}</div>
                                  </div>
                                </div>
                              </td>
                              <td>{p.category}</td>
                              <td>
                                <span className={`badge ${p.stock === 0 ? 'badge-sale' : 'badge-gold'}`}>
                                  {p.stock === 0 ? 'OUT OF STOCK' : `${p.stock} left`}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <input
                                    type="number"
                                    min="0"
                                    className="form-input"
                                    style={{ width: '84px' }}
                                    value={draftVal}
                                    onChange={(e) =>
                                      setStockDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="chip"
                                    onClick={() => updateProduct(p.id, { stock: Math.max(0, Number(draftVal) || 0) })}
                                  >
                                    Save
                                  </button>
                                </div>
                              </td>
                              <td>
                                <div className="admin-row-btns">
                                  <button type="button" className="chip" onClick={() => adjustProductStock(p.id, 5)}>
                                    +5 Stock
                                  </button>
                                  <button type="button" className="chip" onClick={() => adjustProductStock(p.id, 10)}>
                                    +10 Stock
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Edit Product Modal */}
      <AdminProductEditModal
        product={editModalProduct}
        onClose={() => setEditModalProduct(null)}
        onSave={updateProduct}
        notify={notify}
      />

      {/* View Order Modal */}
      <AdminViewOrderModal
        order={viewOrder}
        onClose={() => setViewOrderId(null)}
        onUpdateStatus={updateOrderStatus}
        onCancelOrder={cancelOrder}
      />

      {/* View User Drawer */}
      <AdminUserDrawer
        user={selectedUser}
        userOrders={selectedUser ? userOrderStatsMap[selectedUser.id]?.orders || [] : []}
        wishlistCount={selectedUser && currentUser?.id === selectedUser.id ? wishlist.length : 0}
        cartItems={selectedUser && currentUser?.id === selectedUser.id ? cart : []}
        currentAdminId={currentUser?.id}
        onClose={() => setSelectedUserId(null)}
        onToggleBlock={handleToggleBlock}
        onAskDelete={(u) => {
          setDeleteUserOrdersToo(false);
          setDeleteUserTarget(u);
        }}
        onViewOrder={(o) => setViewOrderId(o.id)}
      />

      {/* Delete Product Confirmation Modal */}
      {deleteProdTarget && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteProdTarget(null);
          }}
        >
          <div
            className="admin-modal-box admin-confirm-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="del-prod-title"
          >
            <div className="admin-modal-head">
              <h2 id="del-prod-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                Confirm Product Deletion
              </h2>
              <button
                type="button"
                className="shop-drawer-close"
                aria-label="Cancel product deletion"
                onClick={() => setDeleteProdTarget(null)}
              >
                <Icon name="X" size={18} tone="dark" />
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, lineHeight: 1.5 }}>
                Delete <b>{deleteProdTarget.name}</b>? This cannot be undone.
              </p>
              <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted-light)' }}>
                Removing this product also clears it from carts and wishlists while keeping past orders and invoices intact. You will have 6 seconds to Undo.
              </p>
            </div>
            <div className="admin-modal-foot">
              <button type="button" className="btn-ghost" onClick={() => setDeleteProdTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-neon"
                style={{ background: 'linear-gradient(135deg, #ff3b4e, #ff7a1a)', color: '#fff' }}
                onClick={handleConfirmDeleteProduct}
              >
                <Icon name="Trash2" size={16} tone="white" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteUserTarget && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteUserTarget(null);
          }}
        >
          <div
            className="admin-modal-box admin-confirm-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="del-user-title"
          >
            <div className="admin-modal-head">
              <h2 id="del-user-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                Confirm User Deletion
              </h2>
              <button
                type="button"
                className="shop-drawer-close"
                aria-label="Cancel user deletion"
                onClick={() => setDeleteUserTarget(null)}
              >
                <Icon name="X" size={18} tone="dark" />
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, lineHeight: 1.5 }}>
                Delete <b>{deleteUserTarget.name}</b>? Their account will be removed.
              </p>
              <label className="admin-flag-check">
                <input
                  type="checkbox"
                  checked={deleteUserOrdersToo}
                  onChange={(e) => setDeleteUserOrdersToo(e.target.checked)}
                />
                Also delete this user&apos;s order records (otherwise retained as &quot;Deleted user&quot;)
              </label>
            </div>
            <div className="admin-modal-foot">
              <button type="button" className="btn-ghost" onClick={() => setDeleteUserTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-neon"
                style={{ background: 'linear-gradient(135deg, #ff3b4e, #ff7a1a)', color: '#fff' }}
                onClick={handleConfirmDeleteUser}
              >
                <Icon name="Trash2" size={16} tone="white" /> Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
