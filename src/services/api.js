import {
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, EMAIL_DOMAIN, IS_LIVE, getSecondaryAuth, APPS_SCRIPT_URL } from '../config/firebase';
import { demoBackend, generateDefaultPassword } from './demoBackend';
import { TRACKS } from '../config/tracks';
import { isHrCoreTeam, isManagerialCoreAsMember } from '../utils/roleAccess';

export async function loginUser(usernameOrEmail, password) {
  if (!IS_LIVE) {
    return demoBackend.login(usernameOrEmail, password);
  }
  const raw = String(usernameOrEmail || '').trim().toLowerCase();
  const email = raw.includes('@') ? raw : `${raw}@${EMAIL_DOMAIN}`;
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, 'users', cred.user.uid));
  if (!snap.exists()) {
    await signOut(auth);
    throw new Error('ACCOUNT_NOT_PROVISIONED');
  }
  const profile = { id: snap.id, ...snap.data() };
  if (!profile.active) {
    // Allow login flow to render dedicated Fired / Inactive notice screen while Firestore rules block data access
    return profile;
  }
  return profile;
}

export async function logoutUser() {
  if (!IS_LIVE) return;
  await signOut(auth);
}

export async function fetchPortalData(user) {
  if (!IS_LIVE) {
    return demoBackend.getAll(user.id);
  }
  const isBoard = user.role === 'high_board';
  const isHrCore = isHrCoreTeam(user);
  const isLead = ['high_board', 'lead', 'co_lead'].includes(user.role) || isHrCore;
  const asMember = user.role === 'member' || isManagerialCoreAsMember(user);
  const hrCoreUnscoped = isHrCore && (user.trackIds || []).filter((t) => t !== 'hr').length === 0;
  const fullTrackScope = isBoard || hrCoreUnscoped;
  const trackIds = user.trackIds?.length ? user.trackIds : ['__none__'];

  const scopedQuery = (colName) =>
    fullTrackScope ? collection(db, colName) : query(collection(db, colName), where('trackId', 'in', trackIds.slice(0, 10)));

  const [tasksSnap, annSnap, sessSnap, matSnap] = await Promise.all([
    getDocs(
      fullTrackScope
        ? collection(db, 'tasks')
        : query(collection(db, 'tasks'), where('trackId', 'in', ['general', ...trackIds].slice(0, 10)))
    ),
    getDocs(
      fullTrackScope
        ? collection(db, 'announcements')
        : query(collection(db, 'announcements'), where('trackId', 'in', ['general', ...trackIds].slice(0, 10)))
    ),
    getDocs(
      fullTrackScope
        ? collection(db, 'sessions')
        : query(collection(db, 'sessions'), where('trackId', 'in', ['general', ...trackIds].slice(0, 10)))
    ),
    getDocs(
      fullTrackScope
        ? collection(db, 'materials')
        : query(collection(db, 'materials'), where('trackId', 'in', ['general', ...trackIds].slice(0, 10)))
    ),
  ]);

  const isTechCore = user.role === 'core_team' && !isHrCore && !isManagerialCoreAsMember(user);
  const progressQ = asMember
    ? query(collection(db, 'progress'), where('studentId', '==', user.id))
    : scopedQuery('progress');
  const progressSnap = isTechCore ? { docs: [] } : await getDocs(progressQ);

  let feedback = [];
  if (user.role !== 'core_team' || isHrCore) {
    const fbQ = asMember
      ? query(collection(db, 'feedback'), where('studentId', '==', user.id))
      : scopedQuery('feedback');
    const fbSnap = await getDocs(fbQ);
    feedback = fbSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  const bestMembers = {};
  const bestCoreTeam = {};
  await Promise.all(
    TRACKS.map(async (tr) => {
      try {
        const bmSnap = await getDoc(doc(db, 'tracks', tr.id, 'private', 'bestMembers'));
        if (bmSnap.exists()) bestMembers[tr.id] = bmSnap.data();
      } catch {
        // Hidden from non-track members when showBestMembers is false
      }
      try {
        const bcSnap = await getDoc(doc(db, 'tracks', tr.id, 'private', 'bestCoreTeam'));
        if (bcSnap.exists()) bestCoreTeam[tr.id] = bcSnap.data();
      } catch {
        // Hidden when showBestMembers is false
      }
    })
  );

  let users = [];
  if (fullTrackScope) {
    const uSnap = await getDocs(collection(db, 'users'));
    users = uSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else if (!asMember) {
    const uSnap = await getDocs(
      query(collection(db, 'users'), where('trackIds', 'array-contains-any', trackIds.slice(0, 10)))
    );
    users = uSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    users = [user];
  }

  const ticketsSnap = await getDocs(
    isBoard
      ? collection(db, 'supportTickets')
      : query(collection(db, 'supportTickets'), where('authorId', '==', user.id))
  );

  const evalSnap = await getDocs(
    isBoard
      ? collection(db, 'sessionFeedback')
      : query(collection(db, 'sessionFeedback'), where('authorId', '==', user.id))
  );

  let joinRequests = [];
  if (isBoard) {
    const jrSnap = await getDocs(collection(db, 'joinRequests'));
    joinRequests = jrSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else if (isLead) {
    const jrSnap = await getDocs(
      query(collection(db, 'joinRequests'), where('trackId', 'in', trackIds.slice(0, 10)))
    );
    joinRequests = jrSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  const isTrackLead = user.role === 'lead' || user.role === 'co_lead';
  const sessions = sessSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter(
      (s) =>
        isBoard ||
        (isTrackLead && s.trackId !== 'general' && trackIds.includes(s.trackId)) ||
        !s.targetRoles ||
        s.targetRoles.includes('all') ||
        s.targetRoles.includes(user.role)
    );

  const filterTargeted = (docs) =>
    docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((item) => {
        if (fullTrackScope) return true;
        const roleOk =
          !item.targetRoles?.length ||
          item.targetRoles.includes('all') ||
          item.targetRoles.includes(user.role);
        const trackOk =
          item.trackId === 'general' ||
          trackIds.includes(item.trackId) ||
          (item.targetTrackIds?.length && item.targetTrackIds.some((tid) => trackIds.includes(tid)));
        return roleOk && trackOk;
      });

  return {
    tasks: filterTargeted(tasksSnap.docs),
    announcements: filterTargeted(annSnap.docs),
    sessions,
    materials: filterTargeted(matSnap.docs),
    progress: progressSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    feedback,
    bestMembers,
    bestCoreTeam,
    users,
    supportTickets: ticketsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    sessionFeedback: evalSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    joinRequests,
    events: await fetchPublicEvents(),
  };
}

function mirrorToSheets(body) {
  if (!APPS_SCRIPT_URL) return;
  fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {});
}

export async function createTask(user, payload) {
  if (!IS_LIVE) return demoBackend.createTask(user.id, payload);
  const docData = {
    trackId: payload.trackId || 'general',
    title: payload.title,
    description: payload.description || '',
    links: payload.links || [],
    imageUrl: payload.imageUrl || '',
    deadline: payload.deadline,
    createdBy: user.id,
    createdByName: user.name,
    createdAt: serverTimestamp(),
  };
  if (payload.targetRoles?.length) docData.targetRoles = payload.targetRoles;
  if (payload.targetTrackIds?.length) docData.targetTrackIds = payload.targetTrackIds;
  const ref = await addDoc(collection(db, 'tasks'), docData);
  mirrorToSheets({
    action: 'syncTask',
    id: ref.id,
    trackId: payload.trackId,
    title: payload.title,
    deadline: payload.deadline,
    links: payload.links || [],
    createdByName: user.name,
  });
}

export async function deleteTask(user, taskId) {
  if (!IS_LIVE) return demoBackend.deleteTask(user.id, taskId);
  await deleteDoc(doc(db, 'tasks', taskId));
}

export async function setTaskProgress(user, payload) {
  if (!IS_LIVE) return demoBackend.setProgress(user.id, payload);
  const id = `${payload.taskId}_${user.id}`;
  await setDoc(doc(db, 'progress', id), {
    taskId: payload.taskId,
    trackId: payload.trackId,
    studentId: user.id,
    status: payload.status,
    submissionLink: payload.submissionLink || '',
    updatedAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncProgress',
    id,
    trackId: payload.trackId,
    taskId: payload.taskId,
    studentId: user.id,
    status: payload.status,
    submissionLink: payload.submissionLink || '',
  });
}

export async function addAnnouncement(user, payload) {
  if (!IS_LIVE) return demoBackend.addAnnouncement(user.id, payload);
  const docData = {
    trackId: payload.trackId || 'general',
    kind: payload.kind || 'update',
    title: payload.title,
    body: payload.body,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.title || user.role,
    authorTrack: (user.trackIds || []).join(', '),
    date: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
  };
  if (payload.targetRoles?.length) docData.targetRoles = payload.targetRoles;
  if (payload.targetTrackIds?.length) docData.targetTrackIds = payload.targetTrackIds;

  const ref = await addDoc(collection(db, 'announcements'), docData);
  mirrorToSheets({
    action: 'syncAnnouncement',
    id: ref.id,
    trackId: docData.trackId,
    kind: docData.kind,
    title: payload.title,
    body: payload.body,
    authorName: user.name,
  });
}

export async function addMaterial(user, payload) {
  if (!IS_LIVE) return demoBackend.addMaterial(user.id, payload);
  const items = Array.isArray(payload.items) ? payload.items.slice(0, 12) : [];
  const attachments = Array.isArray(payload.attachments) ? payload.attachments.slice(0, 5) : [];
  const primaryUrl = String(payload.url || items[0]?.url || '').trim();
  const docData = {
    trackId: payload.trackId || 'general',
    title: String(payload.title || '').trim(),
    category: payload.category || 'other',
    url: primaryUrl,
    notes: String(payload.notes || '').trim(),
    authorId: user.id,
    authorName: user.name,
    authorRole: user.title || user.role,
    authorTrack: (user.trackIds || []).join(', '),
    createdAt: serverTimestamp(),
  };
  if (items.length) docData.items = items;
  if (attachments.length) docData.attachments = attachments;
  if (payload.targetRoles?.length) docData.targetRoles = payload.targetRoles;
  if (payload.targetTrackIds?.length) docData.targetTrackIds = payload.targetTrackIds;
  const ref = await addDoc(collection(db, 'materials'), docData);
  mirrorToSheets({
    action: 'syncMaterial',
    id: ref.id,
    trackId: docData.trackId,
    category: docData.category,
    title: docData.title,
    url: docData.url,
    targetRoles: docData.targetRoles || ['all'],
    authorName: user.name,
  });
}

export async function deleteMaterial(user, materialId) {
  if (!IS_LIVE) return demoBackend.deleteMaterial(user.id, materialId);
  await deleteDoc(doc(db, 'materials', materialId));
}

export async function addSession(user, payload) {
  if (!IS_LIVE) return demoBackend.addSession(user.id, payload);
  const startTime = payload.startTime || payload.time || '';
  const endTime = payload.endTime || '';
  const ref = await addDoc(collection(db, 'sessions'), {
    trackId: payload.trackId,
    targetRoles: payload.targetRoles || ['all'],
    title: payload.title,
    link: payload.link,
    extraLinks: payload.extraLinks || [],
    date: payload.date,
    time: startTime,
    startTime,
    endTime,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.title || user.role,
    authorTrack: (user.trackIds || []).join(', '),
    createdAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncSession',
    id: ref.id,
    trackId: payload.trackId,
    targetRoles: payload.targetRoles || ['all'],
    title: payload.title,
    date: payload.date,
    startTime: payload.startTime || payload.time || '',
    endTime: payload.endTime || '',
    link: payload.link,
  });
}

export async function createSupportTicket(user, payload) {
  if (!IS_LIVE) return demoBackend.createTicket(user.id, payload);
  await addDoc(collection(db, 'supportTickets'), {
    authorId: user.id,
    authorName: user.name,
    subject: payload.subject,
    message: payload.message,
    status: 'open',
    createdAt: serverTimestamp(),
  });
}

export async function resolveSupportTicket(adminUser, ticketId, replyText) {
  if (!IS_LIVE) return demoBackend.resolveTicket(adminUser.id, ticketId, replyText);
  await updateDoc(doc(db, 'supportTickets', ticketId), {
    status: 'resolved',
    replyText: replyText || 'Resolved',
    resolvedBy: adminUser.id,
    resolvedByName: adminUser.name,
    resolvedAt: serverTimestamp(),
  });
}

export async function addSessionFeedback(user, payload) {
  if (!IS_LIVE) return demoBackend.addSessionFeedback(user.id, payload);
  const id = `${payload.sessionId}_${user.id}`;
  await setDoc(doc(db, 'sessionFeedback', id), {
    sessionId: payload.sessionId,
    authorId: user.id,
    contentRating: Number(payload.contentRating),
    instructorRating: Number(payload.instructorRating),
    interactionRating: Number(payload.interactionRating),
    comment: payload.comment || '',
    createdAt: serverTimestamp(),
  });
}

export async function addFeedback(user, payload) {
  if (!IS_LIVE) return demoBackend.addFeedback(user.id, payload);
  await addDoc(collection(db, 'feedback'), {
    trackId: payload.trackId,
    taskId: payload.taskId,
    studentId: payload.studentId,
    text: payload.text,
    authorId: user.id,
    authorName: user.name,
    date: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
  });
}

export async function saveBestMembers(user, trackId, payload) {
  if (!IS_LIVE) return demoBackend.setBestMembers(user.id, trackId, payload);
  await setDoc(doc(db, 'tracks', trackId, 'private', 'bestMembers'), {
    showBestMembers: Boolean(payload.showBestMembers),
    bestMemberIds: (payload.bestMemberIds || []).slice(0, 5),
    bestMemberNames: (payload.bestMemberNames || []).slice(0, 5),
    updatedBy: user.id,
    updatedAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncBestSpotlight',
    trackId,
    type: 'Best Members',
    showPublic: Boolean(payload.showBestMembers),
    rankedNames: (payload.bestMemberNames || payload.bestMemberIds || []).slice(0, 5),
    updatedBy: user.name,
  });
}

export async function saveBestCoreTeam(user, trackId, payload) {
  if (!IS_LIVE) return demoBackend.setBestCoreTeam(user.id, trackId, payload);
  await setDoc(doc(db, 'tracks', trackId, 'private', 'bestCoreTeam'), {
    showBestMembers: Boolean(payload.showBestMembers),
    bestMemberIds: (payload.bestMemberIds || []).slice(0, 5),
    bestMemberNames: (payload.bestMemberNames || []).slice(0, 5),
    updatedBy: user.id,
    updatedAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncBestSpotlight',
    trackId,
    type: 'Best Core Team',
    showPublic: Boolean(payload.showBestMembers),
    rankedNames: (payload.bestMemberNames || payload.bestMemberIds || []).slice(0, 5),
    updatedBy: user.name,
  });
}

export async function provisionUser(adminUser, payload) {
  if (!IS_LIVE) return demoBackend.createUser(adminUser.id, payload);
  const secAuth = getSecondaryAuth();
  const password =
    payload.password || generateDefaultPassword(payload.name, payload.phone);
  const cred = await createUserWithEmailAndPassword(secAuth, payload.email, password);
  const username =
    payload.username || payload.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  const userDoc = {
    name: payload.name,
    username,
    email: payload.email,
    ...(payload.phone ? { phone: String(payload.phone).trim() } : {}),
    role: payload.role,
    title: payload.title || payload.role,
    trackIds: payload.role === 'high_board' ? TRACKS.map((t) => t.id) : payload.trackIds || [],
    active: true,
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'users', cred.user.uid), userDoc);
  await signOut(secAuth);

  if (APPS_SCRIPT_URL) {
    await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'syncMember',
        name: payload.name,
        phone: payload.phone || '',
        email: payload.email,
        role: payload.role,
        track: (payload.trackIds || []).join(','),
        password,
        sendEmail: true,
      }),
    }).catch(() => {});
  }

  return { user: { id: cred.user.uid, ...userDoc }, generatedPassword: password };
}

