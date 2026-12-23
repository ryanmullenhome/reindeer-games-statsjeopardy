/**
 * Reindeer Games: Christmas Geometry Jeopardy — Google Sheets Logger
 *
 * SETUP (takes ~2 minutes):
 * 1. Open a new or existing Google Sheet.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code, paste everything below, and press Save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as" = Me, and "Who has access" = Anyone.
 * 6. Click Deploy, authorize once, and copy the Web App URL.
 * 7. Paste that URL into teacher.html -> "Google Sheets" (or js/config.js).
 */
function doGet() {
  return ContentService.createTextOutput(
    "Reindeer Games: Christmas Geometry Jeopardy Google Sheets Logger is LIVE!"
  ).setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse(e.postData.contents);

  if (data.type === "summary") {
    var sumSheet = ss.getSheetByName("Session Summary") || ss.insertSheet("Session Summary");
    if (sumSheet.getLastRow() === 0) {
      sumSheet.appendRow([
        "Timestamp",
        "Room Code",
        "Student Name",
        "Team",
        "Attempted",
        "Correct",
        "Accuracy (%)",
        "Team Score"
      ]);
      sumSheet.getRange(1, 1, 1, 8).setFontWeight("bold");
    }
    (data.rows || []).forEach(function (r) {
      sumSheet.appendRow([
        data.timestamp || new Date().toISOString(),
        data.roomCode || "",
        r.studentName || "",
        r.teamName || "",
        r.attempted || 0,
        r.correct || 0,
        r.accuracy || 0,
        r.teamScore || 0
      ]);
    });
  } else {
    var sheet = ss.getSheetByName("Responses") || ss.insertSheet("Responses");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Timestamp",
        "Room Code",
        "Category",
        "Points",
        "Question ID",
        "Student Name",
        "Team",
        "Student Answer",
        "Official Answer",
        "Result",
        "Score"
      ]);
      sheet.getRange(1, 1, 1, 11).setFontWeight("bold");
    }
    (data.rows || []).forEach(function (r) {
      sheet.appendRow([
        r.timestamp || new Date().toISOString(),
        r.roomCode || "",
        r.category || "",
        r.points || 0,
        r.questionId || "",
        r.studentName || "",
        r.teamName || "",
        r.studentAnswer || "",
        r.officialAnswer || "",
        r.status || "Unreviewed",
        r.score || 0
      ]);
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
