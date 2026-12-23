/**
 * Reindeer Games: Christmas Statistics Jeopardy — Google Sheets Logger (Code.gs)
 *
 * SETUP (~2 minutes):
 * 1. Create or open a Google Sheet where you want to track student responses.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code in Code.gs, paste everything in this file, and press Save.
 * 4. Click Deploy -> New deployment -> click the gear icon -> select "Web app".
 * 5. Set "Execute as" = Me, and "Who has access" = Anyone.
 * 6. Click Deploy, authorize permissions once, and copy the Web App URL (ends in /exec).
 * 7. Paste that URL into config.js (googleSheetsWebhookUrl) or inside teacher.html -> "Google Sheets".
 */

function doGet() {
  return ContentService.createTextOutput(
    "Reindeer Games: Christmas Statistics Jeopardy — Google Sheets Logger is LIVE!"
  ).setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(raw);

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
        var sumHeader = sumSheet.getRange(1, 1, 1, 8);
        sumHeader.setFontWeight("bold");
        sumHeader.setBackground("#0F291E");
        sumHeader.setFontColor("#FCD34D");
        sumSheet.setFrozenRows(1);
      }

      var sumRows = data.rows || [];
      sumRows.forEach(function (r) {
        sumSheet.appendRow([
          data.timestamp || new Date().toISOString(),
          data.roomCode || "",
          r.studentName || "",
          r.teamName || "Unassigned",
          Number(r.attempted || 0),
          Number(r.correct || 0),
          Number(r.accuracy || 0),
          Number(r.teamScore || 0)
        ]);
      });

      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, type: "summary", logged: sumRows.length })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // Default: individual question responses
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
      var header = sheet.getRange(1, 1, 1, 11);
      header.setFontWeight("bold");
      header.setBackground("#0F291E");
      header.setFontColor("#FCD34D");
      sheet.setFrozenRows(1);
    }

    var rows = data.rows || [];
    rows.forEach(function (r) {
      sheet.appendRow([
        r.timestamp || new Date().toISOString(),
        r.roomCode || "",
        r.category || "",
        Number(r.points || 0),
        r.questionId || "",
        r.studentName || "",
        r.teamName || "Unassigned",
        r.studentAnswer || "",
        r.officialAnswer || "",
        r.status || "Unreviewed",
        Number(r.score || 0)
      ]);

      // Light green/red highlight on the Result cell for easy grading review
      var lastRow = sheet.getLastRow();
      var resultCell = sheet.getRange(lastRow, 10);
      if (r.status === "Correct") {
        resultCell.setBackground("#DCFCE7").setFontColor("#166534").setFontWeight("bold");
      } else if (r.status === "Incorrect") {
        resultCell.setBackground("#FEE2E2").setFontColor("#991B1B").setFontWeight("bold");
      }
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, type: "responses", logged: rows.length })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
