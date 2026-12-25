const BULK_UNITS = ['kg', 'liter'];
const PACKED_UNITS = ['karung', 'sak', 'dus', 'pack', 'pcs', 'butir'];
const ALL_UNITS = [...BULK_UNITS, ...PACKED_UNITS];
const STOCK_OUT_PURPOSES = ['penjualan', 'pemakaian', 'rusak_kedaluwarsa', 'lainnya'];
const USER_ROLES = ['admin', 'staf'];

/**
 * Mengembalikan tanggal lokal hari ini dalam format YYYY-MM-DD (menghindari selisih zona waktu UTC).
 */
const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Memvalidasi format tanggal YYYY-MM-DD sekaligus keabsahan tanggal pada kalender.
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
 * Memeriksa sintaks dasar alamat email.
 */
const isValidEmail = (email) => {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Memvalidasi aturan kuantitas satuan sesuai kebutuhan stok:
 * - Satuan kemasan wajib bilangan bulat non-negatif.
 * - Satuan curah mendukung hingga 2 angka di belakang koma.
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
 * Membaca dan membatasi parameter pagination agar aman (default 20, maksimum 100).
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
 * Menghitung status stok barang berdasarkan stok saat ini dan stok minimum.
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