export async function toggleUserActive(actorUser, targetUserId, active, fired = false, emailSent = undefined) {
  if (!IS_LIVE) return demoBackend.toggleUserActive(actorUser.id, targetUserId, active, fired, emailSent);
  const patch = {
    active: Boolean(active),
    fired: Boolean(fired),
  };
  if (typeof emailSent === 'boolean') patch.emailSent = emailSent;
  await updateDoc(doc(db, 'users', targetUserId), patch);
}

export async function batchToggleUserActive(
  actorUser,
  targetUserIds = [],
  active,
  fired = false,
  emailSent = undefined
) {
  if (!IS_LIVE) {
    for (const id of targetUserIds) {
      demoBackend.toggleUserActive(actorUser.id, id, active, fired, emailSent);
    }
    return;
  }
  const patch = {
    active: Boolean(active),
    fired: Boolean(fired),
  };
  if (typeof emailSent === 'boolean') patch.emailSent = emailSent;
  await Promise.allSettled(
    targetUserIds.map((id) => updateDoc(doc(db, 'users', id), patch))
  );
}

export async function batchUpdateUserPhones(actorUser, updates = []) {
  if (!IS_LIVE) {
    for (const { id, phone } of updates) {
      demoBackend.updateUserPhone?.(actorUser.id, id, phone);
    }
    return updates.length;
  }
  const results = await Promise.allSettled(
    updates.map(({ id, phone }) => updateDoc(doc(db, 'users', id), { phone: String(phone).trim() }))
  );
  return results.filter((r) => r.status === 'fulfilled').length;
}

