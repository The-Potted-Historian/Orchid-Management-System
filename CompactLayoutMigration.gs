/**
 * ============================================================================
 * ORCHID MANAGEMENT SYSTEM - STAGED COMPACT LAYOUT MIGRATOR (A:N Grid)
 * ============================================================================
 * Converts existing numbered Orchid ID tabs from the wide 24-column layout
 * to the compact, zero-scroll A:N layout while preserving all logs, statuses,
 * stoplight colors, and Drive photo folder links.
 *
 * Designed to run in 4 safe, idempotent batches (1-20, 21-40, 41-60, 61-85)
 * plus dedicated Template/TMP updaters.
 * ============================================================================
 */

const COMPACT_MIGRATION_CONFIG = {
  PHOTOS_FOLDER_NAME: 'Orchid Photos',
  INVENTORY_SHEET_NAME: 'Inventory',
  SIGNATURE_CELL: 'J1',
  SIGNATURE_TEXT: '🖼️ Specimen Photo Archive (Google Drive)'
};

/**
 * STAGE 1: Migrate Specimen IDs 1 through 20
 */
function migrateCompactBatch_01_to_20() {
  runCompactMigrationBatch_(1, 20);
}

/**
 * STAGE 2: Migrate Specimen IDs 21 through 40
 */
function migrateCompactBatch_21_to_40() {
  runCompactMigrationBatch_(21, 40);
}

/**
 * STAGE 3: Migrate Specimen IDs 41 through 60
 */
function migrateCompactBatch_61_to_60() {
  runCompactMigrationBatch_(41, 60);
}

/**
 * STAGE 4: Migrate Specimen IDs 61 through 85
 */
function migrateCompactBatch_61_to_85() {
  runCompactMigrationBatch_(61, 85);
}

/**
 * STAGE 5: Update "Template" and any recycled "TMP_*" sheets to Compact A:N
 */
function migrateTemplatesToCompactLayout() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  let updated = [];

  // Ensure master Template tab exists and is updated
  createOrResetTemplateTab();

  sheets.forEach(sheet => {
    const name = sheet.getName().trim();
    if (name.toUpperCase().startsWith('TMP_')) {
      applyCompactLayoutToSheet_(sheet, 'ID', 'Not in Bloom', null, '—', '—', { notes: [], watering: [], repotting: [], bloom: [] }, null, ss.getSpreadsheetTimeZone(), true);
      updated.push(name);
    }
  });

  SpreadsheetApp.flush();
  const msg = updated.length
    ? `Master Template and recycled sheets updated to Compact A:N layout: Template, ${updated.join(', ')}`
    : 'Master Template tab has been set up with Compact A:N layout.';
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

/**
 * Creates or resets the master "Template" tab formatted in the Compact A:N layout.
 * Ensures that any newly provisioned orchid ledger copied from "Template" uses this compact structure.
 */
function createOrResetTemplateTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const templateName = (typeof TEMPLATE_SHEET !== 'undefined') ? TEMPLATE_SHEET : 'Template';
  let sheet = ss.getSheetByName(templateName);

  if (!sheet) {
    sheet = ss.insertSheet(templateName);
  }

  sheet.showSheet();
  applyCompactLayoutToSheet_(
    sheet,
    'ID',
    'Not in Bloom',
    null,
    '—',
    '—',
    { notes: [], watering: [], repotting: [], bloom: [] },
    null,
    ss.getSpreadsheetTimeZone(),
    true
  );

  SpreadsheetApp.flush();
  const msg = `Master "${templateName}" tab created and formatted with Compact A:N layout! New orchids will now automatically use this template upon provisioning.`;
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

/**
 * HELPER: Clears Cell J1 across all specimen tabs to allow re-running layout migration.
 */
function resetCompactMigrationSignatures() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  let clearedCount = 0;

  sheets.forEach(sheet => {
    const name = sheet.getName().trim();
    if (idPattern.test(name)) {
      sheet.getRange(COMPACT_MIGRATION_CONFIG.SIGNATURE_CELL).clearContent();
      clearedCount++;
    }
  });

  SpreadsheetApp.flush();
  const msg = `Cleared migration signature (Cell J1) across ${clearedCount} specimen tabs. You can now re-run the batch migration functions.`;
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

/**
 * HELPER: Deletes all hidden recycled "TMP_*" sheets from the workbook.
 */
function deleteAllRecycledTmpSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  let deletedCount = 0;
  const deletedNames = [];

  sheets.forEach(sheet => {
    const name = sheet.getName().trim();
    if (name.toUpperCase().startsWith('TMP_')) {
      deletedNames.push(name);
      ss.deleteSheet(sheet);
      deletedCount++;
    }
  });

  SpreadsheetApp.flush();
  const msg = deletedCount > 0
    ? `Successfully deleted ${deletedCount} recycled TMP sheets: ${deletedNames.join(', ')}`
    : 'No hidden TMP sheets found to delete.';
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

/**
 * Core Batch Runner
 */
function runCompactMigrationBatch_(startId, endId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone();

  // Pre-index Drive photo folders in a single pass for fast lookup
  const driveMap = buildDrivePhotoIndex_(tz);

  let migratedCount = 0;
  let skippedCount = 0;

  for (let idNum = startId; idNum <= endId; idNum++) {
    const idStr = String(idNum);
    const sheet = ss.getSheetByName(idStr);
    if (!sheet) continue;

    // Safety check: Skip if already migrated to Compact A:N layout
    const sigVal = sheet.getRange(COMPACT_MIGRATION_CONFIG.SIGNATURE_CELL).getDisplayValue().trim();
    if (sigVal === COMPACT_MIGRATION_CONFIG.SIGNATURE_TEXT) {
      skippedCount++;
      continue;
    }

    // 1. Snapshot existing status cells & calculated metrics before clearing
    const d5Cell = sheet.getRange('D5');
    const bloomStatusVal = d5Cell.getDisplayValue().trim() || 'Not in Bloom';
    const d5Bg = d5Cell.getBackground();
    const d5Font = d5Cell.getFontColor();

    const d10Cell = sheet.getRange('D10');
    const nextRepotVal = d10Cell.getValue();
    const d10Bg = d10Cell.getBackground();
    const d10Font = d10Cell.getFontColor();

    const restPeriodVal = sheet.getRange('B7').getDisplayValue().trim() || '—';
    const avgBloomVal = sheet.getRange('B8').getDisplayValue().trim() || '—';

    // 2. Extract all existing logs from the wide layout
    const existingLogs = extractLogsFromWideSheet_(sheet, tz);

    // 3. Apply the clean Compact A:N layout and write back all data
    applyCompactLayoutToSheet_(
      sheet,
      idStr,
      bloomStatusVal,
      nextRepotVal,
      restPeriodVal,
      avgBloomVal,
      existingLogs,
      driveMap[idStr] || null,
      tz,
      false,
      { d5Bg, d5Font, d10Bg, d10Font }
    );

    migratedCount++;
  }

  SpreadsheetApp.flush();
  const summary = `Batch ${startId}–${endId} Complete!\n\n• Migrated: ${migratedCount} sheets\n• Already Compact (Skipped): ${skippedCount} sheets`;
  Logger.log(summary);
  try {
    SpreadsheetApp.getUi().alert(summary);
  } catch (e) {}
}

/**
 * Builds an in-memory map of all specimen subfolders inside "Orchid Photos"
 * Keyed by numeric ID string (e.g., "24")
 */
function buildDrivePhotoIndex_(tz) {
  const index = {};
  try {
    const parentFolders = DriveApp.getFoldersByName(COMPACT_MIGRATION_CONFIG.PHOTOS_FOLDER_NAME);
    if (!parentFolders.hasNext()) return index;

    const parentFolder = parentFolders.next();
    const subFolders = parentFolder.getFolders();

    while (subFolders.hasNext()) {
      const folder = subFolders.next();
      const fName = folder.getName().trim();
      const match = fName.match(/^(\d+)(?:\s*-\s*|$)/);
      if (match) {
        const idKey = String(parseInt(match[1], 10));
        let photoCount = 0;
        let newestTime = 0;
        let latestInfo = 'No photos uploaded yet';

        const files = folder.getFiles();
        while (files.hasNext()) {
          const file = files.next();
          if (file.getMimeType().startsWith('image/')) {
            photoCount++;
            const updated = file.getLastUpdated().getTime();
            if (updated > newestTime) {
              newestTime = updated;
              const dateStr = Utilities.formatDate(file.getLastUpdated(), tz, 'MMM d, yyyy');
              latestInfo = `${file.getName()} (${dateStr})`;
            }
          }
        }

        index[idKey] = {
          folderName: fName,
          folderUrl: folder.getUrl(),
          photoCount: photoCount,
          latestInfo: latestInfo
        };
      }
    }
  } catch (e) {
    Logger.log('Drive index warning: ' + e.message);
  }
  return index;
}

