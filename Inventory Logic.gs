/**
 * -----------------------------------------------------------------------------
 * ORCHID INVENTORY - PROVISIONING & DATA INTEGRITY (InventoryLogic.gs)
 * -----------------------------------------------------------------------------
 * Updated: 2026-05-10
 * Purpose: Manages two-stage orchid entry and database synchronization.
 * -----------------------------------------------------------------------------
 */

/**
 * 🌸 STAGE 1: PROVISION NEW ROW
 * Identifies a row to reuse (hidden) or the next available empty row.
 * Auto-assigns the lowest available numeric ID to fill ID gaps in sequence.
 */
function provisionNewOrchid() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const inv = ss.getSheetByName(INVENTORY_SHEET);
  const ui = SpreadsheetApp.getUi();
  
  if (!inv) {
    ui.alert("Error: 'Inventory' sheet not found.");
    return;
  }

  const lastRow = inv.getLastRow();
  let targetRow = -1;

  // 1. Check for hidden rows to recycle
  for (let i = 2; i <= lastRow; i++) {
    if (inv.isRowHiddenByUser(i)) {
      targetRow = i;
      break;
    }
  }

  // 2. Find lowest available numeric ID (filling gaps in sequence)
  const data = inv.getDataRange().getValues();
  const activeIDs = new Set();
  for (let i = 1; i < data.length; i++) {
    const rowNum = i + 1;
    if (inv.isRowHiddenByUser(rowNum)) continue;

    const idVal = data[i][0]; // Column A: ID
    if (idVal !== "" && idVal !== null && !isNaN(idVal)) {
      activeIDs.add(parseInt(idVal, 10));
    }
  }

  let nextAvailableID = 1;
  while (activeIDs.has(nextAvailableID)) {
    nextAvailableID++;
  }

  // 3. Navigation, ID auto-population, and User Notification
  if (targetRow !== -1) {
    inv.showRows(targetRow);
    inv.getRange(targetRow, 1).setValue(nextAvailableID);
    inv.getRange(targetRow, 2).activate(); 
    ui.alert(`Recycled row ${targetRow} restored and auto-assigned ID ${nextAvailableID}.\n\nPlease fill out the botanical data (Columns B through V) and then run 'Finalize'.`);
  } else {
    targetRow = lastRow + 1;
    inv.getRange(targetRow, 1).setValue(nextAvailableID);
    inv.getRange(targetRow, 2).activate();
    ui.alert(`Moving to next empty row: ${targetRow} with auto-assigned ID ${nextAvailableID}.\n\nPlease fill out details and then run 'Finalize'.`);
  }
}

/**
 * =============================================================================
 * ORCHID INVENTORY - STAGE 2: FINALIZE & LINK LEDGER (InventoryLogic.gs)
 * =============================================================================
 * Purpose: Creates the individual specimen sheet from Template, links Column A,
 *          and updates Next Repot Due without calling setNumberFormat() on
 *          typed Google Sheets Table columns.
 * =============================================================================
 */
