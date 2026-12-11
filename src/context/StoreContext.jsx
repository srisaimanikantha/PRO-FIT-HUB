import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_PRODUCTS } from '../data/products';
import { INITIAL_COUPONS } from '../data/coupons';
import { useAuth } from './AuthContext';
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ADMIN_LABELS,
  CANCEL_REASONS,
  UPI_APPS,
  NET_BANKING_BANKS,
  normalizeOrderStatus,
  formatOrderStatusLabel,
  formatPaymentMethodName,
  isCodMethod,
  getPaymentStatusLabel,
  getRefundNoteForOrder,
  canCancelOrder,
  generateTransactionId,
  generateInvoiceNumber,
  computeGstIncluded,
  amountToIndianWords,
  detectCardBrand,
  formatCardNumberDisplay,
  formatExpiryDisplay,
  isValidLuhn,
  isValidFutureExpiry,
  isValidUpiId,
  migrateOrders,
  applyOrderCancellation,
  applyOrderStatusTransition,
} from '../utils/orderUtils';

export {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_ADMIN_LABELS,
  CANCEL_REASONS,
  UPI_APPS,
  NET_BANKING_BANKS,
  normalizeOrderStatus,
  formatOrderStatusLabel,
  formatPaymentMethodName,
  isCodMethod,
  getPaymentStatusLabel,
  getRefundNoteForOrder,
  canCancelOrder,
  computeGstIncluded,
  amountToIndianWords,
  detectCardBrand,
  formatCardNumberDisplay,
  formatExpiryDisplay,
  isValidLuhn,
  isValidFutureExpiry,
  isValidUpiId,
};

const StoreContext = createContext(null);

const KEYS = {
  PRODUCTS: 'pfh_v2_products',
  COUPONS: 'pfh_v2_coupons',
  CART: 'pfh_v2_cart',
  WISHLIST: 'pfh_v2_wishlist',
  ORDERS: 'pfh_v2_orders',
  ORDERS_V3_MIGRATED: 'pfh_v2_orders_v3_migrated',
  ORDERS_V4_MIGRATED: 'pfh_v2_orders_v4_migrated',
  APPLIED_COUPON: 'pfh_v2_applied_coupon',
  THEME_DARK: 'pfh_v2_dark_sections',
  NEWSLETTER: 'pfh_v2_newsletter',
};

