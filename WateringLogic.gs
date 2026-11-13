/**
 * -----------------------------------------------------------------------------
 * ORCHID MANAGEMENT SYSTEM - WATERING LOGIC (WateringLogic.gs)
 * -----------------------------------------------------------------------------
 * Version: 3.1.0
 * Features: Modeless UI, Multi-Range List Support, Compact Care Log (Cols L:N, Row 20+).
 * -----------------------------------------------------------------------------
 */

/**
 * Opens the HTML dialog as MODELESS.
 * Allows interaction with the spreadsheet (scrolling/selecting) while open.
 */
function showWateringModal() {
  const html = HtmlService.createHtmlOutputFromFile('WateringDialog')
      .setWidth(360)
      .setHeight(420);
  
  SpreadsheetApp.getUi().showModelessDialog(html, 'Log Bulk Watering');
}

/**
 * Helper: Pulls every selected row, even non-adjacent ones (e.g., 38, 47, 51).
 */
function getCurrentRangeString() {
  const selection = SpreadsheetApp.getActiveRangeList();
  if (!selection) return "";
  
  let rows = [];
  selection.getRanges().forEach(range => {
    const start = range.getRow();
    const end = range.getLastRow();
    for (let r = start; r <= end; r++) {
      if (r >= 3) rows.push(r); // Skip headers
    }
  });
  
  // Sort numerically and remove duplicates
  return [...new Set(rows)].sort((a, b) => a - b).join(", ");
}

/**
 * Main Bridge: Processes the range string and updates all relevant sheets.
 */
function processBulkWatering(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Maintenance Log");
  const now = new Date();
  
  if (!sheet) throw new Error("Maintenance Log sheet not found.");

  // 1. Parse the input (Handles "38, 47" or "38:40, 55")
  let rows = [];
  const parts = data.range.split(/[\s,]+/);
  
  parts.forEach(part => {
    if (part.includes(':')) {
      const bounds = part.split(':');
      const start = parseInt(bounds[0]);
      const end = parseInt(bounds[1]);
      for (let r = start; r <= end; r++) { if (!isNaN(r)) rows.push(r); }
    } else {
      const r = parseInt(part);
      if (!isNaN(r)) rows.push(r);
    }
  });

  // 2. Filter for unique rows and skip headers
  rows = [...new Set(rows)].filter(r => r >= 3);
  if (rows.length === 0) throw new Error("No valid rows selected.");

  // 3. Update the sheets
  rows.forEach(currentRow => {
    const orchidID = sheet.getRange(currentRow, 1).getValue(); // Col A
    
    // Update Main Maintenance Log
    sheet.getRange(currentRow, 3).setValue(data.method); // Col C
    sheet.getRange(currentRow, 4).setValue(now);         // Col D
    sheet.getRange(currentRow, 5).setValue(data.notes);  // Col E

    // Direct Transcription to individual Orchid ID Sheet (Cols L:N, starting Row 20)
    if (orchidID) {
      const orchidSheet = ss.getSheetByName(String(orchidID).trim());
      if (orchidSheet) {
        let targetRow = orchidSheet.getRange("L100").getNextDataCell(SpreadsheetApp.Direction.UP).getRow() + 1;
        if (targetRow < 20) targetRow = 20;

        orchidSheet.getRange(targetRow, 12).setValue(now);              // Col L: Date
        orchidSheet.getRange(targetRow, 13).setValue(data.method);      // Col M: Method
        orchidSheet.getRange(targetRow, 14).setValue(data.notes || ""); // Col N: Notes
      }
    }
  });

  return "Success! Updated " + rows.length + " orchid(s).";
}

/**
 * Appends standard fertilizer notes to the latest watering entry (Cols L:N, Row 20+).
 */
function appendFertilizerNotes() {
  const ss = SpreadsheetApp.openById(MASTER_ID);
  const sheets = ss.getSheets();
  const idPattern = /^\d+(-\d+)?$/;
  
  const noteContent = "50/50 well water + city water + fertilizer";
  let updateCount = 0;

  sheets.forEach(sheet => {
    const sheetName = sheet.getName().trim();
    if (!idPattern.test(sheetName)) return;

    const lastRow = sheet.getLastRow();
    if (lastRow < 20) return; 

    // Column L is Col 12, starting at Row 20
    const columnL = sheet.getRange(20, 12, lastRow - 19, 1).getValues();
    let actualLastRow = 0;
    
    for (let i = columnL.length - 1; i >= 0; i--) {
      if (columnL[i][0] !== "" && columnL[i][0] !== null) {
        actualLastRow = i + 20;
        break;
      }
    }

    if (actualLastRow > 0) {
      const cell = sheet.getRange(actualLastRow, 14); // Col N (Notes)
      const existingNote = String(cell.getValue());
      
      if (existingNote.includes(noteContent)) return; 
      
      const newNote = (existingNote && existingNote !== "") 
                      ? `${existingNote}; ${noteContent}` 
                      : noteContent;
      
      cell.setValue(newNote);
      updateCount++;
    }
  });
  
  try {
    SpreadsheetApp.getUi().alert(`Success: Fertilizer notes added to ${updateCount} orchid logs.`);
  } catch (e) {
    console.log(`Success: Fertilizer notes added to ${updateCount} orchid logs.`);
  }
}