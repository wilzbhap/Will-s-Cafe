/**
 * Will's Coffee - POS Backend API (Google Apps Script)
 * Mendukung pemanggilan via google.script.run dan HTTP GET/POST JSON.
 */

const ROLE_PERMISSIONS = {
  Kasir: { void: false, refund: false, margin: false, po: false, menuEdit: false, users: false },
  Supervisor: { void: true, refund: true, margin: false, po: true, menuEdit: true, users: false },
  Owner: { void: true, refund: true, margin: true, po: true, menuEdit: true, users: true }
};

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action) {
    const result = routeApi_(params.action, params);
    return jsonResponse_(result);
  }
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle("Will's Coffee POS")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents
      ? JSON.parse(e.postData.contents)
      : {};
    const action = body.action || '';
    const result = routeApi_(action, body.payload || body);
    return jsonResponse_(result);
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err.message || err) });
  }
}

/**
 * Wrapper untuk pemanggilan langsung dari frontend Apps Script:
 * google.script.run.withSuccessHandler(fn).apiCall('bootstrap', {})
 */
function apiCall(action, payload) {
  return routeApi_(action, payload || {});
}

function routeApi_(action, payload) {
  try {
    switch (action) {
      case 'bootstrap':
        return getBootstrap_();
      case 'checkout':
        return withLock_(function () { return createTransaksi_(payload); });
      case 'voidTransaksi':
        return withLock_(function () { return updateStatusTransaksi_(payload, 'VOID'); });
      case 'refundTransaksi':
        return withLock_(function () { return updateStatusTransaksi_(payload, 'REFUND'); });
      case 'saveMenu':
        return withLock_(function () { return upsertMenu_(payload); });
      case 'saveBahan':
        return withLock_(function () { return upsertBahan_(payload); });
      case 'saveBOM':
        return withLock_(function () { return saveBOM_(payload); });
      case 'createPO':
        return withLock_(function () { return createPO_(payload); });
      case 'receivePO':
        return withLock_(function () { return receivePO_(payload); });
      case 'openShift':
        return withLock_(function () { return openShift_(payload); });
      case 'closeShift':
        return withLock_(function () { return closeShift_(payload); });
      case 'loginPin':
        return loginByPin_(payload);
      case 'saveUser':
        return withLock_(function () { return upsertUser_(payload); });
      case 'laporan':
        return getLaporan_(payload);
      default:
        return { ok: false, error: 'Action tidak dikenal: ' + action };
    }
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
}

function getBootstrap_() {
  return {
    ok: true,
    menu: readSheetObjects_('Menu'),
    transaksi: readSheetObjects_('Transaksi').reverse(),
    detailPesanan: readSheetObjects_('Detail_Pesanan'),
    bahanBaku: readSheetObjects_('Bahan_Baku'),
    shift: readSheetObjects_('Shift').reverse(),
    resepBOM: readSheetObjects_('Resep_BOM'),
    purchaseOrder: readSheetObjects_('Purchase_Order').reverse(),
    pengguna: readSheetObjects_('Pengguna').map(function (u) {
      return {
        id_user: u.id_user,
        nama: u.nama,
        role: u.role,
        cabang: u.cabang,
        aktif: u.aktif
      };
    })
  };
}

function createTransaksi_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const trxSheet = ss.getSheetByName('Transaksi');
  const detailSheet = ss.getSheetByName('Detail_Pesanan');
  const menuSheet = ss.getSheetByName('Menu');
  const bahanSheet = ss.getSheetByName('Bahan_Baku');
  const shiftSheet = ss.getSheetByName('Shift');

  const items = payload.items || [];
  if (!items.length) {
    return { ok: false, error: 'Keranjang kosong.' };
  }

  const idTrx = payload.id_transaksi || ('TRX-' + Date.now());
  const noStruk = payload.no_struk || ('WC-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMdd-HHmmss'));
  const now = new Date().toISOString();
  const subtotal = Number(payload.subtotal || 0);
  const diskon = Number(payload.diskon || 0);
  const pajak = Number(payload.pajak || 0);
  const total = Number(payload.total || 0);
  const nominalBayar = Number(payload.nominal_bayar || total);
  const kembalian = Math.max(0, nominalBayar - total);
  const metode = payload.metode_bayar || 'Tunai';

  trxSheet.appendRow([
    idTrx, noStruk, now, payload.id_shift || '', payload.kasir || 'Kasir Utama',
    payload.pelanggan || 'Walk-in', payload.no_wa || '', subtotal, diskon,
    pajak, total, metode, nominalBayar, kembalian, 'SELESAI', '',
    payload.catatan || '', payload.parent_bill || '', now
  ]);

  const bomList = readSheetObjects_('Resep_BOM');
  const bahanRows = readSheetObjects_('Bahan_Baku');
  const menuRows = readSheetObjects_('Menu');

  items.forEach(function (item, idx) {
    const idDetail = idTrx + '-D' + (idx + 1);
    const qty = Number(item.qty || 1);
    const harga = Number(item.harga_satuan || 0);
    const modBiaya = Number(item.modifier_biaya || 0);
    detailSheet.appendRow([
      idDetail, idTrx, item.id_menu, item.nama_menu, item.varian || 'Regular',
      qty, harga, modBiaya, (harga + modBiaya) * qty, item.catatan || ''
    ]);

    // Kurangi stok Menu
    const mIdx = menuRows.findIndex(function (m) { return m.id_menu === item.id_menu; });
    if (mIdx >= 0) {
      const nextStok = Math.max(0, Number(menuRows[mIdx].stok || 0) - qty);
      menuSheet.getRange(mIdx + 2, 7).setValue(nextStok);
    }

    // Kurangi stok Bahan Baku sesuai Resep_BOM
    bomList
      .filter(function (b) { return b.id_menu === item.id_menu; })
      .forEach(function (b) {
        const bIdx = bahanRows.findIndex(function (bh) { return bh.id_bahan === b.id_bahan; });
        if (bIdx >= 0) {
          const current = Number(bahanRows[bIdx].stok || 0);
          const deducted = Number(b.qty_pakai || 0) * qty;
          bahanRows[bIdx].stok = Math.max(0, current - deducted);
          bahanSheet.getRange(bIdx + 2, 4).setValue(bahanRows[bIdx].stok);
          bahanSheet.getRange(bIdx + 2, 8).setValue(now);
        }
      });
  });

  // Update total Shift aktif
  const shiftRows = readSheetObjects_('Shift');
  const sIdx = shiftRows.findIndex(function (s) { return s.id_shift === payload.id_shift && s.status === 'OPEN'; });
  if (sIdx >= 0) {
    const colMap = {
      Tunai: 7,
      QRIS: 8,
      'E-Wallet': 9,
      'Debit/Kredit': 10
    };
    const targetCol = colMap[metode] || 7;
    const prevMethodTotal = Number(shiftSheet.getRange(sIdx + 2, targetCol).getValue() || 0);
    const prevOmzet = Number(shiftSheet.getRange(sIdx + 2, 11).getValue() || 0);
    shiftSheet.getRange(sIdx + 2, targetCol).setValue(prevMethodTotal + total);
    shiftSheet.getRange(sIdx + 2, 11).setValue(prevOmzet + total);
  }

  return { ok: true, id_transaksi: idTrx, no_struk: noStruk, kembalian: kembalian };
}

