export const ORDER_STATUSES = [
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const ORDER_STATUS_LABELS = {
  confirmed: 'CONFIRMED',
  processing: 'PROCESSING',
  shipped: 'SHIPPED',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
};

export const ORDER_STATUS_ADMIN_LABELS = {
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const CANCEL_REASONS = [
  'Ordered by mistake',
  'Found a better price',
  'Delivery too slow',
  'Want to change items',
  'Other',
];

export const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'];

export const NET_BANKING_BANKS = [
  'State Bank of India (SBI)',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Yes Bank',
];

export function normalizeOrderStatus(raw) {
  if (!raw || typeof raw !== 'string') return 'confirmed';
  const s = raw.trim().toLowerCase();
  if (s.includes('cancel')) return 'cancelled';
  if (s.includes('deliver')) return 'delivered';
  if (s.includes('ship')) return 'shipped';
  if (s.includes('process') || s.includes('pack')) return 'processing';
  if (s.includes('confirm')) return 'confirmed';
  return 'confirmed';
}

export function formatOrderStatusLabel(raw) {
  const norm = normalizeOrderStatus(raw);
  return ORDER_STATUS_LABELS[norm] || 'CONFIRMED';
}

export function formatPaymentMethodName(raw) {
  if (!raw || typeof raw !== 'string') return 'UPI';
  return raw
    .replace(/\s*\(demo\)/gi, '')
    .replace(/\s*\(simulated\)/gi, '')
    .trim() || 'UPI';
}

export function isCodMethod(paymentMethod, paymentStatus) {
  if (paymentStatus === 'pending_cod') return true;
  const m = String(paymentMethod || '').toLowerCase();
  return m.includes('cash on delivery') || m === 'cod';
}

export function getPaymentStatusLabel(order) {
  if (!order) return 'Paid';
  if (normalizeOrderStatus(order.status) === 'cancelled') return 'Cancelled';
  if (isCodMethod(order.paymentMethod, order.paymentStatus)) return 'Pay on Delivery';
  return 'Paid';
}

export function getRefundNoteForOrder(order) {
  if (!order) return 'No payment was taken.';
  if (isCodMethod(order.paymentMethod, order.paymentStatus)) {
    return 'No payment was taken.';
  }
  const amt = Math.round(Number(order.finalAmount ?? order.total ?? 0));
  return `Refund of ₹${amt.toLocaleString('en-IN')} will be credited to your original payment method in 5-7 working days.`;
}

export function canCancelOrder(order) {
  if (!order) return false;
  const s = normalizeOrderStatus(order.status);
  return s === 'confirmed' || s === 'processing';
}

export function buildDefaultStatusHistory(status, createdAt, cancelledAt) {
  const baseTs = createdAt || new Date().toISOString();
  const norm = normalizeOrderStatus(status);
  const history = [{ status: 'confirmed', timestamp: baseTs }];
  if (norm === 'processing') {
    history.push({ status: 'processing', timestamp: baseTs });
  } else if (norm === 'shipped') {
    history.push({ status: 'processing', timestamp: baseTs });
    history.push({ status: 'shipped', timestamp: baseTs });
  } else if (norm === 'delivered') {
    history.push({ status: 'processing', timestamp: baseTs });
    history.push({ status: 'shipped', timestamp: baseTs });
    history.push({ status: 'delivered', timestamp: baseTs });
  } else if (norm === 'cancelled') {
    history.push({ status: 'cancelled', timestamp: cancelledAt || baseTs });
  }
  return history;
}

export function generateTransactionId() {
  let digits = '';
  for (let i = 0; i < 12; i += 1) {
    digits += Math.floor(Math.random() * 10);
  }
  return `TXN${digits}`;
}

export function generateInvoiceNumber(existingOrders = [], now = new Date()) {
  const year = now.getFullYear();
  let maxSeq = 122;
  for (const o of existingOrders || []) {
    const match = String(o?.invoiceNumber || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  const nextSeq = maxSeq + 1 + (existingOrders?.length ? 0 : 0);
  return `INV-${year}-${String(nextSeq).padStart(6, '0')}`;
}

export function computeGstIncluded(grandTotal) {
  const amt = Number(grandTotal || 0);
  if (amt <= 0) return 0;
  return Math.round((amt * 18) / 118);
}

const ONES = [
  '',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]}-${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n) {
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (hundred) parts.push(`${ONES[hundred]} hundred`);
  if (rem) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

export function amountToIndianWords(amount) {
  const num = Math.round(Math.max(0, Number(amount) || 0));
  if (num === 0) return 'Zero rupees only';

  const parts = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crore) parts.push(`${amountToIndianWordsRaw(crore)} crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} thousand`);
  if (rest) parts.push(threeDigitsToWords(rest));

  const phrase = parts.join(' ').trim();
  const formatted = phrase.charAt(0).toUpperCase() + phrase.slice(1);
  return `${formatted} ${num === 1 ? 'rupee' : 'rupees'} only`;
}

function amountToIndianWordsRaw(n) {
  if (n < 100) return twoDigitsToWords(n);
  return threeDigitsToWords(n);
}

export function detectCardBrand(cardNumber) {
  const digits = String(cardNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(60|6521|6522|508|81|82)/.test(digits)) return 'RuPay';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'Mastercard';
  }
  return digits.length >= 4 ? 'Card' : '';
}

export function formatCardNumberDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatExpiryDisplay(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function isValidLuhn(cardNumber) {
  const digits = String(cardNumber || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidFutureExpiry(expiry, now = new Date()) {
  const match = String(expiry || '').trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function isValidUpiId(upiId) {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(String(upiId || '').trim());
}

function buildItemSnapshot(it) {
  const unitPrice = Number(it?.unitPrice ?? it?.price ?? it?.discountedPrice ?? 0);
  const originalPrice = Number(it?.originalPrice ?? unitPrice);
  const quantity = Math.max(1, Number(it?.quantity ?? 1));
  const discountPerUnit = Math.max(0, originalPrice - unitPrice);
  const lineTotal = Number(it?.lineTotal ?? unitPrice * quantity);
  return {
    id: it.id,
    name: it.name,
    brand: it.brand || '',
    category: it.category || '',
    variant: it.variant || 'Standard',
    quantity,
    originalPrice,
    unitPrice,
    price: unitPrice,
    discountPerUnit,
    lineTotal,
    image: it.image,
  };
}

export function migrateOrderRecord(order, index = 0) {
  if (!order || typeof order !== 'object') return order;
  const status = normalizeOrderStatus(order.status);
  const createdAt = order.createdAt || order.date || new Date().toISOString();
  const paymentMethod = formatPaymentMethodName(order.paymentMethod);
  const cod = isCodMethod(paymentMethod, order.paymentStatus);
  const paymentStatus = order.paymentStatus || (cod ? 'pending_cod' : 'paid');
  const items = Array.isArray(order.items) ? order.items.map(buildItemSnapshot) : [];
  const mrpSubtotal =
    order.mrpSubtotal ??
    items.reduce((s, it) => s + it.originalPrice * it.quantity, 0);
  const subtotal =
    order.subtotal ??
    items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  const productDiscount =
    order.productDiscount ?? Math.max(0, mrpSubtotal - subtotal);
  const total = order.total ?? order.finalAmount ?? subtotal;
  const cancelledAt =
    status === 'cancelled' ? order.cancelledAt || createdAt : order.cancelledAt ?? null;
  const statusHistory =
    Array.isArray(order.statusHistory) && order.statusHistory.length > 0
      ? order.statusHistory.map((entry) => ({
          status: normalizeOrderStatus(entry?.status),
          timestamp: entry?.timestamp || createdAt,
        }))
      : buildDefaultStatusHistory(status, createdAt, cancelledAt);

  const fallbackTxnNum = String(order.id || index)
    .replace(/\D/g, '')
    .padStart(6, '4')
    .slice(0, 6);
  const transactionId =
    paymentStatus === 'paid'
      ? order.transactionId || `TXN2026${fallbackTxnNum}91`
      : null;

  const year = new Date(createdAt).getFullYear() || 2026;
  const invoiceSeq = String(index + 123).padStart(6, '0');
  const invoiceNumber = order.invoiceNumber || `INV-${year}-${invoiceSeq}`;
  const gstIncluded = order.gstIncluded ?? computeGstIncluded(total);

  const normalizedOrder = {
    ...order,
    status,
    paymentMethod,
    paymentStatus,
    transactionId,
    invoiceNumber,
    maskedCard: order.maskedCard || null,
    items,
    mrpSubtotal,
    productDiscount,
    subtotal,
    gstIncluded,
    date: order.date || createdAt,
    createdAt,
    total,
    finalAmount: order.finalAmount ?? total,
    statusHistory,
    cancelledAt,
    cancelReason: order.cancelReason ?? null,
  };

  normalizedOrder.refundNote =
    order.refundNote && !/demo refund|demo order/i.test(order.refundNote)
      ? order.refundNote
      : getRefundNoteForOrder(normalizedOrder);

  return normalizedOrder;
}

export function migrateOrders(list, seedOrders = []) {
  if (!Array.isArray(list)) {
    return seedOrders.map((o, idx) => migrateOrderRecord(o, idx));
  }
  return list.map((o, idx) => migrateOrderRecord(o, idx));
}

export function applyOrderCancellation(
  orders,
  products,
  orderId,
  reason = 'Ordered by mistake',
  now = new Date().toISOString()
) {
  const target = orders.find((o) => o.id === orderId);
  if (!target || !canCancelOrder(target)) {
    return { cancelled: false, orders, products, order: null };
  }

  const cleanReason = String(reason || '').trim() || 'Ordered by mistake';
  const prevHistory = Array.isArray(target.statusHistory)
    ? target.statusHistory
    : buildDefaultStatusHistory(target.status, target.createdAt || target.date, null);

  const updatedOrder = {
    ...target,
    status: 'cancelled',
    cancelledAt: now,
    cancelReason: cleanReason,
    refundNote: getRefundNoteForOrder(target),
    statusHistory: [...prevHistory, { status: 'cancelled', timestamp: now }],
  };

  const nextOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
  const qtyById = new Map();
  for (const item of target.items || []) {
    if (!item?.id) continue;
    qtyById.set(item.id, (qtyById.get(item.id) || 0) + (Number(item.quantity) || 0));
  }

  const nextProducts = Array.isArray(products)
    ? products.map((prod) => {
        const restoreQty = qtyById.get(prod.id);
        return restoreQty
          ? { ...prod, stock: (Number(prod.stock) || 0) + restoreQty }
          : prod;
      })
    : products;

  return { cancelled: true, orders: nextOrders, products: nextProducts, order: updatedOrder };
}

export function applyOrderStatusTransition(
  orders,
  orderId,
  nextRawStatus,
  now = new Date().toISOString()
) {
  const nextStatus = normalizeOrderStatus(nextRawStatus);
  return orders.map((o) => {
    if (o.id !== orderId) return o;
    const prevNorm = normalizeOrderStatus(o.status);
    if (prevNorm === nextStatus) return o;
    const prevHistory = Array.isArray(o.statusHistory)
      ? o.statusHistory
      : buildDefaultStatusHistory(o.status, o.createdAt || o.date, o.cancelledAt);
    return {
      ...o,
      status: nextStatus,
      statusHistory: [...prevHistory, { status: nextStatus, timestamp: now }],
    };
  });
}

export function computeOrderStats(orders) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  let activeOrders = 0;
  let cancelledOrders = 0;
  let revenue = 0;

  for (const o of safeOrders) {
    const status = normalizeOrderStatus(o?.status);
    if (status === 'cancelled') {
      cancelledOrders += 1;
    } else {
      activeOrders += 1;
      revenue += Number(o?.finalAmount ?? o?.total ?? 0);
    }
  }

  return {
    activeOrders,
    cancelledOrders,
    demoRevenue: revenue,
  };
}