const SEED_ORDERS = [
  {
    id: 'PFH-96111',
    userId: 'usr-demo',
    customerName: 'Mani Athlete',
    email: 'Mani@user.com',
    phone: '+91 98765 43210',
    address: '18 Skyline Residency, Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pinCode: '400050',
    paymentMethod: 'UPI',
    paymentStatus: 'paid',
    transactionId: 'TXN202696111042',
    invoiceNumber: 'INV-2026-000124',
    maskedCard: null,
    items: [
      {
        id: 'on-1',
        name: 'Gold Standard 100% Whey',
        brand: 'Optimum Nutrition',
        category: 'Protein',
        variant: 'Double Rich Chocolate • 2 kg',
        originalPrice: 6999,
        unitPrice: 5499,
        price: 5499,
        discountPerUnit: 1500,
        quantity: 1,
        lineTotal: 5499,
        image: '/images/products/optimum-nutrition-gold-standard-100-whey.webp',
      },
      {
        id: 'bf-1',
        name: 'Tactical Leather Gym Gloves',
        brand: 'Boldfit',
        category: 'Accessories',
        variant: 'Standard Pro',
        originalPrice: 999,
        unitPrice: 549,
        price: 549,
        discountPerUnit: 450,
        quantity: 1,
        lineTotal: 549,
        image: '/images/products/boldfit-tactical-leather-gym-gloves.webp',
      },
    ],
    mrpSubtotal: 7998,
    productDiscount: 1950,
    subtotal: 6048,
    couponCode: null,
    discount: 0,
    deliveryCharge: 0,
    finalAmount: 6048,
    total: 6048,
    gstIncluded: 923,
    status: 'confirmed',
    date: '2026-12-08T14:20:00.000Z',
    createdAt: '2026-12-08T14:20:00.000Z',
    statusHistory: [
      { status: 'confirmed', timestamp: '2026-12-08T14:20:00.000Z' },
    ],
    cancelledAt: null,
    cancelReason: null,
    refundNote:
      'Refund of ₹6,048 will be credited to your original payment method in 5-7 working days.',
  },
  {
    id: 'PFH-90412',
    userId: 'usr-demo',
    customerName: 'Mani Athlete',
    email: 'Mani@user.com',
    phone: '+91 98765 43210',
    address: '18 Skyline Residency, Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pinCode: '400050',
    paymentMethod: 'UPI',
    paymentStatus: 'paid',
    transactionId: 'TXN202690412018',
    invoiceNumber: 'INV-2026-000123',
    maskedCard: null,
    items: [
      {
        id: 'mb-1',
        name: 'Biozyme Performance Whey',
        brand: 'MuscleBlaze',
        category: 'Protein',
        variant: 'Rich Chocolate • 1 kg',
        originalPrice: 3499,
        unitPrice: 2599,
        price: 2599,
        discountPerUnit: 900,
        quantity: 1,
        lineTotal: 2599,
        image: '/images/products/muscleblaze-biozyme-performance-whey.webp',
      },
      {
        id: 'mb-4',
        name: 'Creatine Monohydrate CreAMP',
        brand: 'MuscleBlaze',
        category: 'Performance',
        variant: 'Unflavoured • 250 g',
        originalPrice: 1399,
        unitPrice: 949,
        price: 949,
        discountPerUnit: 450,
        quantity: 1,
        lineTotal: 949,
        image: '/images/products/muscleblaze-creatine-monohydrate-creamp.webp',
      },
    ],
    mrpSubtotal: 4898,
    productDiscount: 1350,
    subtotal: 3548,
    couponCode: 'BEAST15',
    discount: 532,
    deliveryCharge: 0,
    finalAmount: 3016,
    total: 3016,
    gstIncluded: 460,
    status: 'delivered',
    date: '2026-11-29T09:15:00.000Z',
    createdAt: '2026-11-29T09:15:00.000Z',
    statusHistory: [
      { status: 'confirmed', timestamp: '2026-11-29T09:15:00.000Z' },
      { status: 'processing', timestamp: '2026-11-29T13:40:00.000Z' },
      { status: 'shipped', timestamp: '2026-11-30T10:15:00.000Z' },
      { status: 'delivered', timestamp: '2026-12-02T16:30:00.000Z' },
    ],
    cancelledAt: null,
    cancelReason: null,
    refundNote:
      'Refund of ₹3,016 will be credited to your original payment method in 5-7 working days.',
  },
];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

function migrateImages(list) {
  if (!Array.isArray(list)) return list;
  return list.map((item) => {
    if (!item || typeof item.image !== 'string') return item;
    if (item.image.startsWith('data:image/')) return item;
    if (item.image.endsWith('.svg')) {
      return {
        ...item,
        fallbackImage: item.fallbackImage || item.image,
        image: item.image.replace(/\.svg$/, '.webp'),
      };
    }
    return item;
  });
}

