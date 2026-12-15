/**
 * SehatFit 3D: copy user summaries from Firestore into the "SehatFit 3D – Users" sheet.
 *
 * How it works
 * - Runs inside the Google Sheet (Extensions > Apps Script), as the sheet's owner.
 * - Reads the "users" collection through the Firestore REST API with the owner's own
 *   Google sign-in (ScriptApp.getOAuthToken). No keys or passwords live in this file
 *   or in the web app.
 * - Writes one row per user into the "Users" tab, matched by User ID (updates old rows,
 *   adds new ones). It only reads Firestore; it never changes app data.
 *
 * Setup (one time)
 * 1. Open the sheet > Extensions > Apps Script. Paste this file as Code.gs.
 * 2. Project Settings > tick "Show appsscript.json". Replace it with tools/appsscript.json.
 * 3. Run syncUsers once and approve the access prompt.
 * 4. Run installHourlyTrigger once, so it repeats every hour by itself.
 * The Google account running it must be an owner or editor of the Firebase project.
 */
const SF = {
  projectId: 'sehatfit-3day',
  collection: 'users',
  tab: 'Users',
};

const SF_COLS = ['uid', 'name', 'email', 'created', 'lastActive', 'sex', 'age', 'heightCm', 'weightKg',
  'bmi', 'goalKcal', 'goal', 'targetKg', 'waistCm', 'vo2max', 'workouts', 'lastLog', 'lang', 'synced'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('SehatFit')
    .addItem('Sync users now', 'syncUsers')
    .addItem('Sync every hour', 'installHourlyTrigger')
    .addToUi();
}

function syncUsers() {
  const docs = sfFetchAll_();
  const sh = SpreadsheetApp.getActive().getSheetByName(SF.tab);
  if (!sh) throw new Error('Tab "' + SF.tab + '" not found');
  const last = sh.getLastRow();
  const rowOf = {};
  if (last > 1) sh.getRange(2, 1, last - 1, 1).getValues().forEach((r, i) => { if (r[0]) rowOf[r[0]] = i + 2; });
  const now = new Date();
  const append = [];
  docs.forEach(d => {
    const s = d.summary || {};
    const row = SF_COLS.map(k => {
      if (k === 'uid') return d.uid;
      if (k === 'synced') return now;
      const v = s[k];
      if (v === null || v === undefined || v === '') return '';
      if (k === 'created' || k === 'lastActive') { const t = new Date(v); return isNaN(t) ? String(v) : t; }
      if (k === 'lastLog') { const t = new Date(String(v) + 'T00:00:00'); return isNaN(t) ? String(v) : t; }
      if (typeof v === 'string' && /^[=+\-@]/.test(v)) return "'" + v; // keep user text as text
      return v;
    });
    if (rowOf[d.uid]) sh.getRange(rowOf[d.uid], 1, 1, row.length).setValues([row]);
    else append.push(row);
  });
  if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, SF_COLS.length).setValues(append);
  SpreadsheetApp.getActive().toast(docs.length + ' users synced', 'SehatFit');
}

function installHourlyTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncUsers').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncUsers').timeBased().everyHours(1).create();
}

function sfFetchAll_() {
  const base = 'https://firestore.googleapis.com/v1/projects/' + SF.projectId +
    '/databases/(default)/documents/' + SF.collection + '?pageSize=300&mask.fieldPaths=summary';
  const out = [];
  let token = '';
  do {
    const res = UrlFetchApp.fetch(base + (token ? '&pageToken=' + encodeURIComponent(token) : ''), {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() !== 200) throw new Error('Firestore ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
    const body = JSON.parse(res.getContentText());
    (body.documents || []).forEach(doc => {
      const f = doc.fields || {};
      out.push({ uid: doc.name.split('/').pop(), summary: f.summary ? sfVal_(f.summary) : {} });
    });
    token = body.nextPageToken || '';
  } while (token);
  return out;
}

function sfVal_(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach(k => o[k] = sfVal_(f[k])); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(sfVal_);
  return null;
}
