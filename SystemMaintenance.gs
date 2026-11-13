/**
 * -----------------------------------------------------------------------------
 * ORCHID INVENTORY - DRIVE ARCHIVE CLEANUP (SystemMaintenance.gs)
 * -----------------------------------------------------------------------------
 * Purpose: Deletes archived Govee CSV files from Google Drive that are 
 * older than 60 days to prevent folder clutter.
 * -----------------------------------------------------------------------------
 */

function cleanupGoveeArchiveFolder() {
  // Pulls the Folder ID from Globals.gs
  const archiveFolder = DriveApp.getFolderById(GOVEE_ARCHIVE_FOLDER_ID);
  const files = archiveFolder.getFiles();
  
  // Set the cutoff for 60 days ago
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 60);
  
  let deletedCount = 0;

  while (files.hasNext()) {
    const file = files.next();
    
    /**
     * TRASH LOGIC:
     * If the file was created before the cutoff date, move it to the trash.
     * We use setTrashed(true) rather than permanent deletion to allow for
     * manual recovery if a sync error is discovered later.
     */
    if (file.getDateCreated() < cutoffDate) {
      file.setTrashed(true); 
      deletedCount++;
    }
  }

  // Logs the result to the Apps Script Execution Log
  console.log(`Maintenance Complete: ${deletedCount} old Govee CSVs moved to Trash.`);
}

/**
 * ============================================================================
 * SYNC GOOGLE DRIVE PHOTO STATS TO INDIVIDUAL ID SHEETS (Card J1:N5)
 * ============================================================================
 * Scans the "Orchid Photos" subfolders in Drive and updates cells K2:N5
 * (Drive Folder Name, Folder Access Link, Archived Photos count, Latest Upload)
 * across all matching numbered ID tabs in the workbook.
 * ============================================================================
 */
function syncAllSpecimenPhotoCards() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone();
  const driveMap = buildDrivePhotoIndex_(tz); // Uses the single-pass Drive indexer
  const sheets = ss.getSheets();
  const idPattern = /^\d+$/;

  let updatedCount = 0;

  sheets.forEach(sheet => {
    const idStr = sheet.getName().trim();
    if (!idPattern.test(idStr)) return;

    // Verify this sheet has the Compact A:N Photo Archive card
    const sig = sheet.getRange('J1').getDisplayValue().trim();
    if (!sig.includes('Specimen Photo Archive')) return;

    const info = driveMap[idStr];
    if (info && info.folderUrl) {
      sheet.getRange('K2:N2').setValue(info.folderName);
      sheet.getRange('K3:N3')
        .setFormula(`=HYPERLINK("${info.folderUrl}", "📁 Open Drive Photo Folder ↗")`)
        .setFontColor('#2563eb')
        .setFontWeight('bold');
      sheet.getRange('K4:N4').setValue(`${info.photoCount} ${info.photoCount === 1 ? 'photo' : 'photos'}`);
      sheet.getRange('K5:N5').setValue(info.latestInfo);
      updatedCount++;
    }
  });

  SpreadsheetApp.flush();
  const msg = `Photo Archive Sync Complete: Updated ${updatedCount} specimen tabs from Google Drive.`;
  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {}
}