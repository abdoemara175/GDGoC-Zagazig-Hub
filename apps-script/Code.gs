/**
 * GDG On Campus Zagazig (Season 5) — Google Apps Script 2-Way Sync & Email Companion
 * Deploy as Web App (Execute as: Me = hrgdsczag@gmail.com, Who has access: Anyone)
 * Keeps the backing Google Sheets 100% PRIVATE.
 */

const SHEET_NAME = 'Members';
const HMAC_SECRET_PROP = 'GDG_HMAC_SECRET';
const MEMBER_TABS = ['High Board', 'Board', 'Core Team', 'Members'];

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

function isSha256Hex_(val) {
  return /^[a-f0-9]{64}$/i.test(String(val || '').trim());
}

function generateDefaultPassword_(name, phone) {
  const firstName = (String(name || 'user').trim().split(/\s+/)[0] || 'user').toLowerCase();
  const p4 = String(phone || '').replace(/\D/g, '').slice(-4).padStart(4, '0');
  return firstName + p4[3] + p4[0] + p4[2];
}

function ensureSheet_(tabName, headers) {
  const props = PropertiesService.getScriptProperties();
  const opsId = props.getProperty('GDG_OPS_SHEET_ID') || '1AbUiZxhCZ1qvTXja_VhGAiGU65sdTKveyc1OPQqsVfY';
  const ss = !MEMBER_TABS.includes(tabName)
    ? SpreadsheetApp.openById(opsId)
    : SpreadsheetApp.openById('1sak5PC5nBzZaYHkuiI7iihJokCA4azFR_Om_tUSwbp0');
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(headers);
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

/**
 * Run once from Apps Script Editor to install the 2-way onEdit trigger.
 */
function setupTriggers() {
  const membersSs = SpreadsheetApp.openById('1sak5PC5nBzZaYHkuiI7iihJokCA4azFR_Om_tUSwbp0');
  const opsSs = SpreadsheetApp.openById('1AbUiZxhCZ1qvTXja_VhGAiGU65sdTKveyc1OPQqsVfY');
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() === 'onSheetEdit_') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onSheetEdit_').forSpreadsheet(membersSs).onEdit().create();
  ScriptApp.newTrigger('onSheetEdit_').forSpreadsheet(opsSs).onEdit().create();
}

/**
 * Installable onEdit trigger:
 * - In Member/Board tabs: auto-generates Encrypted ID, hashes plain Password (or generates
 *   default password if blank), hashes plain Phone, fills Created At, and optionally pushes
 *   to Firebase Firestore if GDG_FIREBASE_PROJECT_ID + GDG_FIREBASE_API_KEY are configured.
 * - In Operations tabs (Announcements / Sessions / Tasks): pushes live updates to Firestore.
 */
function onSheetEdit_(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const tabName = sheet.getName();
  const row = e.range.getRow();
  if (row <= 1) return;

  if (MEMBER_TABS.includes(tabName)) {
    const vals = sheet.getRange(row, 1, 1, 8).getValues()[0];
    let [encId, passCell, name, phoneCell, email, role, track, createdAt] = vals.map((v) => String(v || '').trim());
    if (!name && !email) return;

    let dirty = false;
    const rawPhoneDigits = phoneCell.replace(/\D/g, '');
    const rawPassword = passCell && !isSha256Hex_(passCell)
      ? passCell
      : (!passCell ? generateDefaultPassword_(name, rawPhoneDigits) : '');

    if (!encId && email) {
      encId = 'GDG-' + hmacHex_(email.toLowerCase() + ':' + (phoneCell || name)).slice(0, 12).toUpperCase();
      sheet.getRange(row, 1).setValue(encId);
      dirty = true;
    }
    if (rawPassword) {
      sheet.getRange(row, 2).setValue(hmacHex_(rawPassword));
      dirty = true;
    }
    if (phoneCell && !isSha256Hex_(phoneCell)) {
      sheet.getRange(row, 4).setValue(hmacHex_(phoneCell));
      dirty = true;
    }
    if (!createdAt) {
      sheet.getRange(row, 8).setValue(new Date().toISOString());
      dirty = true;
    }
    if (dirty && isValidEmail_(email)) {
      pushMemberToFirebaseIfConfigured_(name, email, role || 'member', track || 'ai', rawPassword);
    }
    return;
  }

  if (tabName === 'Announcements' || tabName === 'Sessions' || tabName === 'Tasks') {
    pushOperationRowToFirestore_(tabName, sheet.getRange(row, 1, 1, 8).getValues()[0]);
  }
}

