const SHEET_NAME = "RSVPs";
const HEADERS = ["Received", "Name", "Attendance", "Wish", "Reference"];
const MAX_WISHES = 30;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (raw.length > 5000) return reply_({ ok: false, error: "Request is too large" });

    const data = JSON.parse(raw);
    if (clean_(data.website, 200)) return reply_({ ok: true });

    const name = clean_(data.name, 150);
    const attendance = clean_(data.attendance, 10);
    if (name.length < 2) return reply_({ ok: false, error: "A guest name is required" });
    if (attendance !== "accept" && attendance !== "decline") {
      return reply_({ ok: false, error: "Attendance choice is invalid" });
    }

    const wish = clean_(data.blessing, 1000);
    const id = clean_(data.id, 80) || Utilities.getUuid();
    const sheet = sheet_();
    if (isDuplicate_(sheet, id)) return reply_({ ok: true, duplicate: true });

    const row = sheet.getLastRow() + 1;
    const range = sheet.getRange(row, 1, 1, HEADERS.length);
    range.setNumberFormats([["yyyy-mm-dd hh:mm", "@", "@", "@", "@"]]);
    range.setValues([[
      new Date(),
      name,
      attendance === "accept" ? "Yes" : "No",
      wish,
      id,
    ]]);

    return reply_({ ok: true });
  } catch (error) {
    return reply_({ ok: false, error: String(error) });
  } finally {
    try {
      lock.releaseLock();
    } catch (error) {
      console.error(error);
    }
  }
}

function doGet(e) {
  const parameters = e && e.parameter ? e.parameter : {};
  if (parameters.action !== "wishes") {
    return reply_({ ok: true, message: "Wedding RSVP collector is running" });
  }

  const callback = String(parameters.callback || "");
  if (!/^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(callback)) {
    return reply_({ ok: false, error: "A valid callback is required" });
  }

  try {
    const wishes = wishes_();
    const json = JSON.stringify(wishes).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    return ContentService
      .createTextOutput(`window["${callback}"](${json});`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } catch (error) {
    console.error(error);
    return ContentService
      .createTextOutput(`window["${callback}"]({error:"Unable to load public wishes"});`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
}

function reply_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(value, maxLength) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function sheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

function wishes_() {
  const sheet = sheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet
    .getRange(2, 1, lastRow - 1, HEADERS.length)
    .getValues()
    .filter((row) => clean_(row[3], 1000))
    .slice(-MAX_WISHES)
    .reverse()
    .map((row, index) => ({
      id: clean_(row[4], 80) || `wish-${lastRow - index}`,
      guest_name: clean_(row[1], 150),
      wishes: clean_(row[3], 1000),
    }));
}

function isDuplicate_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  const references = sheet.getRange(2, HEADERS.length, lastRow - 1, 1).getValues();
  return references.some((row) => String(row[0]) === id);
}
