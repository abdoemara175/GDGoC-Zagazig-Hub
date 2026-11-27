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

function generateDefaultPassword_(name, phone, nationalId) {
  const firstName = (String(name || 'user').trim().split(/\s+/)[0] || 'user').toLowerCase();
  const p2 = String(phone || '').replace(/\D/g, '').slice(-2).padStart(2, '0');
  const n2 = String(nationalId || '').replace(/\D/g, '').slice(-2).padStart(2, '0');
  return firstName + p2[1] + n2[0] + p2[0] + n2[1];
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
      'Encrypted National ID',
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

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');

    if (payload.action === 'syncMember') {
      const sheet = ensureSheet_();
      const rawPassword =
        payload.password ||
        generateDefaultPassword_(payload.name, payload.phone, payload.nationalId);

      const encId = 'GDG-' + hmacHex_(payload.email + ':' + payload.nationalId).slice(0, 12).toUpperCase();
      const encPass = hmacHex_(rawPassword);
      const encNid = payload.nationalId ? hmacHex_(payload.nationalId) : '';
      const encPhone = payload.phone ? hmacHex_(payload.phone) : '';

      sheet.appendRow([
        encId,
        encPass,
        payload.name || '',
        encNid,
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
      MailApp.sendEmail({
        to: payload.to,
        subject: payload.subject || 'GDG On Campus Zagazig',
        body: payload.body || '',
        name: 'GDG On Campus Zagazig',
        replyTo: 'hrgdsczag@gmail.com',
      });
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
    'Your account on GDG On Campus Zagazig Hub has been created.',
    'Track / Committee: ' + (track || 'Chapter'),
    'Portal URL: ' + portalUrl,
    'Email / Login: ' + email,
    'Password: ' + password,
    '',
    'Please keep your credentials private.',
    'Best regards,',
    'GDG On Campus Zagazig Team',
  ].join('\n');

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body,
    name: 'GDG On Campus Zagazig',
    replyTo: 'hrgdsczag@gmail.com',
  });
}
