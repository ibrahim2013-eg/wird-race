var TZ = 'Africa/Cairo';

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('wird-race-log');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName('log');
  if (!sh) {
    sh = ss.insertSheet('log');
    sh.appendRow(['ts', 'day', 'person', 'dhikr', 'amount']);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function day_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function load_() {
  var sh = sheet_();
  var last = sh.getLastRow();
  var days = {};
  var totals = { ibrahim: 0, ammar: 0 };
  if (last > 1) {
    var rows = sh.getRange(2, 1, last - 1, 5).getValues();
    for (var i = 0; i < rows.length; i++) {
      var person = String(rows[i][2]);
      if (person !== 'ibrahim' && person !== 'ammar') continue;
      var k = String(rows[i][1]);
      if (!k) continue;
      var amt = Number(rows[i][4]) || 0;
      if (!days[k]) days[k] = { d: k, ibrahim: 0, ammar: 0 };
      days[k][person] += amt;
      totals[person] += amt;
    }
  }
  var arr = [];
  for (var k2 in days) {
    var o = days[k2];
    o.ibrahim = Math.max(0, o.ibrahim);
    o.ammar = Math.max(0, o.ammar);
    arr.push(o);
  }
  arr.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  return { ok: true, today: day_(new Date()), days: arr.slice(0, 90), totals: totals };
}

function doGet(e) {
  return json_(load_());
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) {}
  try {
    var body = JSON.parse(e.postData.contents);
    if (body && body.action === 'add') {
      var amount = Math.round(Number(body.amount) || 0);
      var person = body.person === 'ammar' ? 'ammar' : 'ibrahim';
      if (amount !== 0) {
        var sh = sheet_();
        var now = new Date();
        sh.appendRow([now, day_(now), person, String(body.dhikr || ''), amount]);
      }
    }
  } catch (err) {}
  try { lock.releaseLock(); } catch (e2) {}
  return json_(load_());
}