function updateStatusTransaksi_(payload, nextStatus) {
  const role = payload.role || 'Kasir';
  if (!ROLE_PERMISSIONS[role] || !ROLE_PERMISSIONS[role].void) {
    return { ok: false, error: 'Akses ditolak: hanya Supervisor atau Owner yang dapat melakukan ' + nextStatus + '.' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const trxSheet = ss.getSheetByName('Transaksi');
  const menuSheet = ss.getSheetByName('Menu');
  const trxRows = readSheetObjects_('Transaksi');
  const tIdx = trxRows.findIndex(function (t) { return t.id_transaksi === payload.id_transaksi; });
  if (tIdx < 0) return { ok: false, error: 'Transaksi tidak ditemukan.' };

  const now = new Date().toISOString();
  trxSheet.getRange(tIdx + 2, 15).setValue(nextStatus);
  trxSheet.getRange(tIdx + 2, 16).setValue(payload.alasan || '');
  trxSheet.getRange(tIdx + 2, 19).setValue(now);

  // Kembalikan stok menu jika status berubah dari SELESAI
  if (trxRows[tIdx].status === 'SELESAI') {
    const details = readSheetObjects_('Detail_Pesanan')
      .filter(function (d) { return d.id_transaksi === payload.id_transaksi; });
    const menuRows = readSheetObjects_('Menu');
    details.forEach(function (d) {
      const mIdx = menuRows.findIndex(function (m) { return m.id_menu === d.id_menu; });
      if (mIdx >= 0) {
        const current = Number(menuSheet.getRange(mIdx + 2, 7).getValue() || 0);
        menuSheet.getRange(mIdx + 2, 7).setValue(current + Number(d.qty || 0));
      }
    });
  }

  return { ok: true, status: nextStatus };
}

function upsertMenu_(payload) {
  if (!ROLE_PERMISSIONS[payload.role] || !ROLE_PERMISSIONS[payload.role].menuEdit) {
    return { ok: false, error: 'Akses ditolak.' };
  }
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Menu');
  const rows = readSheetObjects_('Menu');
  const id = payload.id_menu || ('MN-' + String(rows.length + 1).padStart(3, '0'));
  const idx = rows.findIndex(function (r) { return r.id_menu === id; });
  const rowData = [
    id, payload.sku || '', payload.nama || '', payload.kategori || 'Kopi',
    Number(payload.harga || 0), Number(payload.hpp || 0), Number(payload.stok || 0),
    payload.status || 'Aktif', payload.gambar || 'images/aren-latte.png',
    payload.modifier_json || '{}', Boolean(payload.populer), payload.barcode || ''
  ];
  if (idx >= 0) {
    sheet.getRange(idx + 2, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  return { ok: true, id_menu: id };
}

function upsertBahan_(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Bahan_Baku');
  const rows = readSheetObjects_('Bahan_Baku');
  const id = payload.id_bahan || ('BH-' + String(rows.length + 1).padStart(3, '0'));
  const idx = rows.findIndex(function (r) { return r.id_bahan === id; });
  const now = new Date().toISOString();
  const rowData = [
    id, payload.nama || '', payload.satuan || 'gram', Number(payload.stok || 0),
    Number(payload.stok_min || 0), Number(payload.harga_beli || 0),
    payload.supplier || '', now
  ];
  if (idx >= 0) {
    sheet.getRange(idx + 2, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  return { ok: true, id_bahan: id };
}

function saveBOM_(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Resep_BOM');
  const id = payload.id_bom || ('BOM-' + Date.now());
  sheet.appendRow([
    id, payload.id_menu, payload.id_bahan, payload.nama_bahan || '',
    Number(payload.qty_pakai || 0), payload.satuan || 'gram'
  ]);
  return { ok: true, id_bom: id };
}

function createPO_(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Purchase_Order');
  const id = 'PO-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss');
  const qty = Number(payload.qty_order || 0);
  const price = Number(payload.harga_satuan || 0);
  sheet.appendRow([
    id, new Date().toISOString(), payload.supplier || '', payload.id_bahan || '',
    payload.nama_bahan || '', qty, payload.satuan || 'pcs', price,
    qty * price, 'DIAJUKAN', payload.dibuat_oleh || 'Supervisor', ''
  ]);
  return { ok: true, id_po: id };
}

function receivePO_(payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const poSheet = ss.getSheetByName('Purchase_Order');
  const bahanSheet = ss.getSheetByName('Bahan_Baku');
  const pos = readSheetObjects_('Purchase_Order');
  const idx = pos.findIndex(function (p) { return p.id_po === payload.id_po; });
  if (idx < 0) return { ok: false, error: 'PO tidak ditemukan.' };
  if (pos[idx].status === 'DITERIMA') return { ok: false, error: 'PO sudah diterima.' };

  const now = new Date().toISOString();
  poSheet.getRange(idx + 2, 10).setValue('DITERIMA');
  poSheet.getRange(idx + 2, 12).setValue(now);

  const bahan = readSheetObjects_('Bahan_Baku');
  const bIdx = bahan.findIndex(function (b) { return b.id_bahan === pos[idx].id_bahan; });
  if (bIdx >= 0) {
    const nextStok = Number(bahan[bIdx].stok || 0) + Number(pos[idx].qty_order || 0);
    bahanSheet.getRange(bIdx + 2, 4).setValue(nextStok);
    bahanSheet.getRange(bIdx + 2, 8).setValue(now);
  }
  return { ok: true, id_po: payload.id_po };
}

function openShift_(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Shift');
  const id = 'SHIFT-WC-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'HHmmss');
  sheet.appendRow([
    id, payload.kasir || 'Kasir Utama', payload.role || 'Kasir',
    new Date().toISOString(), '', Number(payload.modal_awal || 0),
    0, 0, 0, 0, 0, 0, 0, 'OPEN', payload.catatan || ''
  ]);
  return { ok: true, id_shift: id };
}

function closeShift_(payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Shift');
  const rows = readSheetObjects_('Shift');
  const idx = rows.findIndex(function (s) { return s.id_shift === payload.id_shift; });
  if (idx < 0) return { ok: false, error: 'Shift tidak ditemukan.' };

  const modalAwal = Number(rows[idx].modal_awal || 0);
  const totalTunai = Number(rows[idx].total_tunai || 0);
  const kasAktual = Number(payload.kas_aktual || 0);
  const selisih = kasAktual - (modalAwal + totalTunai);

  sheet.getRange(idx + 2, 5).setValue(new Date().toISOString());
  sheet.getRange(idx + 2, 12).setValue(kasAktual);
  sheet.getRange(idx + 2, 13).setValue(selisih);
  sheet.getRange(idx + 2, 14).setValue('CLOSED');
  sheet.getRange(idx + 2, 15).setValue(payload.catatan || '');

  return { ok: true, selisih: selisih };
}

function loginByPin_(payload) {
  const users = readSheetObjects_('Pengguna');
  const found = users.find(function (u) {
    return String(u.pin) === String(payload.pin) && (u.aktif === true || String(u.aktif).toUpperCase() === 'TRUE');
  });
  if (!found) return { ok: false, error: 'PIN tidak valid.' };
  return {
    ok: true,
    user: {
      id_user: found.id_user,
      nama: found.nama,
      role: found.role,
      cabang: found.cabang
    }
  };
}

function upsertUser_(payload) {
  if (payload.actorRole !== 'Owner') {
    return { ok: false, error: 'Hanya Owner yang dapat mengelola akun tim.' };
  }
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Pengguna');
  const rows = readSheetObjects_('Pengguna');
  const id = payload.id_user || ('USR-' + String(rows.length + 1).padStart(3, '0'));
  const idx = rows.findIndex(function (r) { return r.id_user === id; });
  const rowData = [
    id, payload.nama || '', String(payload.pin || '1234'),
    payload.role || 'Kasir', payload.cabang || 'Cabang Kemang',
    payload.aktif !== false
  ];
  if (idx >= 0) {
    sheet.getRange(idx + 2, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
  }
  return { ok: true, id_user: id };
}

function getLaporan_(payload) {
  const trx = readSheetObjects_('Transaksi').filter(function (t) { return t.status === 'SELESAI'; });
  const byMethod = {};
  let omzet = 0;
  trx.forEach(function (t) {
    const val = Number(t.total || 0);
    omzet += val;
    const m = t.metode_bayar || 'Tunai';
    byMethod[m] = (byMethod[m] || 0) + val;
  });
  return { ok: true, omzet: omzet, jumlahTransaksi: trx.length, byMethod: byMethod };
}

function readSheetObjects_(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  return data.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
