// =========================================================
//  후보자 평가 · 학생 응답 수집 웹앱 (Google Apps Script)
//  ① 구글 시트를 새로 만들고 ② 확장 프로그램 → Apps Script
//  ③ 기존 코드를 지우고 이 코드를 붙여넣기 ④ 저장
//  ⑤ 배포 → 새 배포 → 웹 앱 → 실행 계정: 나 → 액세스: 모든 사용자
// =========================================================
var SHEET_NAME = 'responses';
var HEADERS = ['id', 'ts', 'respondent', 'anonymous', 'choice', 'criteria', 'reason', 'pledge'];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange('A1:H1').setFontWeight('bold').setBackground('#EEF0FA');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 250);
    sh.setColumnWidth(2, 170);
    sh.setColumnWidth(7, 420);
    sh.setColumnWidth(8, 320);
  }
  return sh;
}

function safeCell_(v) {
  var s = (v === null || v === undefined) ? '' : String(v);
  if (s.length > 4000) s = s.slice(0, 4000);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // 수식 삽입 방지
  return s;
}

function json_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + body + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var callback = p.callback || null;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) {}
  try {
    var sh = getSheet_();
    var last = sh.getLastRow();
    var items = [];
    if (last > 1) {
      var values = sh.getRange(2, 1, last - 1, 8).getValues();
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        if (!r[0]) continue;
        var crit = [];
        try {
          crit = JSON.parse(String(r[5] || '[]'));
        } catch (err2) {
          crit = String(r[5] || '').split(/[,;]/).map(function (s) { return s.trim(); }).filter(Boolean);
        }
        var t = r[1];
        var iso = (t instanceof Date) ? t.toISOString() : String(t || '');
        items.push({
          id: String(r[0]),
          ts: iso,
          respondent: String(r[2] || ''),
          anonymous: (r[3] === true || String(r[3]).toLowerCase() === 'true' || String(r[3]) === '예'),
          choice: String(r[4] || ''),
          criteria: crit,
          reason: String(r[6] || ''),
          pledge: String(r[7] || '')
        });
      }
    }
    return json_({ ok: true, count: items.length, items: items }, callback);
  } catch (err) {
    return json_({ ok: false, error: String(err) }, callback);
  } finally {
    try { lock.releaseLock(); } catch (err3) {}
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) {}
  try {
    var data = {};
    try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
    catch (err2) { data = (e && e.parameter) || {}; }
    var sh = getSheet_();
    var id = safeCell_(data.id || '');
    if (!id) return json_({ ok: false, error: 'missing id' });
    // 같은 id가 이미 있으면 중복 저장하지 않음
    var last = sh.getLastRow();
    if (last > 1) {
      var ids = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) return json_({ ok: true, duplicate: true });
      }
    }
    var criteria = Array.isArray(data.criteria) ? data.criteria : [];
    sh.appendRow([
      id,
      safeCell_(data.ts || new Date().toISOString()),
      safeCell_(data.respondent || '익명'),
      data.anonymous ? 'true' : 'false',
      safeCell_(data.choice || ''),
      safeCell_(JSON.stringify(criteria)),
      safeCell_(data.reason || ''),
      safeCell_(data.pledge || '')
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (err3) {}
  }
}