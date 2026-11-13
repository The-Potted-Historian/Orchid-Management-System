/**
 * ==============================================================================
 * MODULE NAME : ClearLegacyStackedRows.gs
 * DESCRIPTION : Clears out all legacy stacked rows (Row 36 down to the bottom)
 *               across columns A through P on numbered orchid sheets.
 *               Preserves the new horizontal Care Logs in columns R:W.
 * ==============================================================================
 */

function clearLegacyStackedRowsAcrossOrchids() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;

  let clearedCount = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    const maxRows = sheet.getMaxRows();
    const startRow = 36;

    // Only process if the sheet actually extends to row 36 or beyond
    if (maxRows >= startRow) {
      const numRowsToClear = maxRows - startRow + 1;
      
      // Target Columns A through P (Cols 1 through 16).
      // Leaves Column Q (spacer) and Columns R through W (Care Logs) completely untouched.
      const legacyRange = sheet.getRange(startRow, 1, numRowsToClear, 16);

      // Unmerge any leftover legacy header banners and wipe content, formats, and borders
      legacyRange.breakApart()
                 .clearContent()
                 .clearFormat()
                 .clearNote();

      clearedCount++;
    }
  });

  SpreadsheetApp.getActiveSpreadsheet().toast(
    `Successfully cleaned rows 36+ across ${clearedCount} orchid sheets!`,
    "Cleanup Complete",
    6
  );
  console.log(`Cleaned legacy stacked rows across ${clearedCount} orchid sheets.`);
}