/**
 * Extracts Bloom, Notes, Repotting, and Watering logs from the pre-migration wide layout
 */
function extractLogsFromWideSheet_(sheet, tz) {
  const logs = { notes: [], watering: [], repotting: [], bloom: [] };
  const maxRows = sheet.getLastRow();
  if (maxRows < 19) return logs;

  const formatDate = (val) => {
    if (!val) return '';
    if (val instanceof Date && !isNaN(val.getTime())) {
      return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
    }
    return String(val).trim();
  };

  const lastCol = sheet.getLastColumn();
  const headerRow17 = sheet.getRange(17, 1, 1, lastCol).getValues()[0];
  const headerRow18 = sheet.getRange(18, 1, 1, lastCol).getValues()[0];
  let colBloom = -1, colNotes = -1, colRepot = -1, colWater = -1;

  [headerRow17, headerRow18].forEach(hRow => {
    hRow.forEach((cellVal, idx) => {
      const txt = String(cellVal || '').toLowerCase();
      if (colBloom === -1 && txt.includes('bloom log')) colBloom = idx + 1;
      else if (colNotes === -1 && txt.includes('notes')) colNotes = idx + 1;
      else if (colRepot === -1 && txt.includes('repotting log')) colRepot = idx + 1;
      else if (colWater === -1 && txt.includes('watering log')) colWater = idx + 1;
    });
  });

  if (colBloom === -1) colBloom = 1;
  if (colNotes === -1) colNotes = 7;
  if (colRepot === -1) colRepot = 18;
  if (colWater === -1) colWater = 21;

  const fullGrid = sheet.getRange(19, 1, maxRows - 18, lastCol).getValues();

  fullGrid.forEach(row => {
    // 1. Bloom Log
    const bDate = row[colBloom - 1];
    const bStr = String(bDate || '').trim().toLowerCase();
    if (bDate && bStr !== '' && bStr !== 'in bloom' && bStr !== 'date') {
      logs.bloom.push({
        inBloom: formatDate(bDate),
        outBloom: formatDate(row[colBloom]),
        duration: row[colBloom + 1] ? String(row[colBloom + 1]).trim() : '',
        notes: row[colBloom + 2] ? String(row[colBloom + 2]).trim() : ''
      });
    }

    // 2. Notes
    const nDate = row[colNotes - 1];
    const nStr = String(nDate || '').trim().toLowerCase();
    if (nDate && nStr !== '' && nStr !== 'date') {
      logs.notes.push({
        date: formatDate(nDate),
        notes: row[colNotes + 1] ? String(row[colNotes + 1]).trim() : (row[colNotes] ? String(row[colNotes]).trim() : '')
      });
    }

    // 3. Repotting Log
    const repDate = row[colRepot - 1];
    const repStr = String(repDate || '').trim().toLowerCase();
    if (repDate && repStr !== '' && repStr !== 'date') {
      logs.repotting.push({
        date: formatDate(repDate),
        notes: row[colRepot] ? String(row[colRepot]).trim() : ''
      });
    }

    // 4. Watering Log
    let wDate = row[colWater - 1];
    let wMethodIdx = colWater;
    let wNotesIdx = colWater + 1;
    if (!wDate && row[colWater]) {
      wDate = row[colWater];
      wMethodIdx = colWater + 1;
      wNotesIdx = colWater + 2;
    }
    const wStr = String(wDate || '').trim().toLowerCase();
    if (wDate && wStr !== '' && wStr !== 'date') {
      logs.watering.push({
        date: formatDate(wDate),
        method: row[wMethodIdx] ? String(row[wMethodIdx]).trim() : 'Soak',
        notes: row[wNotesIdx] ? String(row[wNotesIdx]).trim() : ''
      });
    }
  });

  return logs;
}

/**
 * Formats a sheet into the Compact A:N layout and populates metadata & logs
 */