function pushMemberToFirebaseIfConfigured_(name, email, role, track, rawPassword) {
  const props = PropertiesService.getScriptProperties();
  const projectId = props.getProperty('GDG_FIREBASE_PROJECT_ID');
  const apiKey = props.getProperty('GDG_FIREBASE_API_KEY');
  if (!projectId || !apiKey || !rawPassword) return;
  try {
    const authRes = UrlFetchApp.fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + encodeURIComponent(apiKey),
      {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ email, password: rawPassword, returnSecureToken: true }),
        muteHttpExceptions: true,
      }
    );
    const authJson = JSON.parse(authRes.getContentText() || '{}');
    let localId = authJson.localId;
    let bearerToken = authJson.idToken;

    // If user already exists in Firebase Auth, update password via Admin Identity Toolkit API
    if (!localId && authJson.error && authJson.error.message === 'EMAIL_EXISTS') {
      const adminToken = props.getProperty('GDG_SERVICE_BEARER') || ScriptApp.getOAuthToken();
      const lookupRes = UrlFetchApp.fetch(
        'https://identitytoolkit.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/accounts:lookup',
        {
          method: 'post',
          contentType: 'application/json',
          headers: { Authorization: 'Bearer ' + adminToken },
          payload: JSON.stringify({ email: [email] }),
          muteHttpExceptions: true,
        }
      );
      const lookupJson = JSON.parse(lookupRes.getContentText() || '{}');
      if (lookupJson.users && lookupJson.users.length) {
        localId = lookupJson.users[0].localId;
        UrlFetchApp.fetch(
          'https://identitytoolkit.googleapis.com/v1/projects/' + encodeURIComponent(projectId) + '/accounts:update',
          {
            method: 'post',
            contentType: 'application/json',
            headers: { Authorization: 'Bearer ' + adminToken },
            payload: JSON.stringify({ localId: localId, password: rawPassword }),
            muteHttpExceptions: true,
          }
        );
        const signInRes = UrlFetchApp.fetch(
          'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(apiKey),
          {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify({ email: email, password: rawPassword, returnSecureToken: true }),
            muteHttpExceptions: true,
          }
        );
        const signInJson = JSON.parse(signInRes.getContentText() || '{}');
        bearerToken = signInJson.idToken || adminToken;
      }
    }

    if (localId && bearerToken) {
      const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '');
      const trackIds = track.split(',').map((s) => ({ stringValue: s.trim().toLowerCase().replace(/\s+/g, '-') })).filter((x) => x.stringValue);
      UrlFetchApp.fetch(
        'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)/documents/users/' + localId,
        {
          method: 'patch',
          contentType: 'application/json',
          headers: { Authorization: 'Bearer ' + bearerToken },
          payload: JSON.stringify({
            fields: {
              name: { stringValue: name },
              username: { stringValue: username },
              email: { stringValue: email },
              role: { stringValue: role },
              title: { stringValue: role },
              trackIds: { arrayValue: { values: trackIds } },
              active: { booleanValue: true },
            },
          }),
          muteHttpExceptions: true,
        }
      );
    }
  } catch (_err) {
    // Non-fatal: Sheet encryption still completed
  }
}

