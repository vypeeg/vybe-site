/*
  VYBE — Google Sheet webhook + إشعار موبايل
  ==========================================
  الأوردرات بتتكتب في جوجل شيت، وبيتبعت إشعار فوري لموبايل صاحب المحل
  (إيميل على Gmail، و/أو رسالة تيليجرام، و/أو ntfy) — العميل بيكمّل
  الطلب جوه الموقع ومش بيحتاج يبعت واتساب.

  خطوات التشغيل (مرة واحدة):
  1) اعمل Google Sheet جديد (مثلاً VYBE Orders).
  2) من الشيت نفسه: Extensions ← Apps Script. (الأفضل كده لأنه مربوط بالشيت)
     لو عملته من script.google.com منفصل، حط SHEET_ID تحت.
  3) امسح أي كود موجود والصق الكود ده كله.
  4) تحت في الإعدادات: حط OWNER_EMAIL = إيميل Gmail بتاعك (بيجيلك عليه
     الطلبات على الموبايل). ولو عاوز تيليجرام كمان: اعمل بوت من
     @BotFather واملا TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID
     (أو حطهم في Project Settings ← Script properties بأي اسم من دول،
     الـ Script properties ليها الأولوية عن الكود).
  5) شغّل دالة testNotify مرة واحدة (Run) ووافق على الصلاحيات اللي هتطلبها.
     هتوصلك رسالة تجريبية على الموبايل.
  6) Deploy ← New deployment ← Web app:
     - Execute as: Me
     - Who has access: Anyone
     انسخ الرابط اللي بينتهي بـ /exec (مش /dev).
  7) الصق الرابط في admin.html ← الإعدادات ← Google Sheet Webhook
     واضغط زر «اختبار رابط جوجل» ثم «حفظ ونشر».
  8) كل مرة تعدّل في الكود ده بعد كده: Deploy ← Manage deployments
     ← Edit (القلم) ← Version: New version ← Deploy.
     من غير الخطوة دي الموقع بيكمل يستخدم النسخة القديمة. دي أهم
     سبب إن «الرابط مش شغال» بعد تعديل الكود.

  اختبار سريع من المتصفح: افتح الرابط + ?action=ping
  لازم يرجع {"ok":true,...}، لو رجع صفحة دخول فالنشر مش Anyone،
  ولو رجع خطأ sheet فالسكربت مش مربوط بشيت.
*/

var SHEET_ID = ''; // اختياري: Spreadsheet ID لو السكربت منفصل مش جوه الشيت

/* إشعار الموبايل — سيب اللي مش عاوزه فاضي */
var OWNER_EMAIL = '';          // مثال: 'you@gmail.com' ← الطلبات توصلك إيميل على الموبايل
var TELEGRAM_BOT_TOKEN = '';   // توكن البوت من @BotFather
var TELEGRAM_CHAT_ID = '';     // الـ chat id بتاعك (من @userinfobot)
var NTFY_TOPIC = '';           // اسم topic سري في تطبيق ntfy (https://ntfy.sh) لو هتستخدمه

var SHEET_NAME = 'Orders';

var HEADERS = [
  'orderId', 'createdAt', 'name', 'phone', 'governorate', 'city', 'address',
  'delivery', 'payment', 'items', 'productsTotal', 'shipping', 'deposit',
  'remaining', 'total', 'notes', 'status', 'source'
];

function cfg(name, fallback) {
  var v = '';
  try { v = PropertiesService.getScriptProperties().getProperty(name) || ''; } catch (e) { /* noop */ }
  return v || fallback || '';
}

function getSheet() {
  var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No spreadsheet bound. افتح السكربت من داخل الشيت (Extensions ← Apps Script) أو حط SHEET_ID.');
  return ss.getSheetByName(SHEET_NAME) || ss.getActiveSheet() || ss.getSheets()[0];
}

function ensureHeaders(sheet) {
  var last = sheet.getLastColumn();
  if (last === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    return;
  }
  var existing = sheet.getRange(1, 1, 1, last).getValues()[0];
  var missing = [];
  for (var i = 0; i < HEADERS.length; i++) {
    if (existing.indexOf(HEADERS[i]) < 0) missing.push(HEADERS[i]);
  }
  if (missing.length) {
    sheet.getRange(1, last + 1, 1, missing.length).setValues([missing]);
  }
}

