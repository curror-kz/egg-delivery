/* 鸡蛋送货助手 — IndexedDB 数据层 */
(function (global) {
  'use strict';

  const DB_NAME = 'egg_delivery';
  const DB_VERSION = 2;
  let dbPromise = null;

  const DEFAULT_AREAS = [
    { id: 'area-east', name: '东片', color: '#2563eb', bg: '#eff6ff', sortOrder: 10 },
    { id: 'area-west', name: '西片', color: '#15803d', bg: '#f0fdf4', sortOrder: 20 },
    { id: 'area-south', name: '南片', color: '#c2410c', bg: '#fff7ed', sortOrder: 30 },
    { id: 'area-north', name: '北片', color: '#7e22ce', bg: '#faf5ff', sortOrder: 40 },
    { id: 'area-center', name: '中片', color: '#0f766e', bg: '#f0fdfa', sortOrder: 50 }
  ];

  function requestPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = function (event) {
        const db = request.result;
        const tx = request.transaction;

        if (!db.objectStoreNames.contains('areas')) {
          const areas = db.createObjectStore('areas', { keyPath: 'id' });
          areas.createIndex('by_sort', 'sortOrder', { unique: false });
        }

        if (!db.objectStoreNames.contains('customers')) {
          const customers = db.createObjectStore('customers', { keyPath: 'id' });
          customers.createIndex('by_name', 'name', { unique: false });
          customers.createIndex('by_area', 'areaId', { unique: false });
          customers.createIndex('by_archived', 'archived', { unique: false });
        }

        if (!db.objectStoreNames.contains('products')) {
          const products = db.createObjectStore('products', { keyPath: 'id' });
          products.createIndex('by_name', 'name', { unique: false });
          products.createIndex('by_archived', 'archived', { unique: false });
        }

        if (!db.objectStoreNames.contains('customerPrices')) {
          const prices = db.createObjectStore('customerPrices', { keyPath: 'id' });
          prices.createIndex('by_customer', 'customerId', { unique: false });
          prices.createIndex('by_product', 'productId', { unique: false });
          prices.createIndex('by_customer_product_unit', ['customerId', 'productId', 'unit'], { unique: true });
        }

        if (!db.objectStoreNames.contains('orders')) {
          const orders = db.createObjectStore('orders', { keyPath: 'id' });
          orders.createIndex('by_customer_date', ['customerId', 'deliveryDate'], { unique: false });
          orders.createIndex('by_deliveryDate', 'deliveryDate', { unique: false });
          orders.createIndex('by_area_date', ['deliveryDate', 'areaId'], { unique: false });
          orders.createIndex('by_date_seq', ['deliveryDate', 'seq'], { unique: false });
          orders.createIndex('by_customer', 'customerId', { unique: false });
        } else if (event.oldVersion < 2) {
          /* v1 -> v2：允许同一客户同一天多张订单，把唯一索引改成普通索引 */
          const orders = tx.objectStore('orders');
          if (orders.indexNames.contains('by_customer_date')) {
            orders.deleteIndex('by_customer_date');
          }
          orders.createIndex('by_customer_date', ['customerId', 'deliveryDate'], { unique: false });
        }

        if (!db.objectStoreNames.contains('orderLines')) {
          const lines = db.createObjectStore('orderLines', { keyPath: 'id' });
          lines.createIndex('by_order', 'orderId', { unique: false });
          lines.createIndex('by_order_product_unit', ['orderId', 'productId', 'unit'], { unique: true });
        }

        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }

        /* 首次建库：放 5 个示例片区 */
        const areaStore = tx.objectStore('areas');
        const countReq = areaStore.count();
        countReq.onsuccess = function () {
          if (countReq.result === 0) {
            DEFAULT_AREAS.forEach(function (area) {
              areaStore.add(area);
            });
          }
        };
      };

      request.onsuccess = function () {
        const db = request.result;
        const dropConnection = function () {
          /* 连接被其他页面/版本关闭后，丢掉缓存，下一次操作重新打开 */
          dbPromise = null;
        };
        db.onversionchange = function () {
          db.close();
          dropConnection();
          global.dispatchEvent(new CustomEvent('egg-db-versionchange'));
        };
        db.onclose = function () {
          dropConnection();
          global.dispatchEvent(new CustomEvent('egg-db-versionchange'));
        };
        resolve(db);
      };

      request.onerror = function () {
        reject(request.error || new Error('数据库打开失败'));
      };

      request.onblocked = function () {
        console.warn('数据库被其他窗口占用，请关闭其他页面后重试');
      };
    });
    return dbPromise;
  }

  function isClosingError(err) {
    if (!err) return false;
    return err.name === 'InvalidStateError' ||
      /database connection is closing|connection is closing/i.test(String(err.message || ''));
  }

  function runTransactionOnce(db, storeNames, mode, executor) {
    return new Promise(function (resolve, reject) {
      let tx;
      try {
        tx = db.transaction(storeNames, mode);
      } catch (err) {
        reject(err);
        return;
      }

      let settled = false;
      let result;
      const fail = function (err) {
        if (settled) return;
        settled = true;
        reject(err);
      };

      tx.oncomplete = function () {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      tx.onerror = function () {
        fail(tx.error || new Error('数据库操作失败'));
      };
      tx.onabort = function () {
        fail(tx.error || new Error('数据库操作已取消'));
      };

      let started;
      try {
        started = executor(tx);
      } catch (err) {
        try { tx.abort(); } catch (e) { /* ignore */ }
        fail(err);
        return;
      }

      Promise.resolve(started).then(function (value) {
        result = value;
      }).catch(function (err) {
        try { tx.abort(); } catch (e) { /* ignore */ }
        fail(err);
      });
    });
  }

  function runTransaction(storeNames, mode, executor) {
    return openDB().then(function (db) {
      return runTransactionOnce(db, storeNames, mode, executor);
    }).catch(function (err) {
      if (!isClosingError(err)) throw err;
      /* 连接被其他页面关闭：重开一次再执行 */
      dbPromise = null;
      return openDB().then(function (db) {
        return runTransactionOnce(db, storeNames, mode, executor);
      });
    });
  }

  function getAll(storeName, indexName, query) {
    return runTransaction([storeName], 'readonly', function (tx) {
      const store = tx.objectStore(storeName);
      const source = indexName ? store.index(indexName) : store;
      return requestPromise(source.getAll(query));
    });
  }

  function getOne(storeName, key) {
    return runTransaction([storeName], 'readonly', function (tx) {
      return requestPromise(tx.objectStore(storeName).get(key));
    });
  }

  function putOne(storeName, value) {
    return runTransaction([storeName], 'readwrite', function (tx) {
      return requestPromise(tx.objectStore(storeName).put(value));
    });
  }

  function deleteOne(storeName, key) {
    return runTransaction([storeName], 'readwrite', function (tx) {
      return requestPromise(tx.objectStore(storeName).delete(key));
    });
  }

  function getAreas() {
    return getAll('areas').then(function (areas) {
      return global.Core.sortAreas(areas);
    });
  }

  function saveArea(area) {
    return putOne('areas', area);
  }

  function deleteArea(id) {
    return deleteOne('areas', id);
  }

  function getCustomers(includeArchived) {
    return getAll('customers').then(function (list) {
      if (!includeArchived) return list.filter(function (c) { return !c.archived; });
      return list;
    });
  }

  function getCustomer(id) {
    return getOne('customers', id);
  }

  function saveCustomer(customer) {
    return putOne('customers', customer);
  }

  function saveCustomers(customers) {
    return runTransaction(['customers'], 'readwrite', function (tx) {
      const store = tx.objectStore('customers');
      (customers || []).forEach(function (customer) {
        store.put(customer);
      });
    });
  }

  function deleteCustomer(id) {
    return runTransaction(['customers', 'customerPrices'], 'readwrite', function (tx) {
      tx.objectStore('customers').delete(id);
      const index = tx.objectStore('customerPrices').index('by_customer');
      return new Promise(function (resolve, reject) {
        const req = index.openCursor(IDBKeyRange.only(id));
        req.onerror = function () { reject(req.error); };
        req.onsuccess = function () {
          const cursor = req.result;
          if (!cursor) { resolve(true); return; }
          tx.objectStore('customerPrices').delete(cursor.primaryKey);
          cursor.continue();
        };
      });
    });
  }

  function getProducts(includeArchived) {
    return getAll('products').then(function (list) {
      if (!includeArchived) return list.filter(function (p) { return !p.archived; });
      return list;
    });
  }

  function getProduct(id) {
    return getOne('products', id);
  }

  function saveProduct(product) {
    return putOne('products', product);
  }

  function saveProducts(products) {
    return runTransaction(['products'], 'readwrite', function (tx) {
      const store = tx.objectStore('products');
      (products || []).forEach(function (product) {
        store.put(product);
      });
    });
  }

  function getCustomerPrices(customerId) {
    return getAll('customerPrices', 'by_customer', customerId);
  }

  function getAllCustomerPrices() {
    return getAll('customerPrices');
  }

  function saveCustomerPrice(price) {
    return putOne('customerPrices', price);
  }

  function deleteCustomerPrice(id) {
    return deleteOne('customerPrices', id);
  }

  function getOrdersByDate(deliveryDate) {
    return getAll('orders', 'by_deliveryDate', deliveryDate);
  }

  /* 含首尾两天，用于统计 */
  function getOrdersBetween(startDate, endDate) {
    return getAll('orders', 'by_deliveryDate', IDBKeyRange.bound(startDate, endDate));
  }

  /* 只取指定订单的明细：游标扫描，不在内存里保留全部明细 */
  function getOrderLinesForOrders(orderIds) {
    const ids = new Set(orderIds || []);
    if (!ids.size) return Promise.resolve([]);
    return runTransaction(['orderLines'], 'readonly', function (tx) {
      return new Promise(function (resolve, reject) {
        const rows = [];
        const request = tx.objectStore('orderLines').openCursor();
        request.onsuccess = function () {
          const cursor = request.result;
          if (!cursor) {
            resolve(rows);
            return;
          }
          if (ids.has(cursor.value.orderId)) rows.push(cursor.value);
          cursor.continue();
        };
        request.onerror = function () {
          reject(request.error);
        };
      });
    });
  }

  function getOrder(id) {
    return getOne('orders', id);
  }

  function getOrderLines(orderId) {
    return getAll('orderLines', 'by_order', orderId);
  }

  function getOrdersByCustomer(customerId) {
    return getAll('orders', 'by_customer', customerId);
  }

  function getOrdersForCustomerDate(customerId, deliveryDate) {
    return getAll('orders', 'by_customer_date', [customerId, deliveryDate]).then(function (list) {
      return list.slice().sort(function (a, b) {
        const dateCmp = String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
        if (dateCmp) return dateCmp;
        return String(a.id || '').localeCompare(String(b.id || ''));
      });
    });
  }

  /* 兼容旧调用：同一个客户同一天有多张时返回最新一张 */
  function getOrderForCustomerDate(customerId, deliveryDate) {
    return getOrdersForCustomerDate(customerId, deliveryDate).then(function (list) {
      return list.length ? list[list.length - 1] : null;
    });
  }

  function getLastOrderForCustomer(customerId) {
    return getOrdersByCustomer(customerId).then(function (orders) {
      if (!orders.length) return null;
      return orders.slice().sort(function (a, b) {
        const dateCmp = String(b.deliveryDate || '').localeCompare(String(a.deliveryDate || ''));
        if (dateCmp) return dateCmp;
        const createdCmp = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        if (createdCmp) return createdCmp;
        return String(b.id || '').localeCompare(String(a.id || ''));
      })[0];
    });
  }

  function getMaxSeq(deliveryDate, tripNo) {
    const targetTrip = Math.max(1, Math.floor(Number(tripNo)) || 1);
    return getAll('orders', 'by_deliveryDate', deliveryDate).then(function (orders) {
      return orders.reduce(function (max, order) {
        const orderTrip = Math.max(1, Math.floor(Number(order.tripNo)) || 1);
        if (orderTrip !== targetTrip) return max;
        return Math.max(max, Number(order.seq) || 0);
      }, 0);
    });
  }

  function getTripOrderMeta(deliveryDate, tripNo) {
    const targetTrip = Math.max(1, Math.floor(Number(tripNo)) || 1);
    return getAll('orders', 'by_deliveryDate', deliveryDate).then(function (orders) {
      let maxSeq = 0;
      let manual = false;
      orders.forEach(function (order) {
        const orderTrip = Math.max(1, Math.floor(Number(order.tripNo)) || 1);
        if (orderTrip !== targetTrip) return;
        maxSeq = Math.max(maxSeq, Number(order.seq) || 0);
        if (order.manualOrder === true) manual = true;
      });
      return { maxSeq: maxSeq, manual: manual };
    });
  }

  function saveOrder(order) {
    return putOne('orders', order);
  }

  function saveOrders(orders) {
    return runTransaction(['orders'], 'readwrite', function (tx) {
      const store = tx.objectStore('orders');
      (orders || []).forEach(function (order) {
        store.put(order);
      });
    });
  }

  function saveOrderLines(lines) {
    return runTransaction(['orderLines'], 'readwrite', function (tx) {
      const store = tx.objectStore('orderLines');
      (lines || []).forEach(function (line) {
        store.put(line);
      });
    });
  }

  function saveOrderWithLines(order, lines) {
    return runTransaction(['orders', 'orderLines'], 'readwrite', async function (tx) {
      const orderStore = tx.objectStore('orders');
      const lineStore = tx.objectStore('orderLines');
      const lineIndex = lineStore.index('by_order');

      await requestPromise(orderStore.put(order));

      /* 先删旧明细，再写新明细 */
      const oldKeys = await requestPromise(lineIndex.getAllKeys(order.id));
      for (const key of oldKeys) {
        await requestPromise(lineStore.delete(key));
      }
      for (const line of lines) {
        await requestPromise(lineStore.put(line));
      }
      return order;
    });
  }

  function deleteOrder(orderId) {
    return runTransaction(['orders', 'orderLines'], 'readwrite', async function (tx) {
      const orderStore = tx.objectStore('orders');
      const lineStore = tx.objectStore('orderLines');
      const lineIndex = lineStore.index('by_order');
      const keys = await requestPromise(lineIndex.getAllKeys(orderId));
      for (const key of keys) {
        await requestPromise(lineStore.delete(key));
      }
      await requestPromise(orderStore.delete(orderId));
      return true;
    });
  }

  function getSetting(key, fallback) {
    return getOne('settings', key).then(function (row) {
      return row ? row.value : fallback;
    });
  }

  function setSetting(key, value) {
    return putOne('settings', { key: key, value: value, updatedAt: global.Core.nowISO() });
  }

  function getCounts() {
    const names = ['areas', 'customers', 'products', 'customerPrices', 'orders', 'orderLines'];
    return Promise.all(names.map(function (name) {
      return runTransaction([name], 'readonly', function (tx) {
        return requestPromise(tx.objectStore(name).count());
      }).then(function (count) {
        return [name, count];
      });
    })).then(function (pairs) {
      const counts = {};
      pairs.forEach(function (pair) { counts[pair[0]] = pair[1]; });
      return counts;
    });
  }

  function clearBusinessData() {
    const names = ['customers', 'products', 'customerPrices', 'orders', 'orderLines'];
    return runTransaction(names, 'readwrite', function (tx) {
      names.forEach(function (name) {
        tx.objectStore(name).clear();
      });
    });
  }

  function exportAll() {
    const names = ['areas', 'customers', 'products', 'customerPrices', 'orders', 'orderLines', 'settings'];
    return runTransaction(names, 'readonly', function (tx) {
      return Promise.all(names.map(function (name) {
        return requestPromise(tx.objectStore(name).getAll()).then(function (rows) {
          return [name, rows];
        });
      })).then(function (pairs) {
        const data = {};
        pairs.forEach(function (pair) { data[pair[0]] = pair[1]; });
        return data;
      });
    });
  }

  /* ---------------- 备份校验与恢复 ---------------- */

  const BACKUP_STORES = ['areas', 'customers', 'products', 'customerPrices', 'orders', 'orderLines', 'settings'];
  const STORE_LABELS = {
    areas: '片区',
    customers: '客户',
    products: '品种',
    customerPrices: '专属价',
    orders: '订单',
    orderLines: '订单明细',
    settings: '设置'
  };

  function hasId(value) {
    return typeof value === 'string' && value.trim() !== '';
  }

  function findDuplicateId(rows) {
    const seen = new Set();
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row || typeof row !== 'object' || !hasId(row.id)) return 'id';
      if (seen.has(row.id)) return 'duplicate-id';
      seen.add(row.id);
    }
    return '';
  }

  /* 只校验，不写数据库；不合法时整份拒绝 */
  function validateBackupData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, message: '备份内容不是有效的数据对象', counts: null };
    }
    for (let i = 0; i < BACKUP_STORES.length; i += 1) {
      const name = BACKUP_STORES[i];
      if (!Array.isArray(data[name])) {
        return { ok: false, message: '备份里缺少“' + STORE_LABELS[name] + '”数据', counts: null };
      }
    }

    const labels = ['areas', 'customers', 'products', 'customerPrices', 'settings'];
    for (let i = 0; i < labels.length; i += 1) {
      const name = labels[i];
      if (name === 'settings') continue;
      const duplicate = findDuplicateId(data[name]);
      if (duplicate === 'id') {
        return { ok: false, message: STORE_LABELS[name] + '数据不完整（缺少 id）', counts: null };
      }
      if (duplicate === 'duplicate-id') {
        return { ok: false, message: STORE_LABELS[name] + '数据里有重复的 id', counts: null };
      }
    }

    const orderIds = new Set();
    for (let i = 0; i < data.orders.length; i += 1) {
      const order = data.orders[i];
      if (!order || typeof order !== 'object' || !hasId(order.id) || !hasId(order.customerId) ||
          !global.Core.isDateString(order.deliveryDate)) {
        return { ok: false, message: '订单数据不完整（需要 id、客户、送货日期）', counts: null };
      }
      if (orderIds.has(order.id)) {
        return { ok: false, message: '订单数据里有重复的 id', counts: null };
      }
      if (order.cash !== undefined && typeof order.cash !== 'boolean') {
        return { ok: false, message: '订单的收款标记不是有效值', counts: null };
      }
      if (order.totalAmount !== undefined && order.totalAmount !== null &&
          (!Number.isFinite(Number(order.totalAmount)) || Number(order.totalAmount) < 0)) {
        return { ok: false, message: '订单总价不是有效值', counts: null };
      }
      if (order.receivedAmount !== undefined && order.receivedAmount !== null &&
          (!Number.isFinite(Number(order.receivedAmount)) || Number(order.receivedAmount) < 0)) {
        return { ok: false, message: '订单收回金额不是有效值', counts: null };
      }
      if (order.manualOrder !== undefined && typeof order.manualOrder !== 'boolean') {
        return { ok: false, message: '订单手动排序标记不是有效值', counts: null };
      }
      orderIds.add(order.id);
    }

    for (let i = 0; i < data.customers.length; i += 1) {
      const customer = data.customers[i];
      if (customer && customer.cash !== undefined && typeof customer.cash !== 'boolean') {
        return { ok: false, message: '客户的收款标记不是有效值', counts: null };
      }
      if (customer && customer.wechatName !== undefined && typeof customer.wechatName !== 'string') {
        return { ok: false, message: '客户的微信名称不是有效值', counts: null };
      }
      if (customer && customer.needsPaperNote !== undefined && typeof customer.needsPaperNote !== 'boolean') {
        return { ok: false, message: '客户的送货单标记不是有效值', counts: null };
      }
    }

    const lineKeys = new Set();
    for (let i = 0; i < data.orderLines.length; i += 1) {
      const line = data.orderLines[i];
      if (!line || typeof line !== 'object' || !hasId(line.id) || !hasId(line.orderId)) {
        return { ok: false, message: '订单明细数据不完整（缺少 id 或订单号）', counts: null };
      }
      if (!orderIds.has(line.orderId)) {
        return { ok: false, message: '订单明细找不到对应的订单', counts: null };
      }
      if (line.amount !== undefined && line.amount !== null && line.amount !== '' &&
          (!Number.isFinite(Number(line.amount)) || Number(line.amount) < 0)) {
        return { ok: false, message: '订单明细的金额不是有效值', counts: null };
      }
      if (line.pricingType !== undefined && line.pricingType !== 'weight' && line.pricingType !== 'fixed') {
        return { ok: false, message: '订单明细的计价方式不是有效值', counts: null };
      }
      if (line.weights !== undefined) {
        if (!Array.isArray(line.weights) || line.weights.some(function (weight) {
          return weight !== null && weight !== undefined && weight !== '' &&
            (!Number.isFinite(Number(weight)) || Number(weight) < 0);
        })) {
          return { ok: false, message: '订单明细的斤数不是有效值', counts: null };
        }
      }
      const lineKey = line.id;
      if (lineKeys.has(lineKey)) {
        return { ok: false, message: '订单明细里有重复的 id', counts: null };
      }
      lineKeys.add(lineKey);
    }

    const lineProductKeys = new Set();
    for (let i = 0; i < data.orderLines.length; i += 1) {
      const line = data.orderLines[i];
      const key = line.orderId + '|' + (line.productId || '') + '|' + (line.unit || '');
      if (lineProductKeys.has(key)) {
        return { ok: false, message: '同一张订单里有重复的品种明细', counts: null };
      }
      lineProductKeys.add(key);
    }

    const priceKeys = new Set();
    for (let i = 0; i < data.customerPrices.length; i += 1) {
      const price = data.customerPrices[i];
      const key = (price.customerId || '') + '|' + (price.productId || '') + '|' + (price.unit || '');
      if (priceKeys.has(key)) {
        return { ok: false, message: '同一个客户同一个品种同一个单位有重复的专属价', counts: null };
      }
      priceKeys.add(key);
    }

    const settingKeys = new Set();
    for (let i = 0; i < data.settings.length; i += 1) {
      const setting = data.settings[i];
      if (!setting || typeof setting !== 'object' || !hasId(setting.key)) {
        return { ok: false, message: '设置数据不完整（缺少 key）', counts: null };
      }
      if (settingKeys.has(setting.key)) {
        return { ok: false, message: '设置数据里有重复的 key', counts: null };
      }
      if (setting.key === 'industries') {
        const list = setting.value;
        if (!Array.isArray(list) || list.some(function (item) {
          return typeof item !== 'string' || !item.trim();
        }) || new Set(list).size !== list.length) {
          return { ok: false, message: '行业列表不是有效值', counts: null };
        }
      }
      settingKeys.add(setting.key);
    }

    const counts = {};
    BACKUP_STORES.forEach(function (name) {
      counts[name] = data[name].length;
    });
    return { ok: true, message: '', counts: counts };
  }

  /* 覆盖恢复：一个事务里清空 7 个 store 再写入；任何失败整体回滚 */
  function restoreAll(data) {
    return runTransaction(BACKUP_STORES, 'readwrite', function (tx) {
      BACKUP_STORES.forEach(function (name) {
        const store = tx.objectStore(name);
        store.clear();
        (data[name] || []).forEach(function (row) {
          store.put(row);
        });
      });
    });
  }

  global.DB = {
    openDB: openDB,
    DEFAULT_AREAS: DEFAULT_AREAS,
    getAreas: getAreas,
    saveArea: saveArea,
    deleteArea: deleteArea,
    getCustomers: getCustomers,
    getCustomer: getCustomer,
    saveCustomer: saveCustomer,
    saveCustomers: saveCustomers,
    deleteCustomer: deleteCustomer,
    getProducts: getProducts,
    getProduct: getProduct,
    saveProduct: saveProduct,
    saveProducts: saveProducts,
    getCustomerPrices: getCustomerPrices,
    getAllCustomerPrices: getAllCustomerPrices,
    saveCustomerPrice: saveCustomerPrice,
    deleteCustomerPrice: deleteCustomerPrice,
    getOrdersByDate: getOrdersByDate,
    getOrdersBetween: getOrdersBetween,
    getOrderLinesForOrders: getOrderLinesForOrders,
    getOrder: getOrder,
    getOrderLines: getOrderLines,
    getOrdersByCustomer: getOrdersByCustomer,
    getOrdersForCustomerDate: getOrdersForCustomerDate,
    getOrderForCustomerDate: getOrderForCustomerDate,
    getLastOrderForCustomer: getLastOrderForCustomer,
    getMaxSeq: getMaxSeq,
    getTripOrderMeta: getTripOrderMeta,
    saveOrder: saveOrder,
    saveOrders: saveOrders,
    saveOrderLines: saveOrderLines,
    saveOrderWithLines: saveOrderWithLines,
    deleteOrder: deleteOrder,
    getSetting: getSetting,
    setSetting: setSetting,
    getCounts: getCounts,
    clearBusinessData: clearBusinessData,
    exportAll: exportAll,
    validateBackupData: validateBackupData,
    restoreAll: restoreAll
  };
})(window);