function pushOperationRowToFirestore_(tabName, rowVals) {
  const props = PropertiesService.getScriptProperties();
  const projectId = props.getProperty('GDG_FIREBASE_PROJECT_ID');
  const serviceToken = props.getProperty('GDG_SERVICE_BEARER');
  if (!projectId || !serviceToken) return;
  const col = tabName.toLowerCase();
  const docId = String(rowVals[0] || '').trim() || ('sheet_' + new Date().getTime());
  const fields =
    tabName === 'Announcements'
      ? {
          trackId: { stringValue: String(rowVals[1] || 'ai').toLowerCase() },
          title: { stringValue: String(rowVals[3] || '') },
          body: { stringValue: String(rowVals[4] || '') },
          authorName: { stringValue: String(rowVals[5] || 'Chapter Lead') },
        }
      : {
          trackId: { stringValue: String(rowVals[1] || 'general').toLowerCase() },
          title: { stringValue: String(rowVals[2] || '') },
        };
  UrlFetchApp.fetch(
    'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)/documents/' + col + '/' + docId,
    {
      method: 'patch',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + serviceToken },
      payload: JSON.stringify({ fields }),
      muteHttpExceptions: true,
    }
  );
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
      const sheet = ensureSheet_(SHEET_NAME, [
        'Encrypted ID',
        'Encrypted Password',
        'Name',
        'Encrypted Phone',
        'Email',
        'Role',
        'Track',
        'Created At',
      ]);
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

    if (payload.action === 'syncSession') {
      const sheet = ensureSheet_('Sessions', ['Session ID', 'Track', 'Target Roles', 'Title', 'Date', 'From', 'To', 'Google Meet Link']);
      sheet.appendRow([
        payload.id || ('s_' + new Date().getTime()),
        payload.trackId || 'general',
        (payload.targetRoles || ['all']).join(','),
        payload.title || '',
        payload.date || '',
        payload.startTime || '',
        payload.endTime || '',
        payload.link || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncTask') {
      const sheet = ensureSheet_('Tasks', ['Task ID', 'Track', 'Title', 'Deadline', 'Links', 'Created By']);
      sheet.appendRow([
        payload.id || ('t_' + new Date().getTime()),
        payload.trackId || '',
        payload.title || '',
        payload.deadline || '',
        (payload.links || []).join(' '),
        payload.createdByName || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncAnnouncement') {
      const sheet = ensureSheet_('Announcements', ['Announcement ID', 'Track', 'Type', 'Title', 'Body', 'Author']);
      sheet.appendRow([
        payload.id || ('a_' + new Date().getTime()),
        payload.trackId || '',
        payload.kind || 'update',
        payload.title || '',
        payload.body || '',
        payload.authorName || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncAuditLog') {
      const sheet = ensureSheet_('Audit Log', ['Log ID', 'User', 'Role', 'Changed', 'Timestamp']);
      sheet.appendRow([
        payload.id || ('log_' + new Date().getTime()),
        payload.userName || '',
        payload.role || '',
        payload.changes || '',
        payload.timestamp || new Date().toISOString(),
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncMaterial') {
      const sheet = ensureSheet_('Materials', ['Material ID', 'Track', 'Category', 'Title', 'URL', 'Target Roles', 'Author']);
      sheet.appendRow([
        payload.id || ('mat_' + new Date().getTime()),
        payload.trackId || '',
        payload.category || 'other',
        payload.title || '',
        payload.url || '',
        (payload.targetRoles || ['all']).join(','),
        payload.authorName || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncBestSpotlight') {
      const sheet = ensureSheet_('Best Spotlight', ['Track', 'Type', 'Show Public', 'Ranked Names', 'Updated By']);
      sheet.appendRow([
        payload.trackId || '',
        payload.type || 'Best Members',
        payload.showPublic ? 'Yes' : 'No',
        (payload.rankedNames || []).join(' | '),
        payload.updatedBy || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncProgress') {
      const sheet = ensureSheet_('Progress', ['Progress ID', 'Track', 'Task ID', 'Student ID', 'Status', 'Submission Link']);
      sheet.appendRow([
        payload.id || '',
        payload.trackId || '',
        payload.taskId || '',
        payload.studentId || '',
        payload.status || '',
        payload.submissionLink || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncFeedback') {
      const sheet = ensureSheet_('Feedback', ['Feedback ID', 'Track', 'Task ID', 'Student ID', 'Text', 'Author']);
      sheet.appendRow([
        payload.id || ('fb_' + new Date().getTime()),
        payload.trackId || '',
        payload.taskId || '',
        payload.studentId || '',
        payload.text || '',
        payload.authorName || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncTicket') {
      const sheet = ensureSheet_('Support Tickets', ['Ticket ID', 'Author', 'Track', 'Title', 'Message', 'Status']);
      sheet.appendRow([
        payload.id || ('tk_' + new Date().getTime()),
        payload.authorName || '',
        payload.trackId || '',
        payload.title || '',
        payload.message || '',
        payload.status || 'Open',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncSessionEval') {
      const sheet = ensureSheet_('Session Evaluations', ['Eval ID', 'Session ID', 'Author ID', 'Content', 'Instructor', 'Interaction', 'Comment']);
      sheet.appendRow([
        payload.id || ('ev_' + new Date().getTime()),
        payload.sessionId || '',
        payload.authorId || '',
        payload.contentRating || '',
        payload.instructorRating || '',
        payload.interactionRating || '',
        payload.comment || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncJoinRequest') {
      const sheet = ensureSheet_('Join Requests', ['Request ID', 'Name', 'Email', 'Phone', 'Track', 'University', 'Status']);
      sheet.appendRow([
        payload.id || ('jr_' + new Date().getTime()),
        payload.name || '',
        payload.email || '',
        payload.phone || '',
        payload.trackId || '',
        payload.university || '',
        payload.status || 'pending',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncEvent') {
      const sheet = ensureSheet_('Events', ['Event ID', 'Title', 'Date', 'Location', 'Registration URL', 'Author']);
      sheet.appendRow([
        payload.id || ('evt_' + new Date().getTime()),
        payload.title || '',
        payload.date || '',
        payload.location || '',
        payload.registrationUrl || '',
        payload.authorName || '',
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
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

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sendCredentialEmail_(email, name, password, track) {
  const portalUrl = 'https://abdoemara175.github.io/GDGoC-Zagazig-Hub/';
  const subject = 'Welcome to GDG On Campus Zagazig (Season 5) — Your Portal Credentials';
  const safeName = escapeHtml_(name || 'Member');
  const safeTrack = escapeHtml_(track || 'Chapter');
  const safeEmail = escapeHtml_(email);
  const safePass = escapeHtml_(password);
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
    '<p style="margin:0 0 12px;color:#111827;line-height:1.5;">Hello <b>' + safeName + '</b>,</p>',
    '<p style="margin:0 0 16px;color:#374151;line-height:1.5;">We now have an official <b>GDG On Campus Zagazig Website</b> where you can follow your <b>tasks</b>, check <b>sessions</b>, track your <b>skills &amp; progress</b>, and log your <b>attendance</b> for <b>' + safeTrack + '</b>.</p>',
    '<div style="background:#fff;border:1.5px solid #231f2e;border-radius:12px;padding:14px;margin-bottom:16px;">',
    '<div style="font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Username / Email</div>',
    '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;background:#f3f4f6;padding:8px 10px;border-radius:8px;border:1px solid #d1d5db;">',
    '<span style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#111827;user-select:all;-webkit-user-select:all;">' + safeEmail + '</span>',
    '<a href="' + portalUrl + '#copy-user=' + encodeURIComponent(email) + '" style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:#231f2e;padding:5px 10px;border-radius:6px;text-decoration:none;">Copy Username</a>',
    '</div>',
    '<div style="margin-top:12px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;">Password</div>',
    '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;background:#eef2ff;padding:8px 10px;border-radius:8px;border:1px solid #c7d2fe;">',
    '<span style="font-family:Consolas,monospace;font-size:14px;font-weight:700;color:#4285F4;user-select:all;-webkit-user-select:all;">' + safePass + '</span>',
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