function colMap(sheet) {
  var last = Math.max(1, sheet.getLastColumn());
  var row = sheet.getRange(1, 1, 1, last).getValues()[0];
  var map = {};
  for (var i = 0; i < row.length; i++) map[String(row[i]).trim()] = i;
  return map;
}

function findOrderRow(sheet, orderId) {
  var map = colMap(sheet);
  if (map.orderId == null || sheet.getLastRow() < 2) return -1;
  var ids = sheet.getRange(2, map.orderId + 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(orderId).trim()) return i + 2;
  }
  return -1;
}

function valueFor(h, d) {
  if (h === 'items') return Array.isArray(d.items) ? d.items.join('\n') : (d.items || '');
  if (h === 'source') return 'website';
  if (h === 'status') return d.status || 'new';
  var v = d[h];
  return v == null ? '' : v;
}

function writeOrder(sheet, d) {
  var map = colMap(sheet);
  var width = Math.max(HEADERS.length, sheet.getLastColumn());
  var row = [];
  for (var i = 0; i < width; i++) row.push('');
  HEADERS.forEach(function (h) {
    if (map[h] != null) row[map[h]] = valueFor(h, d);
  });
  var r = sheet.getLastRow() + 1;
  sheet.getRange(r, 1, 1, width).setValues([row]);
  /* رقم الموبايل ورقم الطلب نصوص عشان الشيت مايشيلش الصفر اللي في أول الرقم */
  ['phone', 'orderId'].forEach(function (h) {
    if (map[h] != null) sheet.getRange(r, map[h] + 1).setNumberFormat('@');
  });
  return r;
}

function parseEvent(e) {
  var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
  if (raw) {
    try { return JSON.parse(raw); } catch (err) { /* بيكمل على parameters تحت */ }
  }
  var d = {};
  var p = (e && e.parameter) || {};
  Object.keys(p).forEach(function (k) { d[k] = Array.isArray(p[k]) ? p[k][0] : p[k]; });
  if (typeof d.items === 'string' && d.items.charAt(0) === '[') {
    try { d.items = JSON.parse(d.items); } catch (err) { /* يفضل نص */ }
  }
  return d;
}

function waLink(phone) {
  var digits = String(phone || '').replace(/\D/g, '');
  if (digits.indexOf('20') === 0) return 'https://wa.me/' + digits;
  if (digits.charAt(0) === '0') return 'https://wa.me/20' + digits.slice(1);
  if (digits.charAt(0) === '1') return 'https://wa.me/20' + digits;
  return '';
}

function orderText(d) {
  var lines = [
    'طلب جديد من الموقع 🛍️',
    'رقم الطلب: ' + (d.orderId || '-'),
    'الاسم: ' + (d.name || '-'),
    'الموبايل: ' + (d.phone || '-'),
    'واتساب العميل: ' + (waLink(d.phone) || '-'),
    'المحافظة: ' + (d.governorate || '-') + (d.city ? ' / ' + d.city : ''),
    'العنوان: ' + (d.address || '-'),
    'الاستلام: ' + (d.delivery || '-'),
    'الدفع: ' + (d.payment || '-'),
    '',
    'المنتجات:',
    valueFor('items', d),
    '',
    'إجمالي المنتجات: ' + (d.productsTotal || 0) + ' ج',
    'الشحن: ' + (d.shipping || 0) + ' ج',
    'المقدم: ' + (d.deposit || 0) + ' ج',
    'الباقي عند الاستلام: ' + (d.remaining || 0) + ' ج',
    'الإجمالي: ' + (d.total || 0) + ' ج'
  ];
  if (d.notes) lines.push('', 'ملاحظات: ' + d.notes);
  lines.push('', 'الشيت: ' + (cfg('SHEET_URL', '') || '—'));
  return lines.join('\n');
}

/* بيبعت الإشعار لكل قناة مفعّلة، وفشل أي قناة مش بيوقف الأوردر */
function notifyOwner(d) {
  var sent = [];
  var text = orderText(d);

  var email = cfg('OWNER_EMAIL', OWNER_EMAIL);
  if (email) {
    try {
      MailApp.sendEmail({
        to: email,
        subject: 'طلب جديد ' + d.orderId + ' — VYBE',
        body: text
      });
      sent.push('email');
    } catch (e) { Logger.log('email notify failed: ' + e); }
  }

  var token = cfg('TELEGRAM_BOT_TOKEN', TELEGRAM_BOT_TOKEN);
  var chat = cfg('TELEGRAM_CHAT_ID', TELEGRAM_CHAT_ID);
  if (token && chat) {
    try {
      UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
        method: 'post',
        muteHttpExceptions: true,
        payload: { chat_id: chat, text: text, disable_web_page_preview: true }
      });
      sent.push('telegram');
    } catch (e) { Logger.log('telegram notify failed: ' + e); }
  }

  var topic = cfg('NTFY_TOPIC', NTFY_TOPIC);
  if (topic) {
    try {
      UrlFetchApp.fetch('https://ntfy.sh/' + encodeURIComponent(topic), {
        method: 'post',
        muteHttpExceptions: true,
        headers: { Title: 'طلب جديد ' + d.orderId + ' — VYBE', Priority: 'high', Tags: 'shopping' },
        payload: text
      });
      sent.push('ntfy');
    } catch (e) { Logger.log('ntfy notify failed: ' + e); }
  }

  return sent;
}