function applyCompactLayoutToSheet_(sheet, idStr, bloomStatusVal, nextRepotVal, restPeriodVal, avgBloomVal, logs, driveInfo, tz, isTemplate, styles) {
  // Unhide all columns first so resizing works cleanly
  const maxCols = sheet.getMaxColumns();
  const maxRows = sheet.getMaxRows();
  sheet.showColumns(1, maxCols);

  // Break merges, clear all old content/formats/notes, and remove floating drawings
  sheet.getRange(1, 1, maxRows, maxCols).breakApart();
  sheet.clear();
  sheet.getDrawings().forEach(d => d.remove());

  // Normalize row heights across the sheet (removes bloated photo row heights)
  sheet.setRowHeights(1, maxRows, 22);
  sheet.setRowHeight(1, 26);
  sheet.setRowHeight(10, 26);
  sheet.setRowHeight(18, 25);
  sheet.setRowHeight(19, 24);

  sheet.getRange('A1:N100').setFontFamily('Arial').setFontSize(10).setVerticalAlignment('middle');

  // Set Compact Column Widths (A through N)
  const colWidths = {
    1: 214, // A: In Bloom / Botanical & Care Labels
    2: 214, // B: Out of Bloom / Metadata Values
    3: 165, // C: Duration
    4: 180, // D: Bloom Notes / Status Anchors (D5, D10)
    5: 22,  // E: Gutter Spacer
    6: 175, // F: Notes Date / Summary Labels
    7: 300, // G: Observances / Summary Values
    8: 22,  // H: Gutter Spacer
    9: 115, // I: Repotting Date
    10: 210,// J: Repotting Notes / Media Card Labels
    11: 22, // K: Gutter Spacer
    12: 170,// L: Watering Date / Media Card Values
    13: 115,// M: Watering Method
    14: 350 // N: Watering Notes
  };
  Object.keys(colWidths).forEach(col => sheet.setColumnWidth(Number(col), colWidths[col]));

  // Enable text wrapping for Columns B and G
  sheet.getRange('B:B').setWrap(true);
  sheet.getRange('G:G').setWrap(true);

  // --- Botanical Info (A1:B8) ---
  sheet.getRange('A1:B1').merge()
    .setValue('🌿 Botanical Info')
    .setBackground('#1e293b').setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);

  sheet.getRange('A2:A8').setValues([
    ['Genus'],
    ['Species / Hybrid'],
    ['Alliance'],
    ['Orchid Name'],
    ['Native Range'],
    ['Rest Period Between Blooms'],
    ['Bloom Duration Average']
  ]).setFontWeight('bold').setFontColor('#334155').setBackground('#f8fafc');

  if (!isTemplate) {
    sheet.getRange('B2').setFormula(`=IFERROR(INDEX(Inventory!$C$2:$C, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B3').setFormula(`=IFERROR(INDEX(Inventory!$F$2:$F, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B4').setFormula(`=IFERROR(INDEX(Inventory!$G$2:$G, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B5').setFormula(`=IFERROR(INDEX(Inventory!$B$2:$B, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B6').setFormula(`=IFERROR(INDEX(Inventory!$H$2:$H, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
  }
  sheet.getRange('B7').setValue(restPeriodVal).setFontWeight('bold');
  sheet.getRange('B8').setValue(avgBloomVal).setFontWeight('bold');
  sheet.getRange('B2:B8').setBackground('#ffffff');

  // --- Care Profile (A10:B16) ---
  sheet.getRange('A10:B10').merge()
    .setValue('🪴 Care Profile')
    .setBackground('#1e293b').setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);

  sheet.getRange('A11:A16').setValues([
    ['Light Needs'],
    ['Watering Needs'],
    ['Humidity'],
    ['Pot type / Media'],
    ['Fertilizer Routine'],
    ['Repotting Schedule']
  ]).setFontWeight('bold').setFontColor('#334155').setBackground('#f8fafc');

  if (!isTemplate) {
    sheet.getRange('B11').setFormula(`=IFERROR(INDEX(Inventory!$N$2:$N, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B12').setFormula(`=IFERROR(INDEX(Inventory!$P$2:$P, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B13').setFormula(`=IFERROR(INDEX(Inventory!$Q$2:$Q, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B14').setFormula(`=IFERROR(INDEX(Inventory!$R$2:$R, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B15').setFormula(`=IFERROR(INDEX(Inventory!$S$2:$S, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
    sheet.getRange('B16').setFormula(`=IFERROR(INDEX(Inventory!$T$2:$T, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
  }
  sheet.getRange('B11:B16').setBackground('#ffffff');

  // --- Navigation & Preserved Script Anchors (Column D) ---
  sheet.getRange('D1').setValue('🧭 Navigation').setBackground('#1e293b').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('D2').setFormula('=HYPERLINK("#gid=0", "← Back to Inventory")').setFontColor('#2563eb').setFontWeight('bold');

  // Anchor D4:D5 -> Bloom Status
  sheet.getRange('D4').setValue('Bloom Status').setBackground('#f1f5f9').setFontWeight('bold').setHorizontalAlignment('center');
  const d5Cell = sheet.getRange('D5');
  d5Cell.setValue(bloomStatusVal).setFontWeight('bold').setHorizontalAlignment('center');
  if (styles && styles.d5Bg && styles.d5Bg !== '#ffffff') {
    d5Cell.setBackground(styles.d5Bg).setFontColor(styles.d5Font || '#000000');
  } else if (bloomStatusVal.toLowerCase().includes('in bloom') && !bloomStatusVal.toLowerCase().includes('not in bloom')) {
    d5Cell.setBackground('#dcfce7').setFontColor('#166534');
  } else {
    d5Cell.setBackground('#fca5a5').setFontColor('#ffffff');
  }

  // Anchor D9:D10 -> Next Repot Due
  sheet.getRange('D9').setValue('Next Repot Due').setBackground('#f1f5f9').setFontWeight('bold').setHorizontalAlignment('center');
  const d10Cell = sheet.getRange('D10');
  if (!isTemplate) {
    if (nextRepotVal) {
      d10Cell.setValue(nextRepotVal).setNumberFormat('MMMM d, yyyy');
    } else {
      d10Cell.setFormula(`=IFERROR(INDEX(Inventory!$U$2:$U, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`).setNumberFormat('MMMM d, yyyy');
    }
  }
  d10Cell.setFontWeight('bold').setHorizontalAlignment('center');
  if (styles && styles.d10Bg && styles.d10Bg !== '#ffffff') {
    d10Cell.setBackground(styles.d10Bg).setFontColor(styles.d10Font || '#ffffff');
  } else {
    d10Cell.setBackground('#10b981').setFontColor('#ffffff');
  }

  // --- Quick Specimen Summary Card (F1:G6) ---
  sheet.getRange('F1:G1').merge().setValue('📊 Quick Specimen Summary').setBackground('#1e293b').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('F2:F6').setValues([
    ['Specimen ID'],
    ['Acquisition Date'],
    ['Acquisition Cost'],
    ['Vendor Source'],
    ['Total Logged Waterings']
  ]).setFontWeight('bold').setFontColor('#334155').setBackground('#f8fafc');

  if (!isTemplate) {
    sheet.getRange('G2').setValue(`#${idStr}`).setFontWeight('bold');
    sheet.getRange('G3').setFormula(`=IFERROR(INDEX(Inventory!$I$2:$I, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`).setNumberFormat('MMMM d, yyyy');
    sheet.getRange('G4').setFormula(`=IFERROR(INDEX(Inventory!$A$2:$Z, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0), MATCH("Acquisition Cost ($)", Inventory!$A$1:$Z$1, 0)), "")`).setNumberFormat('$#,##0.00');
    sheet.getRange('G5').setFormula(`=IFERROR(INDEX(Inventory!$J$2:$J, MATCH("${idStr}", TEXT(Inventory!$A$2:$A, "0"), 0)), "")`);
  }
  sheet.getRange('G6').setFormula('=COUNTA(L20:L100)');
  sheet.getRange('G2:G6').setBackground('#ffffff');

  // --- Upper-Right Card: Specimen Photo Archive (J1:N5) ---
  sheet.getRange('J1:N1').merge().setValue(COMPACT_MIGRATION_CONFIG.SIGNATURE_TEXT).setBackground('#1e293b').setFontColor('#ffffff').setFontWeight('bold');
  sheet.getRange('J2:J5').setValues([
    ['Drive Folder Name'],
    ['Folder Access Link'],
    ['Archived Photos'],
    ['Latest Upload']
  ]).setFontWeight('bold').setFontColor('#334155').setBackground('#f8fafc');

  if (driveInfo && driveInfo.folderUrl) {
    sheet.getRange('K2:N2').merge().setValue(driveInfo.folderName).setBackground('#ffffff');
    sheet.getRange('K3:N3').merge()
      .setFormula(`=HYPERLINK("${driveInfo.folderUrl}", "📁 Open Drive Photo Folder ↗")`)
      .setFontColor('#2563eb').setFontWeight('bold').setBackground('#ffffff');
    sheet.getRange('K4:N4').merge().setValue(`${driveInfo.photoCount} ${driveInfo.photoCount === 1 ? 'photo' : 'photos'}`).setBackground('#ffffff');
    sheet.getRange('K5:N5').merge().setValue(driveInfo.latestInfo).setFontColor('#475569').setBackground('#ffffff');
  } else {
    sheet.getRange('K2:N2').merge().setValue(isTemplate ? '[Auto-linked on creation]' : `${idStr}`).setBackground('#ffffff');
    sheet.getRange('K3:N3').merge().setValue('Pending Drive sync').setFontColor('#64748b').setBackground('#ffffff');
    sheet.getRange('K4:N4').merge().setValue('0 photos').setBackground('#ffffff');
    sheet.getRange('K5:N5').merge().setValue('—').setFontColor('#475569').setBackground('#ffffff');
  }

  // --- Compact Horizontal Log Headers (Row 18 Banner, Row 19 Subheaders) ---
  sheet.getRange('A18:D18').merge().setValue('🌸 Bloom Log').setBackground('#e9d5ff').setFontColor('#581c87').setFontWeight('bold');
  sheet.getRange('A19:D19').setValues([['In Bloom', 'Out of Bloom', 'Duration (months)', 'Notes']])
    .setBackground('#9333ea').setFontColor('#ffffff').setFontWeight('bold');

  sheet.getRange('F18:G18').merge().setValue('✨ Notes').setBackground('#e2e8f0').setFontColor('#1e293b').setFontWeight('bold');
  sheet.getRange('F19:G19').setValues([['Date', 'Observances']])
    .setBackground('#475569').setFontColor('#ffffff').setFontWeight('bold');

  sheet.getRange('I18:J18').merge().setValue('🌱 Repotting Log').setBackground('#dcfce7').setFontColor('#14532d').setFontWeight('bold');
  sheet.getRange('I19:J19').setValues([['Date', 'Notes']])
    .setBackground('#16a34a').setFontColor('#ffffff').setFontWeight('bold');

  sheet.getRange('L18:N18').merge().setValue('💧 Watering Log').setBackground('#dbeafe').setFontColor('#1e3a8a').setFontWeight('bold');
  sheet.getRange('L19:N19').setValues([['Date', 'Method', 'Notes']])
    .setBackground('#2563eb').setFontColor('#ffffff').setFontWeight('bold');

  // --- Populate Migrated Log Rows Starting at Row 20 ---
  if (logs.bloom && logs.bloom.length) {
    const bRows = logs.bloom.map(b => [b.inBloom, b.outBloom, b.duration, b.notes]);
    sheet.getRange(20, 1, bRows.length, 4).setValues(bRows);
    sheet.getRange(20, 1, bRows.length, 2).setNumberFormat('MMMM d, yyyy');
  }

  if (logs.notes && logs.notes.length) {
    const nRows = logs.notes.map(n => [n.date, n.notes]);
    sheet.getRange(20, 6, nRows.length, 2).setValues(nRows);
    sheet.getRange(20, 6, nRows.length, 1).setNumberFormat('MMMM d, yyyy');
  }

  if (logs.repotting && logs.repotting.length) {
    const rRows = logs.repotting.map(r => [r.date, r.notes]);
    sheet.getRange(20, 9, rRows.length, 2).setValues(rRows);
    sheet.getRange(20, 9, rRows.length, 1).setNumberFormat('MMMM d, yyyy');
  }

  if (logs.watering && logs.watering.length) {
    const wRows = logs.watering.map(w => [w.date, w.method, w.notes]);
    sheet.getRange(20, 12, wRows.length, 3).setValues(wRows);
    sheet.getRange(20, 12, wRows.length, 1).setNumberFormat('MMMM d, yyyy');
  }

  // --- Card Borders, Alternating Zebra Striping, Freeze Panes & Hide Unused Columns ---
  sheet.getRange('A1:B8').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('A10:B16').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('D4:D5').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('D9:D10').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('F1:G6').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('J1:N5').setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

  const stripeEndRow = Math.max(60, sheet.getLastRow() + 10);
  for (let r = 20; r <= stripeEndRow; r++) {
    if (r % 2 === 1) {
      sheet.getRange(r, 1, 1, 4).setBackground('#faf5ff');
      sheet.getRange(r, 6, 1, 2).setBackground('#f8fafc');
      sheet.getRange(r, 9, 1, 2).setBackground('#f0fdf4');
      sheet.getRange(r, 12, 1, 3).setBackground('#eff6ff');
    }
  }

  sheet.setFrozenRows(19);

  if (maxCols > 14) {
    sheet.hideColumns(15, maxCols - 14);
  }
}
