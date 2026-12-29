/**
 * Will's Coffee - POS Database Setup Script (Google Apps Script)
 * Jalankan fungsi setupDatabase() sekali dari editor Apps Script
 * untuk membuat seluruh struktur sheet secara otomatis.
 */

const SHEET_CONFIG = {
  Menu: [
    'id_menu', 'sku', 'nama', 'kategori', 'harga', 'hpp', 'stok',
    'status', 'gambar', 'modifier_json', 'populer', 'barcode'
  ],
  Transaksi: [
    'id_transaksi', 'no_struk', 'tanggal', 'id_shift', 'kasir', 'pelanggan',
    'no_wa', 'subtotal', 'diskon', 'pajak', 'total', 'metode_bayar',
    'nominal_bayar', 'kembalian', 'status', 'alasan_void', 'catatan',
    'parent_bill', 'updated_at'
  ],
  Detail_Pesanan: [
    'id_detail', 'id_transaksi', 'id_menu', 'nama_menu', 'varian',
    'qty', 'harga_satuan', 'modifier_biaya', 'subtotal', 'catatan'
  ],
  Bahan_Baku: [
    'id_bahan', 'nama', 'satuan', 'stok', 'stok_min', 'harga_beli',
    'supplier', 'updated_at'
  ],
  Shift: [
    'id_shift', 'kasir', 'role', 'waktu_buka', 'waktu_tutup', 'modal_awal',
    'total_tunai', 'total_qris', 'total_ewallet', 'total_kartu',
    'total_omzet', 'kas_aktual', 'selisih', 'status', 'catatan'
  ],
  Resep_BOM: [
    'id_bom', 'id_menu', 'id_bahan', 'nama_bahan', 'qty_pakai', 'satuan'
  ],
  Purchase_Order: [
    'id_po', 'tanggal', 'supplier', 'id_bahan', 'nama_bahan', 'qty_order',
    'satuan', 'harga_satuan', 'total_biaya', 'status', 'dibuat_oleh',
    'diterima_pada'
  ],
  Pengguna: [
    'id_user', 'nama', 'pin', 'role', 'cabang', 'aktif'
  ]
};

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetNames = Object.keys(SHEET_CONFIG);

  sheetNames.forEach(function (name) {
    const headers = SHEET_CONFIG[name];
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }

    // Header row formatting
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setBackground('#6D28D9');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setFontWeight('bold');
    headerRange.setFontSize(10);
    headerRange.setVerticalAlignment('middle');
    sheet.setRowHeight(1, 32);
    sheet.setFrozenRows(1);

    // Column auto-resize with safe minimum width
    for (let col = 1; col <= headers.length; col++) {
      const currentWidth = sheet.getColumnWidth(col);
      if (currentWidth < 120) {
        sheet.setColumnWidth(col, 130);
      }
    }
  });

  // Hapus sheet default kosong jika belum terpakai
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  // Seed data awal hanya jika sheet masih kosong
  seedMenu_(ss.getSheetByName('Menu'));
  seedBahanBaku_(ss.getSheetByName('Bahan_Baku'));
  seedResepBOM_(ss.getSheetByName('Resep_BOM'));
  seedPengguna_(ss.getSheetByName('Pengguna'));
  seedShiftAwal_(ss.getSheetByName('Shift'));
  seedPurchaseOrder_(ss.getSheetByName('Purchase_Order'));

  Logger.log("Setup database Will's Coffee selesai.");
  return {
    ok: true,
    message: "Struktur sheet Will's Coffee berhasil dibuat.",
    sheets: sheetNames
  };
}