export function StoreProvider({ children }) {
  const { currentUser } = useAuth();

  const [products, setProducts] = useState(() =>
    migrateImages(readJSON(KEYS.PRODUCTS, INITIAL_PRODUCTS))
  );
  const [coupons, setCoupons] = useState(() =>
    readJSON(KEYS.COUPONS, INITIAL_COUPONS)
  );
  const [cart, setCart] = useState(() =>
    migrateImages(readJSON(KEYS.CART, []))
  );
  const [wishlist, setWishlist] = useState(() => readJSON(KEYS.WISHLIST, []));
  const [orders, setOrders] = useState(() => {
    const raw = readJSON(KEYS.ORDERS, null);
    const migrated = migrateOrders(raw, SEED_ORDERS);
    if (!raw) {
      writeJSON(KEYS.ORDERS_V3_MIGRATED, true);
      writeJSON(KEYS.ORDERS_V4_MIGRATED, true);
      return migrated;
    }
    const alreadyV3 = readJSON(KEYS.ORDERS_V3_MIGRATED, false);
    const alreadyV4 = readJSON(KEYS.ORDERS_V4_MIGRATED, false);
    if (!alreadyV3 || !alreadyV4) {
      writeJSON(KEYS.ORDERS_V3_MIGRATED, true);
      writeJSON(KEYS.ORDERS_V4_MIGRATED, true);
      if (!migrated.some((o) => o.id === 'PFH-96111')) {
        return [SEED_ORDERS[0], ...migrated];
      }
    }
    return migrated;
  });
  const ordersRef = useRef(orders);
  const productsRef = useRef(products);
  const cartRef = useRef(cart);
  const wishlistRef = useRef(wishlist);
  const toastTimersRef = useRef(new Map());
  ordersRef.current = orders;
  productsRef.current = products;
  cartRef.current = cart;
  wishlistRef.current = wishlist;
  const [appliedCouponCode, setAppliedCouponCode] = useState(() =>
    readJSON(KEYS.APPLIED_COUPON, null)
  );
  const [darkSections, setDarkSections] = useState(() =>
    readJSON(KEYS.THEME_DARK, false)
  );
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => writeJSON(KEYS.PRODUCTS, products), [products]);
  useEffect(() => writeJSON(KEYS.COUPONS, coupons), [coupons]);
  useEffect(() => writeJSON(KEYS.CART, cart), [cart]);
  useEffect(() => writeJSON(KEYS.WISHLIST, wishlist), [wishlist]);
  useEffect(() => writeJSON(KEYS.ORDERS, orders), [orders]);
  useEffect(
    () => writeJSON(KEYS.APPLIED_COUPON, appliedCouponCode),
    [appliedCouponCode]
  );
  useEffect(() => {
    writeJSON(KEYS.THEME_DARK, darkSections);
    document.body.classList.toggle('theme-dark-sections', darkSections);
  }, [darkSections]);

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'success', options = {}) => {
      const { duration = 3200, actionLabel = null, onAction = null } = options || {};
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type, actionLabel, onAction }]);
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      toastTimersRef.current.set(id, timer);
      return id;
    },
    []
  );

  // === CART ===
  const addToCart = useCallback(
    (product, qty = 1, openDrawer = false) => {
      if (!product || product.stock <= 0) {
        notify('This item is currently out of stock.', 'error');
        return;
      }
      setCart((prev) => {
        const chosenVariant =
          product.selectedVariant || product.variants?.[0] || 'Standard';
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          const nextQty = Math.min(existing.quantity + qty, product.stock);
          return prev.map((item) =>
            item.id === product.id
              ? { ...item, quantity: nextQty, variant: chosenVariant }
              : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            brand: product.brand,
            category: product.category,
            variant: chosenVariant,
            image: product.image,
            originalPrice: product.originalPrice,
            discountedPrice: product.discountedPrice,
            quantity: Math.min(qty, product.stock),
          },
        ];
      });
      notify(`${product.name} added to cart`);
      if (openDrawer) setMiniCartOpen(true);
    },
    [notify]
  );

  const removeFromCart = useCallback(
    (productId) => {
      setCart((prev) => prev.filter((i) => i.id !== productId));
      notify('Removed from cart', 'info');
    },
    [notify]
  );

  const updateCartQuantity = useCallback(
    (productId, delta) => {
      const live = products.find((p) => p.id === productId);
      const maxStock = live ? live.stock : 99;
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.id !== productId) return item;
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            if (nextQty > maxStock) {
              notify(`Only ${maxStock} left in stock`, 'error');
              return { ...item, quantity: maxStock };
            }
            return { ...item, quantity: nextQty };
          })
          .filter(Boolean)
      );
    },
    [products, notify]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode(null);
  }, []);

  // === WISHLIST ===
  const toggleWishlist = useCallback(
    (product) => {
      setWishlist((prev) => {
        const exists = prev.includes(product.id);
        notify(
          exists
            ? `Removed ${product.name} from wishlist`
            : `Saved ${product.name} to wishlist`
        );
        return exists
          ? prev.filter((id) => id !== product.id)
          : [...prev, product.id];
      });
    },
    [notify]
  );

  // === TOTALS & COUPONS ===
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.discountedPrice * item.quantity,
    0
  );
  const cartOriginalTotal = cart.reduce(
    (sum, item) => sum + item.originalPrice * item.quantity,
    0
  );
  const cartProductSavings = Math.max(0, cartOriginalTotal - cartSubtotal);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const appliedCoupon = appliedCouponCode
    ? coupons.find(
        (c) =>
          c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.enabled
      ) || null
    : null;

  let couponDiscount = 0;
  if (appliedCoupon && cartSubtotal >= appliedCoupon.minPurchase) {
    couponDiscount =
      appliedCoupon.type === 'percent'
        ? Math.round((cartSubtotal * appliedCoupon.value) / 100)
        : Math.min(appliedCoupon.value, cartSubtotal);
  }

  const deliveryCharge = cartSubtotal === 0 || cartSubtotal >= 999 ? 0 : 99;
  const finalAmount = Math.max(0, cartSubtotal - couponDiscount + deliveryCharge);

  const applyCoupon = useCallback(
    (rawCode) => {
      const code = (rawCode || '').trim().toUpperCase();
      if (!code) return { ok: false, error: 'Please enter a coupon code.' };
      if (appliedCouponCode && appliedCouponCode.toUpperCase() !== code) {
        return {
          ok: false,
          error: `Coupon ${appliedCouponCode} is already active. Remove it before applying another.`,
        };
      }
      const match = coupons.find((c) => c.code.toUpperCase() === code);
      if (!match) {
        return { ok: false, error: `Coupon "${code}" is invalid.` };
      }
      if (!match.enabled) {
        return { ok: false, error: `Coupon "${code}" is currently disabled.` };
      }
      if (cartSubtotal < match.minPurchase) {
        return {
          ok: false,
          error: `Add ₹${(match.minPurchase - cartSubtotal).toLocaleString('en-IN')} more (min ₹${match.minPurchase.toLocaleString('en-IN')}) to unlock ${code}.`,
        };
      }
      setAppliedCouponCode(match.code);
      notify(`Coupon ${match.code} applied!`);
      return { ok: true, coupon: match };
    },
    [appliedCouponCode, coupons, cartSubtotal, notify]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
    notify('Coupon removed', 'info');
  }, [notify]);

  // === CHECKOUT ===
  const placeOrder = useCallback(
    (details) => {
      if (!cart || cart.length === 0) return null;
      const orderId = `PFH-${Math.floor(10000 + Math.random() * 89999)}`;
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const paymentMethod = formatPaymentMethodName(details.paymentMethod);
      const isCod = isCodMethod(paymentMethod);
      const paymentStatus = isCod ? 'pending_cod' : 'paid';
      const transactionId = isCod ? null : generateTransactionId();
      const invoiceNumber = generateInvoiceNumber(ordersRef.current, nowDate);

      const snapshotItems = cart.map((i) => {
        const unitPrice = Number(i.discountedPrice ?? 0);
        const originalPrice = Number(i.originalPrice ?? unitPrice);
        const quantity = Number(i.quantity ?? 1);
        return {
          id: i.id,
          name: i.name,
          brand: i.brand,
          category: i.category || '',
          variant: i.variant || 'Standard',
          originalPrice,
          unitPrice,
          price: unitPrice,
          discountPerUnit: Math.max(0, originalPrice - unitPrice),
          quantity,
          lineTotal: unitPrice * quantity,
          image: i.image,
        };
      });

      const mrpSubtotal = snapshotItems.reduce(
        (s, it) => s + it.originalPrice * it.quantity,
        0
      );
      const productDiscount = Math.max(0, mrpSubtotal - cartSubtotal);

      const newOrder = {
        id: orderId,
        userId: currentUser?.id || 'guest',
        customerName: details.fullName,
        email: details.email,
        phone: details.phone,
        address: details.address,
        city: details.city,
        state: details.state,
        pinCode: details.pinCode,
        paymentMethod,
        paymentStatus,
        transactionId,
        invoiceNumber,
        maskedCard: details.maskedCard || null,
        upiApp: details.upiApp || null,
        netBankingBank: details.netBankingBank || null,
        items: snapshotItems,
        mrpSubtotal,
        productDiscount,
        subtotal: cartSubtotal,
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        discount: couponDiscount,
        deliveryCharge,
        finalAmount,
        total: finalAmount,
        gstIncluded: computeGstIncluded(finalAmount),
        status: 'confirmed',
        date: now,
        createdAt: now,
        statusHistory: [{ status: 'confirmed', timestamp: now }],
        cancelledAt: null,
        cancelReason: null,
        refundNote: getRefundNoteForOrder({
          paymentMethod,
          paymentStatus,
          finalAmount,
        }),
      };

      ordersRef.current = [newOrder, ...ordersRef.current];
      setOrders((prev) => [newOrder, ...prev]);
      setProducts((prev) =>
        prev.map((prod) => {
          const ordered = cart.find((c) => c.id === prod.id);
          return ordered
            ? { ...prod, stock: Math.max(0, prod.stock - ordered.quantity) }
            : prod;
        })
      );
      clearCart();
      notify(`Order ${orderId} confirmed!`);
      return newOrder;
    },
    [
      currentUser,
      cart,
      cartSubtotal,
      appliedCoupon,
      couponDiscount,
      deliveryCharge,
      finalAmount,
      clearCart,
      notify,
    ]
  );

  // === ADMIN OPERATIONS ===
  const addProduct = useCallback(
    (data) => {
      const slug = `${data.brand}-${data.name}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const created = {
        ...data,
        id: `pf-${Date.now()}`,
        slug,
        originalPrice: Number(data.originalPrice),
        discountedPrice: Number(data.discountedPrice),
        stock: Number(data.stock),
        rating: Number(data.rating) || 4.8,
        reviewsCount: Number(data.reviewsCount) || 1,
        tags: data.tags?.length ? data.tags : ['new'],
      };
      setProducts((prev) => [created, ...prev]);
      notify(`Product "${created.name}" added`);
      return created;
    },
    [notify]
  );

  const updateProduct = useCallback(
    (id, updates) => {
      let mergedProd = null;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const nextGallery =
            updates.image !== undefined && updates.image !== p.image
              ? [updates.image, ...(p.gallery || []).slice(1)].filter(Boolean)
              : p.gallery;
          const nextStock =
            updates.stock !== undefined ? Math.max(0, Number(updates.stock) || 0) : p.stock;
          const nextDisc =
            updates.discountedPrice !== undefined
              ? Math.max(1, Number(updates.discountedPrice) || 1)
              : p.discountedPrice;
          const nextOrig =
            updates.originalPrice !== undefined
              ? Math.max(nextDisc, Number(updates.originalPrice) || nextDisc)
              : Math.max(nextDisc, p.originalPrice);
          mergedProd = {
            ...p,
            ...updates,
            stock: nextStock,
            discountedPrice: nextDisc,
            originalPrice: nextOrig,
            gallery: nextGallery,
          };
          return mergedProd;
        })
      );
      setCart((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            ...(updates.name !== undefined ? { name: updates.name } : {}),
            ...(updates.brand !== undefined ? { brand: updates.brand } : {}),
            ...(updates.category !== undefined ? { category: updates.category } : {}),
            ...(updates.image !== undefined ? { image: updates.image } : {}),
            ...(updates.discountedPrice !== undefined
              ? { discountedPrice: Math.max(1, Number(updates.discountedPrice) || 1) }
              : {}),
            ...(updates.originalPrice !== undefined
              ? { originalPrice: Math.max(1, Number(updates.originalPrice) || 1) }
              : {}),
          };
        })
      );
      notify('Product updated (live in Shop, Cart & AI)');
    },
    [notify]
  );

  const duplicateProduct = useCallback(
    (id) => {
      const source = productsRef.current.find((p) => p.id === id);
      if (!source) return null;
      const copyName = `${source.name} (Copy)`;
      const slug = `${source.brand}-${copyName}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const copy = {
        ...source,
        id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: copyName,
        slug,
        tags: Array.from(new Set([...(source.tags || []).filter((t) => t !== 'new'), 'new'])),
      };
      setProducts((prev) => [copy, ...prev]);
      notify(`Duplicated "${source.name}"`);
      return copy;
    },
    [notify]
  );

  const deleteProduct = useCallback(
    (id) => {
      const targetIndex = productsRef.current.findIndex((p) => p.id === id);
      if (targetIndex === -1) return;
      const deletedProd = productsRef.current[targetIndex];
      const removedCartItem = cartRef.current.find((c) => c.id === id) || null;
      const wasWishlisted = wishlistRef.current.includes(id);

      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((c) => c.id !== id));
      setWishlist((prev) => prev.filter((wid) => wid !== id));

      notify(`Deleted "${deletedProd.name}"`, 'info', {
        duration: 6000,
        actionLabel: 'Undo',
        onAction: () => {
          setProducts((prev) => {
            if (prev.some((p) => p.id === deletedProd.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIndex, copy.length), 0, deletedProd);
            return copy;
          });
          if (removedCartItem) {
            setCart((prev) =>
              prev.some((c) => c.id === removedCartItem.id)
                ? prev
                : [...prev, removedCartItem]
            );
          }
          if (wasWishlisted) {
            setWishlist((prev) =>
              prev.includes(deletedProd.id) ? prev : [...prev, deletedProd.id]
            );
          }
          notify(`Restored "${deletedProd.name}"`, 'success');
        },
      });
    },
    [notify]
  );

  const adjustProductPrice = useCallback(
    (id, deltaAmount) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const nextDisc = Math.max(1, p.discountedPrice + deltaAmount);
          const nextOrig = Math.max(nextDisc, p.originalPrice + deltaAmount);
          return { ...p, discountedPrice: nextDisc, originalPrice: nextOrig };
        })
      );
      setCart((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const nextDisc = Math.max(1, c.discountedPrice + deltaAmount);
          const nextOrig = Math.max(nextDisc, c.originalPrice + deltaAmount);
          return { ...c, discountedPrice: nextDisc, originalPrice: nextOrig };
        })
      );
      notify(
        `Price ${deltaAmount >= 0 ? 'increased' : 'decreased'} by ₹${Math.abs(deltaAmount)}`
      );
    },
    [notify]
  );

  const adjustProductStock = useCallback(
    (id, deltaStock) => {
      let updatedStock = 0;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          updatedStock = Math.max(0, (Number(p.stock) || 0) + deltaStock);
          return { ...p, stock: updatedStock };
        })
      );
      notify(`Stock updated to ${updatedStock}`);
    },
    [notify]
  );

  const handleUserOrdersCleanup = useCallback(
    (userId, email, deleteOrders = false) => {
      const normEmail = (email || '').trim().toLowerCase();
      const matchesUser = (o) =>
        (userId && o.userId === userId) ||
        (normEmail && (o.email || '').trim().toLowerCase() === normEmail);
      setOrders((prev) => {
        if (deleteOrders) {
          return prev.filter((o) => !matchesUser(o));
        }
        return prev.map((o) =>
          matchesUser(o)
            ? {
                ...o,
                userId: null,
                customerName: 'Deleted user',
                email: '',
                phone: '',
              }
            : o
        );
      });
    },
    []
  );

  const addCoupon = useCallback(
    (data) => {
      const code = data.code.trim().toUpperCase();
      if (coupons.some((c) => c.code.toUpperCase() === code)) {
        return { ok: false, error: 'Coupon code already exists.' };
      }
      const next = {
        ...data,
        id: `cpn-${Date.now()}`,
        code,
        value: Number(data.value),
        minPurchase: Number(data.minPurchase),
      };
      setCoupons((prev) => [next, ...prev]);
      notify(`Coupon ${code} created`);
      return { ok: true };
    },
    [coupons, notify]
  );

  const updateCoupon = useCallback(
    (id, updates) => {
      setCoupons((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
      );
      notify('Coupon updated');
    },
    [notify]
  );

  const deleteCoupon = useCallback(
    (id) => {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      notify('Coupon deleted', 'info');
    },
    [notify]
  );

  const cancelOrder = useCallback(
    (orderId, reason = 'Ordered by mistake') => {
      const result = applyOrderCancellation(
        ordersRef.current,
        productsRef.current,
        orderId,
        reason
      );
      if (!result.cancelled) {
        notify('This order cannot be cancelled.', 'error');
        return false;
      }
      ordersRef.current = result.orders;
      productsRef.current = result.products;
      setOrders(result.orders);
      setProducts(result.products);
      notify('Order cancelled', 'info');
      return true;
    },
    [notify]
  );

  const updateOrderStatus = useCallback(
    (orderId, status) => {
      const norm = normalizeOrderStatus(status);
      if (norm === 'cancelled') {
        cancelOrder(orderId, 'Cancelled by admin');
        return;
      }
      const next = applyOrderStatusTransition(ordersRef.current, orderId, norm);
      ordersRef.current = next;
      setOrders(next);
      notify(`Order ${orderId} updated to ${formatOrderStatusLabel(norm)}`);
    },
    [cancelOrder, notify]
  );

  const subscribeNewsletter = useCallback(
    (email) => {
      const list = readJSON(KEYS.NEWSLETTER, []);
      if (!list.includes(email)) writeJSON(KEYS.NEWSLETTER, [...list, email]);
      notify('Subscribed to PRO-FIT HUB alerts!');
    },
    [notify]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        coupons,
        cart,
        wishlist,
        orders,
        toasts,
        dismissToast,
        darkSections,
        setDarkSections,
        miniCartOpen,
        setMiniCartOpen,
        cartSubtotal,
        cartOriginalTotal,
        cartProductSavings,
        cartCount,
        appliedCoupon,
        couponDiscount,
        deliveryCharge,
        finalAmount,
        notify,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        placeOrder,
        cancelOrder,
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
        subscribeNewsletter,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

