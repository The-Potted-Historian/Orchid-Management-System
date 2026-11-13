/**
 * ==============================================================================
 * MODULE NAME : MigrateLayout.gs (Merge-Safe Version)
 * DESCRIPTION : Unstacks Repotting & Watering tables horizontally to Cols R:S and U:W.
 * ==============================================================================
 */

function migrateAllOrchidSheetsToHorizontal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;

  let processedCount = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    console.log(`Processing Orchid Sheet: ${sheetName}...`);

    // 1. Ensure the sheet has at least 25 columns (A through Y)
    const currentCols = sheet.getMaxColumns();
    if (currentCols < 25) {
      sheet.insertColumnsAfter(currentCols, 25 - currentCols);
    }

    // 2. Build headers in R18:S19 and U18:W19 first
    buildRepottingHeaders(sheet);
    buildWateringHeaders(sheet);

    // 3. Scan Column A for old stacked tables
    const maxRows = Math.min(sheet.getMaxRows(), 120);
    const colAValues = sheet.getRange(1, 1, maxRows, 1).getDisplayValues();
    
    let repotRow = -1;
    let waterRow = -1;

    for (let r = 0; r < colAValues.length; r++) {
      const val = colAValues[r][0].toLowerCase().trim();
      if (val.includes('repotting log')) repotRow = r + 1;
      if (val.includes('watering log')) waterRow = r + 1;
    }

    // -------------------------------------------------------------------------
    // 4. MIGRATE REPOTTING LOG -> Columns R:S (Cols 18-19), Starting at Row 20
    // -------------------------------------------------------------------------
    if (repotRow !== -1) {
      const maxSearchRow = (waterRow !== -1 && waterRow > repotRow) ? (waterRow - 1) : Math.min(sheet.getMaxRows(), repotRow + 30);
      let repotDataEnd = repotRow + 1;

      for (let r = repotRow + 2; r <= maxSearchRow; r++) {
        if (sheet.getRange(r, 1).getValue() !== "") {
          repotDataEnd = r;
        }
      }

      const numDataRows = repotDataEnd - (repotRow + 1);
      if (numDataRows > 0) {
        const sourceData = sheet.getRange(repotRow + 2, 1, numDataRows, 2).getValues();
        sheet.getRange(20, 18, numDataRows, 2).setValues(sourceData);
      }

      // Safe clean: Clear across columns A:D (Cols 1-4) to cover full width of old banner
      sheet.getRange(repotRow, 1, repotDataEnd - repotRow + 1, 4).clear({
        contentsOnly: false,
        skipFilteredRows: false
      });
    }

    // -------------------------------------------------------------------------
    // 5. MIGRATE WATERING LOG -> Columns U:W (Cols 21-23), Starting at Row 20
    // -------------------------------------------------------------------------
    if (waterRow !== -1) {
      const endLimit = Math.min(sheet.getMaxRows(), waterRow + 60);
      let waterDataEnd = waterRow + 1;

      for (let r = waterRow + 2; r <= endLimit; r++) {
        if (sheet.getRange(r, 1).getValue() !== "") {
          waterDataEnd = r;
        }
      }

      const numWaterRows = waterDataEnd - (waterRow + 1);
      if (numWaterRows > 0) {
        const sourceWaterData = sheet.getRange(waterRow + 2, 1, numWaterRows, 3).getValues();
        sheet.getRange(20, 21, numWaterRows, 3).setValues(sourceWaterData);
      }

      // Safe clean: Clear across columns A:D (Cols 1-4) to cover full width of old banner
      sheet.getRange(waterRow, 1, waterDataEnd - waterRow + 1, 4).clear({
        contentsOnly: false,
        skipFilteredRows: false
      });
    }

    processedCount++;
  });

  SpreadsheetApp.getActiveSpreadsheet().toast(
    `Successfully migrated ${processedCount} orchid sheets!`,
    "Migration Complete",
    6
  );
  console.log(`Finished migrating ${processedCount} sheets.`);
}

function buildRepottingHeaders(sheet) {
  const titleCell = sheet.getRange("R18:S18");
  // Cleanly merge title
  if (!titleCell.isPartOfMerge()) {
    titleCell.merge();
  }
  titleCell.setValue("🪴 Repotting Log")
           .setFontWeight("bold")
           .setBackground("#137356")
           .setFontColor("#FFFFFF")
           .setHorizontalAlignment("center");

  const subHeaders = sheet.getRange("R19:S19");
  subHeaders.setValues([["Date", "Notes"]])
            .setFontWeight("bold")
            .setBackground("#1AA27C")
            .setFontColor("#FFFFFF")
            .setHorizontalAlignment("center");
}

function buildWateringHeaders(sheet) {
  const titleCell = sheet.getRange("U18:W18");
  // Cleanly merge title
  if (!titleCell.isPartOfMerge()) {
    titleCell.merge();
  }
  titleCell.setValue("💧 Watering Log")
           .setFontWeight("bold")
           .setBackground("#2A6DB2")
           .setFontColor("#FFFFFF")
           .setHorizontalAlignment("center");

  const subHeaders = sheet.getRange("U19:W19");
  subHeaders.setValues([["Date", "Method", "Notes"]])
            .setFontWeight("bold")
            .setBackground("#3D8BDB")
            .setFontColor("#FFFFFF")
            .setHorizontalAlignment("center");
}