function seedMenu_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const defaultMod = JSON.stringify({
    size: [
      { label: 'Regular', delta: 0 },
      { label: 'Large', delta: 5000 }
    ],
    ice: ['Normal Ice', 'Less Ice', 'No Ice', 'Hot'],
    sugar: ['Normal Sugar', 'Less Sugar', 'Half Sugar', 'No Sugar'],
    addon: [
      { label: 'Extra Shot', delta: 5000 },
      { label: 'Oat Milk', delta: 6000 },
      { label: 'Caramel Drizzle', delta: 3000 }
    ]
  });
  const foodMod = JSON.stringify({
    size: [{ label: 'Single', delta: 0 }],
    ice: ['Hangat', 'Suhu Ruang'],
    sugar: ['Original'],
    addon: [
      { label: 'Butter Slice', delta: 4000 },
      { label: 'Honey Glaze', delta: 3000 }
    ]
  });

  const rows = [
    ['MN-001', 'WC-ARN', 'Aren Latte', 'Kopi', 22000, 9500, 48, 'Aktif', 'images/aren-latte.jpg', defaultMod, true, '8990001001'],
    ['MN-002', 'WC-HZN', 'Hazelnut Latte', 'Kopi', 25000, 10500, 42, 'Aktif', 'images/hazelnut-latte.jpg', defaultMod, true, '8990001002'],
    ['MN-003', 'WC-BLK', 'Black Americano', 'Kopi', 18000, 6200, 60, 'Aktif', 'images/black-coffee.jpg', defaultMod, true, '8990001003'],
    ['MN-004', 'WC-VNL', 'Vanilla Latte', 'Kopi', 24000, 10200, 40, 'Aktif', 'images/vanilla-latte.jpg', defaultMod, false, '8990001004'],
    ['MN-005', 'WC-BTS', 'Butterscotch Latte', 'Kopi', 27000, 11800, 28, 'Aktif', 'images/butterscotch-latte.jpg', defaultMod, true, '8990001005'],
    ['MN-006', 'WC-THT', 'Thai Tea', 'Non-Kopi', 20000, 7800, 44, 'Aktif', 'images/thai-tea.jpg', defaultMod, true, '8990001006'],
    ['MN-007', 'WC-CHC', 'Iced Chocolate', 'Non-Kopi', 24000, 9600, 35, 'Aktif', 'images/chocolate-iced.jpg', defaultMod, false, '8990001007'],
    ['MN-008', 'WC-CRS', 'Butter Croissant', 'Makanan', 22000, 9000, 18, 'Aktif', 'images/croissant.jpg', foodMod, true, '8990001008']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedBahanBaku_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const now = new Date().toISOString();
  const rows = [
    ['BH-001', 'Biji Kopi Arabica House Blend', 'gram', 2400, 600, 220, 'PT Nusantara Roastery', now],
    ['BH-002', 'Susu Fresh Milk', 'ml', 6500, 2000, 24, 'CV Dairy Prima', now],
    ['BH-003', 'Gula Aren Cair', 'ml', 1200, 400, 45, 'Koperasi Aren Lokal', now],
    ['BH-004', 'Sirup Hazelnut', 'ml', 260, 300, 120, 'PT Flavor Jaya', now],
    ['BH-005', 'Sirup Vanilla', 'ml', 820, 300, 115, 'PT Flavor Jaya', now],
    ['BH-006', 'Sirup Butterscotch', 'ml', 240, 300, 125, 'PT Flavor Jaya', now],
    ['BH-007', 'Bubuk Thai Tea & Cokelat', 'gram', 950, 300, 180, 'PT Teh Rempah', now],
    ['BH-008', 'Cup PET 16oz + Lid', 'pcs', 140, 50, 950, 'CV Packindo', now],
    ['BH-009', 'Butter Croissant Frozen', 'pcs', 18, 10, 8200, 'Bakery Sentral', now]
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedResepBOM_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const rows = [
    ['BOM-001', 'MN-001', 'BH-001', 'Biji Kopi Arabica House Blend', 18, 'gram'],
    ['BOM-002', 'MN-001', 'BH-002', 'Susu Fresh Milk', 120, 'ml'],
    ['BOM-003', 'MN-001', 'BH-003', 'Gula Aren Cair', 25, 'ml'],
    ['BOM-004', 'MN-001', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-005', 'MN-002', 'BH-001', 'Biji Kopi Arabica House Blend', 18, 'gram'],
    ['BOM-006', 'MN-002', 'BH-002', 'Susu Fresh Milk', 120, 'ml'],
    ['BOM-007', 'MN-002', 'BH-004', 'Sirup Hazelnut', 20, 'ml'],
    ['BOM-008', 'MN-002', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-009', 'MN-003', 'BH-001', 'Biji Kopi Arabica House Blend', 18, 'gram'],
    ['BOM-010', 'MN-003', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-011', 'MN-004', 'BH-001', 'Biji Kopi Arabica House Blend', 18, 'gram'],
    ['BOM-012', 'MN-004', 'BH-002', 'Susu Fresh Milk', 130, 'ml'],
    ['BOM-013', 'MN-004', 'BH-005', 'Sirup Vanilla', 20, 'ml'],
    ['BOM-014', 'MN-004', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-015', 'MN-005', 'BH-001', 'Biji Kopi Arabica House Blend', 18, 'gram'],
    ['BOM-016', 'MN-005', 'BH-002', 'Susu Fresh Milk', 120, 'ml'],
    ['BOM-017', 'MN-005', 'BH-006', 'Sirup Butterscotch', 20, 'ml'],
    ['BOM-018', 'MN-005', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-019', 'MN-006', 'BH-007', 'Bubuk Thai Tea & Cokelat', 22, 'gram'],
    ['BOM-020', 'MN-006', 'BH-002', 'Susu Fresh Milk', 140, 'ml'],
    ['BOM-021', 'MN-006', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-022', 'MN-007', 'BH-007', 'Bubuk Thai Tea & Cokelat', 25, 'gram'],
    ['BOM-023', 'MN-007', 'BH-002', 'Susu Fresh Milk', 140, 'ml'],
    ['BOM-024', 'MN-007', 'BH-008', 'Cup PET 16oz + Lid', 1, 'pcs'],
    ['BOM-025', 'MN-008', 'BH-009', 'Butter Croissant Frozen', 1, 'pcs']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedPengguna_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const rows = [
    ['USR-001', 'Kasir Utama', '1111', 'Kasir', 'Cabang Kemang', true],
    ['USR-002', 'Supervisor Shift', '2222', 'Supervisor', 'Cabang Kemang', true],
    ['USR-003', 'Owner Will', '9999', 'Owner', 'Semua Cabang', true]
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedShiftAwal_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const now = new Date().toISOString();
  const rows = [
    ['SHIFT-WC-001', 'Kasir Utama', 'Kasir', now, '', 300000, 0, 0, 0, 0, 0, 0, 0, 'OPEN', 'Shift pagi awal']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedPurchaseOrder_(sheet) {
  if (!sheet || sheet.getLastRow() > 1) return;
  const now = new Date().toISOString();
  const rows = [
    ['PO-2026-001', now, 'PT Flavor Jaya', 'BH-004', 'Sirup Hazelnut', 1000, 'ml', 120, 120000, 'DIAJUKAN', 'Supervisor Shift', '']
  ];
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}
