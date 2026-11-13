/**
 * ==============================================================================
 * BULLETPROOF ALIGNMENT RUNNER
 * 1. Shifts Notes (F19:O35) UP to start at Row 18.
 * 2. Unmerges all merged banners in rows 36+ (Cols A-Q).
 * 3. Clears legacy stacked content from row 36 down cleanly.
 * ==============================================================================
 */
function alignNotesAndWipeStacked() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;

  let count = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    const maxRows = sheet.getMaxRows();

    // -------------------------------------------------------------------------
    // 1. SHIFT NOTES TABLE (F:O) UP TO ROW 18
    // -------------------------------------------------------------------------
    const valF19 = sheet.getRange("F19").getDisplayValue().toLowerCase().trim();
    const valF18 = sheet.getRange("F18").getDisplayValue().toLowerCase().trim();

    if (valF19.includes("notes") && !valF18.includes("notes")) {
      const sourceRange = sheet.getRange(19, 6, 17, 10);
      const targetRange = sheet.getRange(18, 6, 17, 10);
      sourceRange.moveTo(targetRange);

      // Clean up vacated row 35 in cols F:O
      sheet.getRange(35, 6, 1, 10).clear({contentsOnly: false, skipFilteredRows: false});
    }

    // -------------------------------------------------------------------------
    // 2. SAFE MERGE DISSOLUTION (Rows 36+ in Columns A through Q)
    // -------------------------------------------------------------------------
    if (maxRows >= 36) {
      // getMergedRanges() is called on the data range of the sheet
      const allMerges = sheet.getDataRange().getMergedRanges();
      
      allMerges.forEach(mergedRange => {
        const topRow = mergedRange.getRow();
        const leftCol = mergedRange.getColumn();

        // If this merged banner sits in rows 36+ and starts before Column R (Col 18)
        if (topRow >= 36 && leftCol < 18) {
          mergedRange.breakApart();
        }
      });

      // -----------------------------------------------------------------------
      // 3. WIPE LEGACY STACKED REGION (A36:Q)
      // -----------------------------------------------------------------------
      const rowsToPurge = maxRows - 35;
      const legacyArea = sheet.getRange(36, 1, rowsToPurge, 17); // Columns A through Q

      legacyArea.clearContent();
      legacyArea.clearFormat();
      legacyArea.clearNote();
      legacyArea.removeCheckboxes();
    }

    count++;
  });

  SpreadsheetApp.flush();
  SpreadsheetApp.getActiveSpreadsheet().toast(
    `Notes aligned and stacked rows purged across ${count} sheets!`,
    "Complete",
    5
  );
  console.log(`Successfully completed alignment and cleanup across ${count} sheets.`);
}