function finalizeNewOrchid() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone();
  const inv = ss.getSheetByName(INVENTORY_SHEET);
  const template = ss.getSheetByName(TEMPLATE_SHEET);
  const maintenanceLog = ss.getSheetByName("Maintenance Log");
  const ui = SpreadsheetApp.getUi();

  const activeRow = inv.getActiveCell().getRow();

  // ---------------------------------------------------------------------------
  // SECTION 1: READ ACTIVE INVENTORY ROW (Columns A through V)
  // ---------------------------------------------------------------------------
  const data = inv.getRange(activeRow, 1, 1, 22).getValues()[0];
  const orchidId = data[0];   // Col A: ID #
  const orchidName = data[1]; // Col B: Orchid Name

  if (!orchidId || orchidId === "") {
    ui.alert("Critical Error: No ID found in Column A. This is required for sheet generation.");
    return;
  }

  if (ss.getSheetByName(String(orchidId))) {
    ui.alert(`Error: A sheet for ID ${orchidId} already exists.`);
    return;
  }

  // ---------------------------------------------------------------------------
  // SECTION 2: PROVISION INDIVIDUAL SPECIMEN TAB FROM TEMPLATE
  // ---------------------------------------------------------------------------
  const newSheet = template.copyTo(ss).setName(String(orchidId));
  newSheet.showSheet();

  // Calculate initial repot due date (Acquisition Date + upper end of Repot Every)
  const acqRaw = data[ACQ_COL];
  const freqRaw = data[FREQ_COL];
  let acqDate = null;

  if (acqRaw instanceof Date && !isNaN(acqRaw.getTime())) {
    acqDate = acqRaw;
  } else if (acqRaw) {
    const parsed = new Date(acqRaw);
    if (!isNaN(parsed.getTime())) acqDate = parsed;
  }

  const freqMonths = (typeof parseFrequencyToMonths === 'function' ? parseFrequencyToMonths(freqRaw) : null) || 12;
  let nextRepotDate = null;

  if (acqDate) {
    nextRepotDate = new Date(acqDate);
    nextRepotDate.setMonth(nextRepotDate.getMonth() + freqMonths);

    // Write value ONLY — do not call setNumberFormat() on a typed Table column
    inv.getRange(activeRow, NEXT_COL + 1).setValue(nextRepotDate);
  } else if (data[NEXT_COL]) {
    const parsed = new Date(data[NEXT_COL]);
    if (!isNaN(parsed.getTime())) nextRepotDate = parsed;
  }

  // ---------------------------------------------------------------------------
  // SECTION 3: MAP BOTANICAL & CARE DATA TO INDIVIDUAL LEDGER
  // ---------------------------------------------------------------------------
  newSheet.getRange("B2").setValue(data[2]);  // Genus (Col C)
  newSheet.getRange("B3").setValue(data[5]);  // Species / Hybrid (Col F)
  newSheet.getRange("B4").setValue(data[6]);  // Alliance (Col G)
  newSheet.getRange("B5").setValue(data[1]);  // Orchid Name (Col B)
  newSheet.getRange("B6").setValue(data[7]);  // Native Range (Col H)
  newSheet.getRange("D5").setValue(data[10]); // Bloom Status (Col K)

  if (nextRepotDate) {
    ["D10", "D7"].forEach(cellRef => {
      const cell = newSheet.getRange(cellRef);
      cell.setValue(nextRepotDate);
      cell.setNumberFormat('MMMM d, yyyy');
      cell.setHorizontalAlignment("center");
    });
  } else {
    newSheet.getRange("D10").setValue(data[20]);
    newSheet.getRange("D7").setValue(data[20]);
  }

  newSheet.getRange("B11").setValue(data[14]); // Light Needs (Col O)
  newSheet.getRange("B12").setValue(data[16]); // Watering Needs (Col Q)
  newSheet.getRange("B13").setValue(data[17]); // Humidity (Col R)
  newSheet.getRange("B14").setValue(data[18]); // Potting Media (Col S)
  newSheet.getRange("B15").setValue(data[19]); // Fertilizer Routine (Col T)
  newSheet.getRange("B16").setValue(data[20]); // Repotting Schedule (Col U)

  // ---------------------------------------------------------------------------
  // SECTION 4: LINK INVENTORY ID (COL A) & UPDATE MAINTENANCE LOG
  // ---------------------------------------------------------------------------
  const sheetId = newSheet.getSheetId();
  const gidLink = `#gid=${sheetId}`;
  inv.getRange(activeRow, 1).setFormula(`=HYPERLINK("${gidLink}","${orchidId}")`);

  if (maintenanceLog) {
    const nextLogRow = maintenanceLog.getLastRow() + 1;
    maintenanceLog.getRange(nextLogRow, 1).setValue(orchidId);
    maintenanceLog.getRange(nextLogRow, 2).setValue(orchidName).setFontStyle("italic");

    if (nextRepotDate) {
      // Omit setNumberFormat() here as well in case Maintenance Log is a Table
      maintenanceLog.getRange(nextLogRow, 7).setValue(nextRepotDate);
    }
  }

  ui.alert(`Success! Ledger and Maintenance Log entry created for ${orchidName} (ID: ${orchidId}).`);
}

/**
 * 🏥 SYSTEM HEALTH CHECK
 * Verifies ID synchronization, missing ledger sheets, and formatting.
 */
function runSystemHealthCheck() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const inv = ss.getSheetByName(INVENTORY_SHEET);
  const log = [];

  if (!inv) return;

  const data = inv.getDataRange().getValues();
  const seenIDs = new Set();

  for (let i = 1; i < data.length; i++) {
    const row = i + 1;
    const id = data[i][0]; // Column A: ID
    const name = data[i][1]; // Column B: Name
    
    if (inv.isRowHiddenByUser(row)) continue;
    if (!id || !name) continue;

    if (seenIDs.has(id)) {
      log.push(`Row ${row}: Duplicate ID ${id}`);
    } else {
      seenIDs.add(id);
    }

    const sheet = ss.getSheetByName(String(id));
    if (!sheet) {
      log.push(`ID ${id}: Missing individual sheet`);
    } else if (sheet.isSheetHidden()) {
      log.push(`ID ${id}: Sheet is hidden but orchid is active`);
    }

    const freqRaw = data[i][FREQ_COL];
    if (freqRaw && !parseFrequencyToMonths(freqRaw)) {
      log.push(`ID ${id}: Invalid frequency format "${freqRaw}"`);
    }
  }

  const ui = SpreadsheetApp.getUi();
  if (log.length === 0) {
    ui.alert("✅ System Health Check: Database is synchronized!");
  } else {
    ui.alert("⚠️ Issues Found:\n\n" + log.join("\n"));
  }
}
