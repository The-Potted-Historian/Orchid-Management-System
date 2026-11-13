/**
 * -----------------------------------------------------------------------------
 * ORCHID MANAGEMENT SYSTEM - BLOOM UTILITIES (BloomUtilities.gs)
 * -----------------------------------------------------------------------------
 * Version: 2.0.0 (Consolidated)
 * Handles:
 * 1. Cell D5 iconography and background status styling (🌸, 🌱, 🌼, ⬜).
 * 2. Automatic bloom duration calculation with UTC normalization (Col C).
 * 3. Batch duration audits across all active orchid sheets.
 * -----------------------------------------------------------------------------
 */

/**
 * Updates cell D5 on a specific orchid sheet with icons, text colors, and background colors.
 */
function applyBloomStatusFormatting(sheet) {
  const cell = sheet.getRange("D5");
  let val = cell.getValue().toString().trim();

  let cleanStatus = val.replace(/^[^a-zA-Z0-9]+/, "").trim();
  const statusLower = cleanStatus.toLowerCase();

  let icon = "⬜"; 
  let bgColor = "#fca5a5"; 
  let fontColor = "#ffffff"; 

  if (statusLower.includes("not in bloom")) {
    icon = "⬜"; 
    bgColor = "#fca5a5"; 
    fontColor = "#ffffff";
  } else if (statusLower.includes("in spike") || statusLower.includes("spiking")) {
    icon = "🌱"; 
    bgColor = "#bbf7d0"; 
    fontColor = "#065f46";
  } else if (statusLower.includes("in bud")) {
    icon = "🌼"; 
    bgColor = "#e9d5ff"; 
    fontColor = "#581c87";
  } else if (statusLower.includes("in bloom")) {
    icon = "🌸"; 
    bgColor = "#10b981"; 
    fontColor = "#ffffff";
  }

  cell.setBackground(bgColor);
  cell.setFontColor(fontColor);
  cell.setFontWeight("bold");
  cell.setHorizontalAlignment("center");
  
  const newString = `${icon} ${cleanStatus}`;
  if (val !== newString) {
    cell.setValue(newString);
  }
}

/**
 * Batch utility to refresh formatting across every orchid in the collection.
 */
function refreshAllBloomStatusFormatting() {
  const ss = SpreadsheetApp.openById(MASTER_ID);
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  
  sheets.forEach(sheet => {
    const name = sheet.getName().trim();
    if (idPattern.test(name)) {
      applyBloomStatusFormatting(sheet);
    }
  });
}

/**
 * Recalculates and populates bloom durations for a SINGLE Orchid ID sheet.
 * Reads rows 20 to 35 for "In Bloom" (Col A) and "Out of Bloom" (Col B).
 */
function updateSheetBloomDurations(sheet) {
  if (!sheet) return 0;

  const startRow = 20;
  const numRows = 16; 
  const range = sheet.getRange(startRow, 1, numRows, 2);
  const values = range.getValues();
  const displayValues = range.getDisplayValues();

  let updatedCount = 0;

  for (let i = 0; i < values.length; i++) {
    const targetRow = startRow + i;
    const startDateVal = values[i][0];
    const endDateVal = values[i][1];

    const startStr = String(displayValues[i][0]).replace(/\u00A0/g, ' ').trim();
    const endStr = String(displayValues[i][1]).replace(/\u00A0/g, ' ').trim();

    const durationText = calculateDurationString_(startDateVal, endDateVal, startStr, endStr);

    const cCell = sheet.getRange(targetRow, 3);
    const currentCText = cCell.getDisplayValue().trim();

    if (currentCText !== durationText) {
      cCell.setValue(durationText);
      cCell.setHorizontalAlignment("center");
      updatedCount++;
    }
  }

  return updatedCount;
}

/**
 * MASTER BATCH RUNNER: Scans ALL Orchid ID sheets and updates Column C bloom durations.
 */
function updateAllBloomDurations() {
  const ss = SpreadsheetApp.openById(MASTER_ID);
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  let totalRowsUpdated = 0;
  let processedSheets = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (idPattern.test(sheetName)) {
      const updatedOnSheet = updateSheetBloomDurations(sheet);
      if (updatedOnSheet > 0) totalRowsUpdated += updatedOnSheet;
      processedSheets++;
    }
  });

  const msg = `Bloom Duration Sync Complete!\nAudited ${processedSheets} ID sheets. Updated ${totalRowsUpdated} records in Column C.`;
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log(msg);
  }
}

/**
 * UTC-safe duration computer to eliminate midnight date drift.
 */
function calculateDurationString_(startDateVal, endDateVal, startStr = "", endStr = "") {
  const invalidTokens = ['', '-', '—', 'null', 'unknown'];
  const sStr = (startStr || String(startDateVal || '')).toLowerCase().trim();
  const eStr = (endStr || String(endDateVal || '')).toLowerCase().trim();

  if (invalidTokens.includes(sStr) || invalidTokens.includes(eStr)) return "";

  let d1 = parseToUtcDate_(startDateVal, startStr);
  let d2 = parseToUtcDate_(endDateVal, endStr);

  if (!d1 || !d2 || d2 < d1) return "";

  let years = d2.getUTCFullYear() - d1.getUTCFullYear();
  let months = d2.getUTCMonth() - d1.getUTCMonth();
  let days = d2.getUTCDate() - d1.getUTCDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0)).getUTCDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalMonths = (years * 12) + months;
  const parts = [];

  if (totalMonths > 0) parts.push(totalMonths + (totalMonths === 1 ? " month" : " months"));
  if (days > 0) parts.push(days + (days === 1 ? " day" : " days"));

  return parts.length > 0 ? parts.join(" ") : "0 days";
}

function parseToUtcDate_(dateVal, dateStr) {
  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
    return new Date(Date.UTC(dateVal.getFullYear(), dateVal.getMonth(), dateVal.getDate()));
  }
  const parsed = Date.parse(dateStr);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return null;
}