export async function updateUserTracks(actorUser, targetUserId, trackIds) {
  if (!IS_LIVE) return demoBackend.updateUserTracks(actorUser.id, targetUserId, trackIds);
  const clean = Array.from(new Set((trackIds || []).map((t) => String(t).trim()).filter(Boolean)));
  await updateDoc(doc(db, 'users', targetUserId), { trackIds: clean });
}

export async function updateOwnCredentials(user, { newUsername, newPassword }) {
  if (!IS_LIVE) return demoBackend.updateOwnCredentials(user.id, { newUsername, newPassword });
  const changes = [];
  if (newUsername && newUsername.trim() && newUsername.trim() !== user.username) {
    await updateDoc(doc(db, 'users', user.id), { username: newUsername.trim().toLowerCase() });
    changes.push('username');
  }
  if (newPassword && newPassword.trim() && auth.currentUser) {
    await updatePassword(auth.currentUser, newPassword.trim());
    changes.push('password');
  }
  if (changes.length > 0) {
    const details = changes.join(' & ');
    await addDoc(collection(db, 'auditLogs'), {
      actorId: user.id,
      actorName: user.name,
      action: 'credentials_update',
      targetId: user.id,
      details,
      createdAt: serverTimestamp(),
    });
    mirrorToSheets({
      action: 'syncAuditLog',
      id: `cred_${user.id}_${Date.now()}`,
      userName: user.name,
      role: user.role,
      changes: details,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    if (changes.includes('password') && user.email && APPS_SCRIPT_URL) {
      sendEmailViaAppsScript({
        to: user.email,
        subject: 'Password Changed — GDG On Campus Zagazig (Season 5)',
        body: [
          `Hello ${user.name || 'Member'},`,
          'Your password for GDG On Campus Zagazig (Season 5 Hub) has been changed successfully.',
          'Portal: https://abdoemara175.github.io/GDGoC-Zagazig-Hub/',
          'Abdelrahman Emara — Chapter Lead, GDG On Campus Zagazig',
        ].join('\n'),
      }).catch(() => {});
    }
  }
}

export async function sendEmailViaAppsScript({ to, subject, body, htmlBody }) {
  if (!APPS_SCRIPT_URL) {
    throw new Error('APPS_SCRIPT_NOT_CONFIGURED');
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      signal: ctrl.signal,
      body: JSON.stringify({
        action: 'sendEmail',
        to: String(to || '').trim(),
        subject,
        body,
        ...(htmlBody ? { htmlBody } : {}),
      }),
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function submitJoinRequest(payload) {
  if (!IS_LIVE) return demoBackend.submitJoinRequest(payload);
  const docRef = await addDoc(collection(db, 'joinRequests'), {
    name: String(payload.name || '').trim(),
    email: String(payload.email || '').trim(),
    phone: String(payload.phone || '').trim(),
    university: String(payload.university || '').trim(),
    faculty: String(payload.faculty || '').trim(),
    major: String(payload.major || '').trim(),
    academicYear: String(payload.academicYear || '').trim(),
    trackId: String(payload.trackId || 'ai'),
    note: String(payload.note || '').trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncJoinRequest',
    id: docRef.id,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    trackId: payload.trackId || 'ai',
    university: payload.university,
    status: 'pending',
  });
  return { id: docRef.id };
}

export async function reviewJoinRequest(user, reqId, status) {
  if (!IS_LIVE) return demoBackend.reviewJoinRequest(user.id, reqId, status);
  await updateDoc(doc(db, 'joinRequests', reqId), { status });
}

export async function fetchPublicEvents() {
  if (!IS_LIVE) return demoBackend.getPublicEvents();
  const snap = await getDocs(query(collection(db, 'events'), where('active', '==', true)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribePublicEvents(onUpdate) {
  if (!IS_LIVE) {
    onUpdate(demoBackend.getPublicEvents());
    return () => {};
  }
  const q = query(collection(db, 'events'), where('active', '==', true));
  return onSnapshot(
    q,
    (snap) => onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => {}
  );
}

export async function createEvent(user, payload) {
  if (!IS_LIVE) return demoBackend.createEvent(user.id, payload);
  const ref = await addDoc(collection(db, 'events'), {
    title: String(payload.title || '').trim(),
    brief: String(payload.brief || '').trim(),
    registrationMethod: String(payload.registrationMethod || '').trim(),
    registrationUrl: String(payload.registrationUrl || '').trim(),
    imageUrl: String(payload.imageUrl || '').trim(),
    active: true,
    authorId: user.id,
    authorName: user.name,
    createdAt: serverTimestamp(),
  });
  mirrorToSheets({
    action: 'syncEvent',
    id: ref.id,
    title: payload.title,
    date: new Date().toISOString().slice(0, 10),
    location: payload.registrationMethod || '',
    registrationUrl: payload.registrationUrl || '',
    authorName: user.name,
  });
}

export async function deleteEvent(user, eventId) {
  if (!IS_LIVE) return demoBackend.deleteEvent(user.id, eventId);
  await deleteDoc(doc(db, 'events', eventId));
}

export async function updateUserPresence(userId, online) {
  if (!userId) return;
  if (!IS_LIVE) {
    demoBackend.updatePresence(userId, online);
    return;
  }
  try {
    await updateDoc(doc(db, 'users', userId), {
      online: Boolean(online),
      lastSeenAt: serverTimestamp(),
    });
  } catch {
    // Presence heartbeat is best-effort; ignore transient network/auth errors.
  }
}
