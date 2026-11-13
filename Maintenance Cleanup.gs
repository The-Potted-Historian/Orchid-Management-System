/**
 * -----------------------------------------------------------------------------
 * ORCHID MANAGEMENT SYSTEM - MAINTENANCE CLEANUP (MaintenanceCleanup.gs)
 * -----------------------------------------------------------------------------
 * Administrative cleanup suite for ledgers and bloom statuses.
 * -----------------------------------------------------------------------------
 */

/**
 * Deduplicates watering entries in the horizontal layout (Columns U:W, Row 20+).
 * Shifts cells up safely so notes and repotting rows are untouched.
 */
function cleanDuplicateOrchidEntriesByDate() {
  const ss = SpreadsheetApp.openById(MASTER_ID);
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  let totalDeleted = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    const startRow = 20;
    const maxRows = sheet.getMaxRows();
    const numRowsToCheck = maxRows - startRow + 1;
    if (numRowsToCheck < 2) return;

    const range = sheet.getRange(startRow, 12, numRowsToCheck, 3);
    const displayValues = range.getDisplayValues();

    let lastPopulatedIdx = -1;
    for (let i = displayValues.length - 1; i >= 0; i--) {
      if (displayValues[i][0] !== "") {
        lastPopulatedIdx = i;
        break;
      }
    }

    if (lastPopulatedIdx < 1) return;

    for (let i = lastPopulatedIdx; i > 0; i--) {
      const currentRow = displayValues[i];
      const previousRow = displayValues[i - 1];

      const dateMatch = currentRow[0] === previousRow[0];
      const methodMatch = currentRow[1] === previousRow[1];

      if (dateMatch && methodMatch && currentRow[0] !== "") {
        const rowToDelete = startRow + i;
        sheet.getRange(rowToDelete, 12, 1, 3).deleteCells(SpreadsheetApp.Dimension.ROWS);
        totalDeleted++;
      }
    }
  });

  try {
    SpreadsheetApp.getUi().alert(`Cleanup Complete: Removed ${totalDeleted} duplicate watering entries.`);
  } catch (e) {
    console.log(`Cleanup Complete: Removed ${totalDeleted} duplicate watering entries.`);
  }
}

/**
 * Evaluates Bloom Log rows (A20:B33) for active cycles.
 * If no open cycle exists, resets D5 to "⬜ Not in Bloom".
 */
function forceCleanupBloomStatuses() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  let corrected = [];

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    const logValues = sheet.getRange("A20:B33").getValues();
    let hasActiveBloom = false;

    for (let i = 0; i < logValues.length; i++) {
      const startVal = String(logValues[i][0]).trim();
      const endVal = String(logValues[i][1]).trim();
      
      const hasStart = startVal !== "" && startVal !== "null" && startVal !== "-";
      const isClosed = endVal !== "" && endVal !== "null";

      if (hasStart && !isClosed) {
        hasActiveBloom = true;
        break;
      }
    }

    if (!hasActiveBloom) {
      const d5Cell = sheet.getRange("D5");
      d5Cell.setBackground("#fca5a5");
      d5Cell.setFontColor("#ffffff");
      d5Cell.setFontWeight("bold");
      d5Cell.setHorizontalAlignment("center");
      d5Cell.setValue("⬜ Not in Bloom");
      corrected.push(sheetName);
    }
  });

  const msg = `Force cleanup finished. Reset status to 'Not in Bloom' on Orchid IDs: ${corrected.join(", ")}`;
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    console.log(msg);
  }
}