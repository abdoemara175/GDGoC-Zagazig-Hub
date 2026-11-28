/**
 * GDG On Campus Zagazig (Season 5) — Google Apps Script Companion
 * Deploy as Web App (Execute as: Me = hrgdsczag@gmail.com, Who has access: Anyone)
 * Keeps the backing Google Sheet 100% PRIVATE.
 */

const SHEET_NAME = 'Members';
const HMAC_SECRET_PROP = 'GDG_HMAC_SECRET';

function getOrCreateSecret_() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty(HMAC_SECRET_PROP);
  if (!secret) {
    secret = Utilities.getUuid() + '-' + new Date().getTime();
    props.setProperty(HMAC_SECRET_PROP, secret);
  }
  return secret;
}

function hmacHex_(value) {
  const secret = getOrCreateSecret_();
  const sig = Utilities.computeHmacSha256Signature(String(value || ''), secret);
  return sig.map((b) => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function generateDefaultPassword_(name, phone) {
  const firstName = (String(name || 'user').trim().split(/\s+/)[0] || 'user').toLowerCase();
  const p4 = String(phone || '').replace(/\D/g, '').slice(-4).padStart(4, '0');
  return firstName + p4[3] + p4[0] + p4[2];
}

function ensureSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'Encrypted ID',
      'Encrypted Password',
      'Name',
      'Encrypted Phone',
      'Email',
      'Role',
      'Track',
      'Created At',
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function checkRateLimit_(key, maxPerMinute) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'rl_' + key;
  const count = Number(cache.get(cacheKey) || '0');
  if (count >= maxPerMinute) {
    throw new Error('RATE_LIMIT_EXCEEDED');
  }
  cache.put(cacheKey, String(count + 1), 60);
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    const props = PropertiesService.getScriptProperties();
    const expectedSecret = props.getProperty('GDG_API_SECRET');
    if (expectedSecret && payload.secret !== expectedSecret) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'UNAUTHORIZED' })).setMimeType(
        ContentService.MimeType.JSON
      );
    }
    checkRateLimit_(payload.action || 'post', 40);

    if (payload.action === 'syncMember') {
      if (!isValidEmail_(payload.email)) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'INVALID_EMAIL' })).setMimeType(
          ContentService.MimeType.JSON
        );
      }
      const sheet = ensureSheet_();
      const rawPassword =
        payload.password ||
        generateDefaultPassword_(payload.name, payload.phone);

      const encId = 'GDG-' + hmacHex_(payload.email + ':' + (payload.phone || '')).slice(0, 12).toUpperCase();
      const encPass = hmacHex_(rawPassword);
      const encPhone = payload.phone ? hmacHex_(payload.phone) : '';

      sheet.appendRow([
        encId,
        encPass,
        payload.name || '',
        encPhone,
        payload.email || '',
        payload.role || 'member',
        payload.track || '',
        new Date().toISOString(),
      ]);

      if (payload.sendEmail === true && payload.email) {
        sendCredentialEmail_(payload.email, payload.name, rawPassword, payload.track);
      }
      return ContentService.createTextOutput(JSON.stringify({ ok: true, id: encId })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    if (payload.action === 'sendEmail') {
      if (!isValidEmail_(payload.to)) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'INVALID_EMAIL' })).setMimeType(
          ContentService.MimeType.JSON
        );
      }
      const mailOpts = {
        to: payload.to,
        subject: payload.subject || 'GDG On Campus Zagazig',
        body: payload.body || '',
        name: 'GDG On Campus Zagazig',
        replyTo: 'hrgdsczag@gmail.com',
      };
      if (payload.htmlBody) mailOpts.htmlBody = payload.htmlBody;
      MailApp.sendEmail(mailOpts);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unknown action' })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(
      ContentService.MimeType.JSON
    );
  }
}

function sendCredentialEmail_(email, name, password, track) {
  const portalUrl = 'https://abdoemara175.github.io/GDGoC-Zagazig-Hub/';
  const subject = 'Welcome to GDG On Campus Zagazig (Season 5) — Your Portal Credentials';
  const body = [
    'Hello ' + (name || 'Member') + ',',
    '',
    'We are excited to share that GDG On Campus Zagazig now has an official website (Season 5 Hub) where you can track your tasks, follow upcoming sessions, develop your skills, and record your attendance.',
    '',
    'Track / Committee: ' + (track || 'Chapter'),
    'Email / Login: ' + email,
    'Password: ' + password,
    'Open Our Website: ' + portalUrl,
    '',
    'Please keep your credentials private.',
    'Best regards,',
    'Abdelrahman Emara',
    'Chapter Lead · GDG On Campus Zagazig',
  ].join('\n');

  const htmlBody = [
    '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;background:#f8f5ef;border:2px solid #231f2e;border-radius:16px;">',
    '<h2 style="margin:0 0 8px;color:#231f2e;">GDG On Campus Zagazig · Season 5</h2>',
    '<p style="margin:0 0 12px;color:#111827;line-height:1.5;">Hello <b>' + (name || 'Member') + '</b>,</p>',
    '<p style="margin:0 0 16px;color:#374151;line-height:1.5;">We now have an official <b>GDG On Campus Zagazig Website</b> where you can follow your <b>tasks</b>, check <b>sessions</b>, track your <b>skills &amp; progress</b>, and log your <b>attendance</b> for <b>' + (track || 'Chapter') + '</b>.</p>',
    '<div style="background:#fff;border:1.5px solid #231f2e;border-radius:12px;padding:14px;margin-bottom:16px;">',
    '<div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Username / Email</div>',
    '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;background:#f3f4f6;padding:8px 10px;border-radius:8px;border:1px solid #d1d5db;">',
    '<span style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#111827;user-select:all;-webkit-user-select:all;">' + email + '</span>',
    '<a href="' + portalUrl + '#copy-user=' + encodeURIComponent(email) + '" style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:#231f2e;padding:5px 10px;border-radius:6px;text-decoration:none;">Copy Username</a>',
    '</div>',
    '<div style="margin-top:12px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Password</div>',
    '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;background:#eef2ff;padding:8px 10px;border-radius:8px;border:1px solid #c7d2fe;">',
    '<span style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#4285F4;user-select:all;-webkit-user-select:all;">' + password + '</span>',
    '<a href="' + portalUrl + '#copy-pass=' + encodeURIComponent(password) + '" style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:#4285F4;padding:5px 10px;border-radius:6px;text-decoration:none;">Copy Password</a>',
    '</div>',
    '</div>',
    '<a href="' + portalUrl + '" style="display:inline-block;background:#4285F4;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:10px;border:2px solid #231f2e;font-size:14px;">Open Our Website</a>',
    '<p style="margin:16px 0 0;font-size:12px;color:#374151;">Best regards,<br/><b>Abdelrahman Emara</b><br/><span style="color:#6b7280;">Chapter Lead · GDG On Campus Zagazig</span></p>',
    '</div>',
  ].join('');

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body,
    htmlBody: htmlBody,
    name: 'GDG On Campus Zagazig',
    replyTo: 'hrgdsczag@gmail.com',
  });
}