/* شغّلها مرة يدوي من المحرر (Run) بعد ما تملا إعدادات الإشعار فوق،
   عشان توصلك رسالة تجريبية وتوافق على الصلاحيات */
function testNotify() {
  var sent = notifyOwner({
    orderId: 'TEST-PING',
    name: 'تجربة',
    phone: '01000000000',
    governorate: 'القاهرة',
    city: 'مدينة نصر',
    address: 'شارع تجريبي',
    delivery: 'شحن للمنزل',
    payment: 'كاش عند الاستلام',
    items: ['بوستر تجريبي | 30×40 | qty 1 | 330 ج'],
    productsTotal: 330, shipping: 75, deposit: 75, remaining: 330, total: 405,
    notes: 'دي رسالة تجريبية من زر testNotify'
  });
  Logger.log('notified: ' + (sent.join(', ') || 'nothing configured — املا OWNER_EMAIL أو تيليجرام فوق'));
  return sent;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (le) {
    return plain({ ok: false, error: 'busy, try again' });
  }
  try {
    var d = parseEvent(e);
    if (!d.orderId) return plain({ ok: false, error: 'orderId required' });
    var sheet = getSheet();
    ensureHeaders(sheet);
    if (findOrderRow(sheet, d.orderId) > 0) {
      return plain({ ok: true, duplicate: true, orderId: d.orderId });
    }
    writeOrder(sheet, d);
    var notified = [];
    try { notified = notifyOwner(d); } catch (ne) { Logger.log('notify failed: ' + ne); }
    return plain({ ok: true, orderId: d.orderId, notified: notified });
  } catch (err) {
    return plain({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* noop */ }
  }
}

function listOrders() {
  var sheet = getSheet();
  if (sheet.getLastRow() < 2) return [];
  var map = colMap(sheet);
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  return rows.filter(function (r) { return r[map.orderId]; }).map(function (r) {
    var o = {};
    HEADERS.forEach(function (h) { o[h] = map[h] != null ? r[map[h]] : ''; });
    return o;
  });
}

function setStatus(orderId, status) {
  var sheet = getSheet();
  var map = colMap(sheet);
  var col = map.orderId;
  var statusCol = map.status;
  if (col == null || statusCol == null || sheet.getLastRow() < 2) return false;
  var row = findOrderRow(sheet, orderId);
  if (row < 0) return false;
  sheet.getRange(row, statusCol + 1).setValue(status);
  return true;
}

function doGet(e) {
  var p = e && e.parameter ? e.parameter : {};
  var cb = /^[A-Za-z0-9_]+$/.test(p.callback || '') ? p.callback : '';
  try {
    if (p.action === 'ping') {
      var name = '';
      try { name = getSheet().getName(); } catch (se) { return output(cb, { ok: false, error: String(se) }); }
      return output(cb, { ok: true, pong: true, sheet: name, time: new Date().toISOString() });
    }
    if (p.action === 'check') {
      var found = !!(p.id && findOrderRow(getSheet(), p.id) > 0);
      return output(cb, { ok: true, found: found, orderId: p.id || '' });
    }
    if (p.action === 'list') return output(cb, { ok: true, orders: listOrders() });
    if (p.action === 'status' && p.id && p.status) {
      return output(cb, { ok: setStatus(p.id, p.status) });
    }
    return ContentService.createTextOutput('VYBE webhook OK. Use ?action=ping');
  } catch (err) {
    return output(cb, { ok: false, error: String(err) });
  }
}

function output(cb, obj) {
  var text = JSON.stringify(obj);
  if (cb) text = cb + '(' + text + ');';
  return ContentService.createTextOutput(text)
    .setMimeType(cb ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

function plain(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
