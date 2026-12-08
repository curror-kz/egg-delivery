/* 鸡蛋送货助手 — 纯函数工具 */
(function (global) {
  'use strict';

  const UNITS = ['件', '盘'];
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function todayLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseLocalDate(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(function (n) { return !Number.isFinite(n); })) {
      return null;
    }
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function dateToLocalString(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(dateStr, delta) {
    const d = parseLocalDate(dateStr);
    if (!d) return dateStr;
    d.setDate(d.getDate() + Number(delta || 0));
    return dateToLocalString(d);
  }

  function isDateString(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    const d = parseLocalDate(value);
    return !!d && dateToLocalString(d) === value;
  }

  function formatDateCN(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return dateStr || '';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEKDAYS[d.getDay()];
  }

  function formatDateFull(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return dateStr || '';
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEKDAYS[d.getDay()];
  }

  function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function daysBetween(fromDateStr, toDateStr) {
    const a = parseLocalDate(fromDateStr);
    const b = parseLocalDate(toDateStr);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  /* 本周一（周一为一周开始） */
  function startOfWeek(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return dateStr;
    const day = d.getDay();
    const offset = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + offset);
    return dateToLocalString(d);
  }

  /* 本月 1 日 */
  function startOfMonth(dateStr) {
    const d = parseLocalDate(dateStr);
    if (!d) return dateStr;
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-01';
  }

  /* 统计日期范围：preset = today | week | month | custom */
  function statsRange(preset, today, from, to) {
    const base = isDateString(today) ? today : todayLocal();
    if (preset === 'week') return { start: startOfWeek(base), end: base };
    if (preset === 'month') return { start: startOfMonth(base), end: base };
    if (preset === 'custom') {
      let start = isDateString(from) ? from : base;
      let end = isDateString(to) ? to : base;
      if (start > end) {
        const temp = start;
        start = end;
        end = temp;
      }
      return { start: start, end: end };
    }
    return { start: base, end: base };
  }

  function round2(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return 0;
    return Math.round((v + Number.EPSILON) * 100) / 100;
  }

  function formatMoney(n, decimals) {
    const v = Number(n);
    const digits = typeof decimals === 'number' ? decimals : 2;
    if (!Number.isFinite(v)) return '¥0.00';
    return '¥' + v.toFixed(digits);
  }

  function formatNumber(n, maxDecimals) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0';
    const digits = typeof maxDecimals === 'number' ? maxDecimals : 2;
    return String(Number(v.toFixed(digits)));
  }

  function formatQty(qty, unit) {
    return formatNumber(qty, 2) + (unit ? unit : '');
  }

  function normalizeUnit(unit) {
    return unit === '盘' ? '盘' : '件';
  }

  function piecesForLine(qty, unit) {
    const q = Number(qty) || 0;
    if (q <= 0) return 0;
    return normalizeUnit(unit) === '盘' ? 1 : q;
  }

  function lineAmount(qty, price) {
    return round2((Number(qty) || 0) * (Number(price) || 0));
  }

  /* 收款：新数据用 cash；旧数据用 payment==='现场收' 兼容 */
  function isCash(record) {
    if (!record) return false;
    if (record.cash === true) return true;
    if (record.cash === false) return false;
    return record.payment === '现场收';
  }

  /* 回收偏好显示：只收蛋盘 = ● 盘；箱盘都收 = ▭ 箱+盘；都不收 = null */
  function recycleDisplay(value) {
    if (value === '只收蛋盘') {
      return { symbol: '●', short: '盘', label: '只收蛋盘', compact: '● 盘', className: 'recycle-circle' };
    }
    if (value === '箱盘都收') {
      return { symbol: '▭', short: '箱+盘', label: '箱盘都收', compact: '▭ 箱+盘', className: 'recycle-rect' };
    }
    return null;
  }

  /* 订单金额只对现金单生效；非现金单一律按 0 */
  function orderAmount(order) {
    return isCash(order) ? (Number(order && order.totalAmount) || 0) : 0;
  }

  function orderHasAmount(order) {
    const total = Number(order && order.totalAmount);
    return isCash(order) && Number.isFinite(total) && total > 0;
  }

  function receivedAmountOf(order) {
    if (!order) return 0;
    const raw = order.receivedAmount;
    if (raw !== null && raw !== undefined && raw !== '') {
      const v = Number(raw);
      if (Number.isFinite(v) && v >= 0) return round2(v);
    }
    const total = Number(order.totalAmount);
    if (order.paymentDone && Number.isFinite(total) && total > 0) return round2(total);
    return 0;
  }

  function orderDue(order) {
    const total = Number(order && order.totalAmount);
    if (!Number.isFinite(total) || total <= 0) return 0;
    return round2(Math.max(0, total - receivedAmountOf(order)));
  }

  /* 明细金额：优先手填 amount；旧明细没有 amount 时回退 qty × price */
  function lineTotalValue(line) {
    if (!line) return 0;
    if (line.amount !== null && line.amount !== undefined && line.amount !== '') {
      const v = Number(line.amount);
      if (Number.isFinite(v)) return round2(Math.max(0, v));
    }
    const qty = Number(line.qty);
    const price = Number(line.price);
    if (Number.isFinite(qty) && Number.isFinite(price)) {
      return round2(Math.max(0, qty) * price);
    }
    return 0;
  }

  function productPrice(product, unit) {
    if (!product) return null;
    const raw = normalizeUnit(unit) === '盘' ? product.priceTray : product.priceBox;
    if (raw === '' || raw === null || raw === undefined) return null;
    const v = Number(raw);
    return Number.isFinite(v) ? v : null;
  }

  function productHasUnit(product, unit) {
    return productPrice(product, unit) !== null;
  }

  function unitPriceLabel(product, unit) {
    const p = productPrice(product, unit);
    return p === null ? '未设价' : formatMoney(p);
  }

  function isNonNegativeNumber(value) {
    if (value === '' || value === null || value === undefined) return false;
    const v = Number(value);
    return Number.isFinite(v) && v >= 0;
  }

  function isPositiveNumber(value) {
    if (value === '' || value === null || value === undefined) return false;
    const v = Number(value);
    return Number.isFinite(v) && v > 0;
  }

  function parseIntSafe(value, fallback) {
    const v = parseInt(value, 10);
    return Number.isFinite(v) ? v : (fallback || 0);
  }

  function sumBy(list, getter) {
    return (list || []).reduce(function (sum, item) {
      return sum + (Number(getter(item)) || 0);
    }, 0);
  }

  function groupBy(list, getter) {
    const map = new Map();
    (list || []).forEach(function (item) {
      const key = getter(item);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return map;
  }

  function sortAreas(areas) {
    return (areas || []).slice().sort(function (a, b) {
      const ao = Number(a.sortOrder);
      const bo = Number(b.sortOrder);
      if (Number.isFinite(ao) && Number.isFinite(bo) && ao !== bo) return ao - bo;
      return String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN');
    });
  }

  /* ---------- 多趟送货 ---------- */

  function tripNoOf(order) {
    const n = Math.floor(Number(order && order.tripNo));
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  /* 一趟内默认按片区顺序；手动调整过的趟按 seq */
  function sortOrdersByArea(orders, areas) {
    const areaOrder = new Map();
    sortAreas(areas).forEach(function (area, index) {
      areaOrder.set(area.id, index);
    });
    return (orders || []).slice().sort(function (a, b) {
      const ao = areaOrder.has(a.areaId) ? areaOrder.get(a.areaId) : 9999;
      const bo = areaOrder.has(b.areaId) ? areaOrder.get(b.areaId) : 9999;
      if (ao !== bo) return ao - bo;
      const as = Number(a.seq) || 0;
      const bs = Number(b.seq) || 0;
      if (as !== bs) return as - bs;
      const ac = String(a.createdAt || '');
      const bc = String(b.createdAt || '');
      if (ac !== bc) return ac.localeCompare(bc);
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
  }

  function tripIsManual(orders) {
    return (orders || []).some(function (order) { return order.manualOrder === true; });
  }

  /* 一趟内的顺序：手动调整过的趟按 seq；否则片区优先 */
  function sortOrdersForTrip(orders, areas) {
    if (tripIsManual(orders)) {
      return (orders || []).slice().sort(function (a, b) {
        const as = Number(a.seq) || 0;
        const bs = Number(b.seq) || 0;
        if (as !== bs) return as - bs;
        const ac = String(a.createdAt || '');
        const bc = String(b.createdAt || '');
        if (ac !== bc) return ac.localeCompare(bc);
        return String(a.id || '').localeCompare(String(b.id || ''));
      });
    }
    return sortOrdersByArea(orders, areas);
  }

  function withTripPositions(orders, areas) {
    const sorted = sortOrdersForTrip(orders, areas);
    const total = sorted.length;
    return sorted.map(function (order, index) {
      return Object.assign({}, order, {
        deliveryPos: index + 1,
        loadingPos: total - index
      });
    });
  }

  function sortOrdersForTripLoading(orders, areas) {
    return withTripPositions(orders, areas).slice().reverse();
  }

  function tripNumbersOf(orders) {
    const seen = {};
    (orders || []).forEach(function (order) {
      seen[tripNoOf(order)] = true;
    });
    return Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
  }

  function maxTripNo(orders) {
    const numbers = tripNumbersOf(orders);
    return numbers.length ? numbers[numbers.length - 1] : 0;
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }

  function csvEscape(value) {
    let s = String(value === null || value === undefined ? '' : value);
    /* 防止表格公式注入 */
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function toCsv(rows) {
    const body = (rows || []).map(function (row) {
      return row.map(csvEscape).join(',');
    }).join('\r\n');
    /* UTF-8 BOM，Excel 打开中文不乱码 */
    return '﻿' + body;
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      const self = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, wait);
    };
  }

  function clone(value) {
    if (value === undefined) return undefined;
    return JSON.parse(JSON.stringify(value));
  }

  function truncate(text, length) {
    const s = String(text || '');
    if (s.length <= length) return s;
    return s.slice(0, Math.max(0, length - 1)) + '…';
  }

  function linesSummary(lines, maxItems) {
    const limit = maxItems || 3;
    const parts = (lines || []).slice(0, limit).map(function (line) {
      return line.productName + ' ' + formatQty(line.qty, line.unit);
    });
    if ((lines || []).length > limit) parts.push('…');
    return parts.join('、');
  }

  function statusText(order) {
    if (!order) return '';
    if (order.delivered) return '已送达';
    if (order.loaded) return '已装车';
    return '待装';
  }

  global.Core = {
    UNITS: UNITS,
    WEEKDAYS: WEEKDAYS,
    pad2: pad2,
    uid: uid,
    nowISO: nowISO,
    todayLocal: todayLocal,
    parseLocalDate: parseLocalDate,
    dateToLocalString: dateToLocalString,
    addDays: addDays,
    isDateString: isDateString,
    formatDateCN: formatDateCN,
    formatDateFull: formatDateFull,
    formatTime: formatTime,
    daysBetween: daysBetween,
    startOfWeek: startOfWeek,
    startOfMonth: startOfMonth,
    statsRange: statsRange,
    round2: round2,
    formatMoney: formatMoney,
    formatNumber: formatNumber,
    formatQty: formatQty,
    normalizeUnit: normalizeUnit,
    piecesForLine: piecesForLine,
    lineAmount: lineAmount,
    isCash: isCash,
    orderAmount: orderAmount,
    orderHasAmount: orderHasAmount,
    receivedAmountOf: receivedAmountOf,
    orderDue: orderDue,
    recycleDisplay: recycleDisplay,
    lineTotalValue: lineTotalValue,
    sortOrdersByArea: sortOrdersByArea,
    tripIsManual: tripIsManual,
    productPrice: productPrice,
    productHasUnit: productHasUnit,
    unitPriceLabel: unitPriceLabel,
    isNonNegativeNumber: isNonNegativeNumber,
    isPositiveNumber: isPositiveNumber,
    parseIntSafe: parseIntSafe,
    sumBy: sumBy,
    groupBy: groupBy,
    sortAreas: sortAreas,
    tripNoOf: tripNoOf,
    sortOrdersForTrip: sortOrdersForTrip,
    withTripPositions: withTripPositions,
    sortOrdersForTripLoading: sortOrdersForTripLoading,
    tripNumbersOf: tripNumbersOf,
    maxTripNo: maxTripNo,
    escapeHtml: escapeHtml,
    escapeAttr: escapeAttr,
    csvEscape: csvEscape,
    toCsv: toCsv,
    debounce: debounce,
    clone: clone,
    truncate: truncate,
    linesSummary: linesSummary,
    statusText: statusText
  };
})(window);
