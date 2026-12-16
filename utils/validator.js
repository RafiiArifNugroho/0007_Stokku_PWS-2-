const BULK_UNITS = ['kg', 'liter'];
const PACKED_UNITS = ['karung', 'sak', 'dus', 'pack', 'pcs', 'butir'];
const ALL_UNITS = [...BULK_UNITS, ...PACKED_UNITS];
const STOCK_OUT_PURPOSES = ['penjualan', 'pemakaian', 'rusak_kedaluwarsa', 'lainnya'];
const USER_ROLES = ['admin', 'staf'];

/**
 * Get current local date in YYYY-MM-DD format (avoiding UTC offset bugs).
 */
const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Validate YYYY-MM-DD date string format and calendar validity.
 */
const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
};

/**
 * Basic email syntax check.
 */
const isValidEmail = (email) => {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Validate unit quantity rules per SRS v1.1:
 * - Packed units must be non-negative integers.
 * - Bulk units allow up to 2 decimal places.
 */
const validateUnitQuantity = (unit, quantity) => {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty < 0) return false;
  if (PACKED_UNITS.includes(unit)) {
    return Number.isInteger(qty);
  }
  if (BULK_UNITS.includes(unit)) {
    return Math.abs(Math.round(qty * 100) / 100 - qty) < 1e-9;
  }
  return false;
};

/**
 * Parse and bound pagination parameters safely.
 */
const parsePagination = (query) => {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

/**
 * Compute stock status from current stock and min_stock.
 */
const computeStockStatus = (stock, minStock) => {
  const s = Number(stock);
  const m = Number(minStock);
  if (s === 0) return 'habis';
  if (s <= m) return 'menipis';
  return 'aman';
};

module.exports = {
  BULK_UNITS,
  PACKED_UNITS,
  ALL_UNITS,
  STOCK_OUT_PURPOSES,
  USER_ROLES,
  getTodayDateString,
  isValidDateString,
  isValidEmail,
  validateUnitQuantity,
  parsePagination,
  computeStockStatus
};
