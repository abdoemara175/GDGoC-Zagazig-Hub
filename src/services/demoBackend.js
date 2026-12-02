import { TRACKS } from '../config/tracks';

const STORAGE_KEY = 'gdgoc_zagazig_s5_demo_v1';

const iso = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
};

/**
 * Generates default password per Chapter Lead rule:
 * FirstName (lowercase) + mixed 3 digits from Phone.
 */
export function generateDefaultPassword(fullName, phone) {
  const firstName = (String(fullName || 'user').trim().split(/\s+/)[0] || 'user').toLowerCase();
  const phoneDigits = String(phone || '').replace(/\D/g, '');
  const p4 = phoneDigits.slice(-4).padStart(4, '0');
  return `${firstName}${p4[3]}${p4[0]}${p4[2]}`;
}

export function createSeedDb() {
  const allTrackIds = TRACKS.map((t) => t.id);
  return {
    users: [
      {
        id: 'u_chapter_lead',
        name: 'Abdelrhman Emara',
        username: 'abdo',
        email: 'abdoemara.175@gmail.com',
        password: '123456',
        role: 'high_board',
        title: 'Chapter Lead',
        trackIds: allTrackIds,
        active: true,
      },
      {
        id: 'u_tech_lead',
        name: 'Ahmed Naguib',
        username: 'naguib',
        email: 'naguib@gdg-zagazig.app',
        password: 'demo123',
        role: 'high_board',
        title: 'Technical Lead',
        trackIds: allTrackIds,
        active: true,
      },
      {
        id: 'u_tech_colead',
        name: 'Mohammed Abdullah',
        username: 'mabdullah',
        email: 'mabdullah@gdg-zagazig.app',
        password: 'demo123',
        role: 'high_board',
        title: 'Technical Co-Lead',
        trackIds: allTrackIds,
        active: true,
      },
      {
        id: 'u_mgr_lead',
        name: 'Ahmed Badereldin',
        username: 'bader',
        email: 'bader@gdg-zagazig.app',
        password: 'demo123',
        role: 'high_board',
        title: 'Managerial Lead',
        trackIds: allTrackIds,
        active: true,
      },
      {
        id: 'u_ai_lead',
        name: 'Amany Mohammed',
        username: 'amany',
        email: 'amany@gdg-zagazig.app',
        password: 'demo123',
        role: 'lead',
        title: 'AI Co-Lead',
        trackIds: ['ai'],
        active: true,
      },
      {
        id: 'u_fe_lead',
        name: 'Mohamed Wael',
        username: 'wael',
        email: 'wael@gdg-zagazig.app',
        password: 'demo123',
        role: 'lead',
        title: 'Frontend Lead',
        trackIds: ['frontend'],
        active: true,
      },
      {
        id: 'u_core_ai',
        name: 'Omar Khaled',
        username: 'omar_core',
        email: 'omar_core@gdg-zagazig.app',
        password: 'demo123',
        role: 'core_team',
        title: 'AI Core Team',
        trackIds: ['ai'],
        active: true,
      },
      {
        id: 'u_mem_ai_1',
        name: 'Sara Hassan',
        username: 'sara',
        email: 'sara@gdg-zagazig.app',
        password: 'demo123',
        role: 'member',
        title: 'AI Member',
        trackIds: ['ai'],
        active: true,
      },
      {
        id: 'u_mem_ai_2',
        name: 'Youssef Adel',
        username: 'youssef',
        email: 'youssef@gdg-zagazig.app',
        password: 'demo123',
        role: 'member',
        title: 'AI Member',
        trackIds: ['ai'],
        active: true,
      },
      { id: 'u_test1', name: 'Test 1 (High Board)', username: 'test1', email: 'test1@gdg-zagazig.app', password: 'test', role: 'high_board', title: 'High Board', trackIds: allTrackIds, active: true },
      { id: 'u_test2', name: 'Test 2 (Lead)', username: 'test2', email: 'test2@gdg-zagazig.app', password: 'test', role: 'lead', title: 'AI Lead', trackIds: ['ai'], active: true },
      { id: 'u_test3', name: 'Test 3 (Co-Lead)', username: 'test3', email: 'test3@gdg-zagazig.app', password: 'test', role: 'co_lead', title: 'AI Co-Lead', trackIds: ['ai'], active: true },
      { id: 'u_test4', name: 'Test 4 (Core Team)', username: 'test4', email: 'test4@gdg-zagazig.app', password: 'test', role: 'core_team', title: 'AI Core Team', trackIds: ['ai'], active: true },
      { id: 'u_test5', name: 'Test 5 (Member)', username: 'test5', email: 'test5@gdg-zagazig.app', password: 'test', role: 'member', title: 'AI Member', trackIds: ['ai'], active: true },
    ],
    bestMembers: {
      ai: { showBestMembers: true, bestMemberIds: ['u_mem_ai_1', 'u_mem_ai_2'] },
    },
    tasks: [
      {
        id: 't1',
        trackId: 'ai',
        title: 'Linear Regression from Scratch',
        description: 'Implement gradient descent in NumPy and plot the loss curve.',
        links: ['https://numpy.org/doc/stable/'],
        deadline: iso(4),
        createdBy: 'u_ai_lead',
        createdByName: 'Amany Mohammed',
      },
      {
        id: 't2',
        trackId: 'frontend',
        title: 'Build a Responsive Landing Card',
        description: 'Use Tailwind CSS Grid & Flexbox with RTL support.',
        links: ['https://tailwindcss.com/docs'],
        deadline: iso(6),
        createdBy: 'u_fe_lead',
        createdByName: 'Mohamed Wael',
      },
    ],
    progress: [
      {
        id: 't1_u_mem_ai_1',
        taskId: 't1',
        trackId: 'ai',
        studentId: 'u_mem_ai_1',
        status: 'Done',
        submissionLink: 'https://github.com/example/linear-reg',
      },
      {
        id: 't1_u_mem_ai_2',
        taskId: 't1',
        trackId: 'ai',
        studentId: 'u_mem_ai_2',
        status: 'In progress',
        submissionLink: '',
      },
    ],
    feedback: [
      {
        id: 'f1',
        trackId: 'ai',
        taskId: 't1',
        studentId: 'u_mem_ai_1',
        text: 'Clean vectorized implementation! Great work on the convergence plot.',
        authorId: 'u_ai_lead',
        authorName: 'Amany Mohammed',
        date: iso(-1),
      },
    ],
    announcements: [
      {
        id: 'a1',
        trackId: 'ai',
        title: 'Session 2 Slides Uploaded',
        body: 'Review the NumPy notebook before Thursday’s workshop.',
        authorId: 'u_core_ai',
        authorName: 'Omar Khaled',
        date: iso(-1),
      },
    ],
    sessions: [
      {
        id: 's1',
        trackId: 'general',
        targetRoles: ['all'],
        title: 'GDGoC Zagazig S5 Kickoff (Google Meet)',
        link: 'https://meet.google.com/abc-defg-hij',
        extraLinks: [],
        date: iso(2),
        time: '20:00',
        authorId: 'u_chapter_lead',
        authorName: 'Abdelrahman Emara',
      },
      {
        id: 's2',
        trackId: 'ai',
        targetRoles: ['core_team', 'member'],
        title: 'Intro to Machine Learning & Python',
        link: 'https://meet.google.com/xyz-uvwx-rst',
        extraLinks: ['https://colab.research.google.com/'],
        date: iso(3),
        time: '19:00',
        authorId: 'u_ai_lead',
        authorName: 'Amany Mohammed',
      },
    ],
    supportTickets: [
      {
        id: 'tk1',
        authorId: 'u_mem_ai_1',
        authorName: 'Sara Hassan',
        subject: 'Colab access issue',
        message: 'Need permission to view the shared AI dataset folder.',
        status: 'open',
        replyText: '',
        resolvedBy: '',
        resolvedByName: '',
      },
    ],
    sessionFeedback: [],
    joinRequests: [],
    events: [],
    auditLogs: [],
  };
}

export class DemoBackend {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
    this.storage = storage;
    this.mem = null;
  }

  load() {
    if (this.storage) {
      try {
        const raw = this.storage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore parse errors and re-seed
      }
    } else if (this.mem) {
      return this.mem;
    }
    const seed = createSeedDb();
    this.save(seed);
    return seed;
  }

  save(db) {
    if (this.storage) {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(db));
    } else {
      this.mem = db;
    }
  }

  login(usernameOrEmail, password) {
    const db = this.load();
    const key = String(usernameOrEmail || '').trim().toLowerCase();
    const user = db.users.find(
      (u) => (u.username.toLowerCase() === key || u.email.toLowerCase() === key) && u.password === password
    );
    if (!user) throw new Error('INVALID_CREDENTIALS');
    const { password: _p, ...safeUser } = user;
    return safeUser;
  }

  _requireUser(db, uid) {
    const u = db.users.find((x) => x.id === uid && x.active);
    if (!u) throw new Error('UNAUTHORIZED');
    return u;
  }

  _canAccessTrack(user, trackId) {
    return user.role === 'high_board' || user.trackIds.includes(trackId);
  }

  _isLeadOrBoard(user, trackId = null) {
    if (user.role === 'high_board') return true;
    const eff = trackId && user.trackRoles?.[trackId] ? user.trackRoles[trackId] : user.role;
    return ['high_board', 'lead', 'co_lead'].includes(eff);
  }

  _roleInTrack(user, trackId) {
    if (user.role === 'high_board') return 'high_board';
    return user.trackRoles?.[trackId] || user.role;
  }

  getAll(uid) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    const isBoard = user.role === 'high_board';
    const isLead = this._isLeadOrBoard(user);

    const tasks = db.tasks.filter((t) => this._canAccessTrack(user, t.trackId));
    const announcements = db.announcements.filter((a) => this._canAccessTrack(user, a.trackId));
    const isTrackLead = user.role === 'lead' || user.role === 'co_lead';
    const sessions = db.sessions.filter((s) => {
      const trackOk = s.trackId === 'general' || this._canAccessTrack(user, s.trackId);
      const roleOk =
        isBoard ||
        (isTrackLead && s.trackId !== 'general' && user.trackIds.includes(s.trackId)) ||
        !s.targetRoles ||
        s.targetRoles.includes('all') ||
        s.targetRoles.includes(user.role);
      return trackOk && roleOk;
    });
    const progress = db.progress.filter((p) => {
      if (!this._canAccessTrack(user, p.trackId)) return false;
      if (user.role === 'member') return p.studentId === user.id;
      return true;
    });

    // Core Team has ZERO access to feedback or Best Members
    const feedback =
      user.role === 'core_team'
        ? []
        : db.feedback.filter((f) => {
            if (!this._canAccessTrack(user, f.trackId)) return false;
            if (user.role === 'member') return f.studentId === user.id;
            return true;
          });

    const bestMembers = {};
    if (isLead) {
      for (const [tid, val] of Object.entries(db.bestMembers || {})) {
        if (isBoard || user.trackIds.includes(tid)) {
          bestMembers[tid] = val;
        }
      }
    }

    const users = isBoard
      ? db.users.map(({ password: _p, ...u }) => u)
      : user.role === 'member'
      ? [{ ...user, password: '' }]
      : db.users
          .filter((u) => u.trackIds.some((tid) => user.trackIds.includes(tid)))
          .map(({ password: _p, ...u }) => u);

    const supportTickets = (db.supportTickets || []).filter(
      (tk) => isBoard || tk.authorId === user.id
    );
    const sessionFeedback = (db.sessionFeedback || []).filter(
      (ev) => isBoard || ev.authorId === user.id
    );

    const materials = (db.materials || []).filter(
      (m) => m.trackId === 'general' || this._canAccessTrack(user, m.trackId)
    );
    const bestCoreTeam = {};
    if (isLead) {
      for (const [tid, val] of Object.entries(db.bestCoreTeam || {})) {
        if (isBoard || user.trackIds.includes(tid)) {
          bestCoreTeam[tid] = val;
        }
      }
    }

    return {
      tasks,
      announcements,
      sessions,
      materials,
      progress,
      feedback,
      bestMembers,
      bestCoreTeam,
      users,
      supportTickets,
      sessionFeedback,
      joinRequests:
        user.role === 'high_board'
          ? db.joinRequests || []
          : ['lead', 'co_lead'].includes(user.role)
          ? (db.joinRequests || []).filter((r) => user.trackIds.includes(r.trackId))
          : [],
      events: db.events || [],
      auditLogs: isBoard ? db.auditLogs || [] : [],
    };
  }

  createTask(uid, payload) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    const effRole = this._roleInTrack(user, payload.trackId);
    if (effRole === 'member' || !this._canAccessTrack(user, payload.trackId)) {
      throw new Error('FORBIDDEN');
    }
    const task = {
      id: 't_' + Math.random().toString(36).slice(2, 9),
      trackId: payload.trackId,
      title: payload.title,
      description: payload.description || '',
      links: payload.links || [],
      imageUrl: payload.imageUrl || '',
      deadline: payload.deadline,
      createdBy: user.id,
      createdByName: user.name,
    };
    db.tasks.unshift(task);
    this.save(db);
    return task;
  }

  deleteTask(uid, taskId) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (user.role === 'member' || !this._canAccessTrack(user, task.trackId)) throw new Error('FORBIDDEN');
    if (user.role === 'core_team' && task.createdBy !== user.id) throw new Error('FORBIDDEN');
    db.tasks = db.tasks.filter((t) => t.id !== taskId);
    db.progress = db.progress.filter((p) => p.taskId !== taskId);
    db.feedback = db.feedback.filter((f) => f.taskId !== taskId);
    this.save(db);
  }

  setProgress(uid, { taskId, trackId, status, submissionLink = '' }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._canAccessTrack(user, trackId)) throw new Error('FORBIDDEN');
    const id = `${taskId}_${user.id}`;
    const existing = db.progress.find((p) => p.id === id);
    if (existing) {
      existing.status = status;
      existing.submissionLink = submissionLink;
    } else {
      db.progress.push({ id, taskId, trackId, studentId: user.id, status, submissionLink });
    }
    this.save(db);
  }

  addAnnouncement(uid, { trackId, title, body, kind = 'update', targetRoles = ['all'], targetTrackIds }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (user.role === 'member') throw new Error('FORBIDDEN');
    if (trackId === 'general' && user.role !== 'high_board') throw new Error('FORBIDDEN');
    if (trackId !== 'general' && !this._canAccessTrack(user, trackId)) throw new Error('FORBIDDEN');
    db.announcements.unshift({
      id: 'a_' + Math.random().toString(36).slice(2, 9),
      trackId,
      kind,
      targetRoles,
      ...(targetTrackIds?.length ? { targetTrackIds } : {}),
      title,
      body,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.title || user.role,
      authorTrack: (user.trackIds || []).join(', '),
      date: iso(0),
    });
    this.save(db);
  }

  addMaterial(uid, { trackId, title, category = 'other', url = '', items = [], attachments = [], notes = '', targetRoles = ['all'], targetTrackIds }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (user.role === 'member') throw new Error('FORBIDDEN');
    if (trackId === 'general' && user.role !== 'high_board') throw new Error('FORBIDDEN');
    if (trackId !== 'general' && !this._canAccessTrack(user, trackId)) throw new Error('FORBIDDEN');
    db.materials = db.materials || [];
    db.materials.unshift({
      id: 'm_' + Math.random().toString(36).slice(2, 9),
      trackId,
      title,
      category,
      url: url || items[0]?.url || '',
      ...(items?.length ? { items } : {}),
      ...(attachments?.length ? { attachments } : {}),
      notes,
      targetRoles,
      ...(targetTrackIds?.length ? { targetTrackIds } : {}),
      authorId: user.id,
      authorName: user.name,
      authorRole: user.title || user.role,
      authorTrack: (user.trackIds || []).join(', '),
    });
    this.save(db);
  }

  deleteMaterial(uid, materialId) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    db.materials = db.materials || [];
    const target = db.materials.find((m) => m.id === materialId);
    if (!target) return;
    if (user.role === 'member' || (user.role === 'core_team' && target.authorId !== user.id)) {
      throw new Error('FORBIDDEN');
    }
    db.materials = db.materials.filter((m) => m.id !== materialId);
    this.save(db);
  }

  addSession(uid, { trackId, title, link, extraLinks = [], date, time, targetRoles = ['all'] }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (user.role === 'member') throw new Error('FORBIDDEN');
    if (trackId === 'general' && user.role !== 'high_board') throw new Error('FORBIDDEN');
    if (trackId !== 'general' && !this._canAccessTrack(user, trackId)) throw new Error('FORBIDDEN');
    db.sessions.unshift({
      id: 's_' + Math.random().toString(36).slice(2, 9),
      trackId,
      targetRoles,
      title,
      link,
      extraLinks,
      date,
      time: time || '',
      authorId: user.id,
      authorName: user.name,
    });
    this.save(db);
  }

  createTicket(uid, { subject, message }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    db.supportTickets = db.supportTickets || [];
    db.supportTickets.unshift({
      id: 'tk_' + Math.random().toString(36).slice(2, 9),
      authorId: user.id,
      authorName: user.name,
      subject,
      message,
      status: 'open',
      replyText: '',
      resolvedBy: '',
      resolvedByName: '',
    });
    this.save(db);
  }

  resolveTicket(uid, ticketId, replyText) {
    const db = this.load();
    const admin = this._requireUser(db, uid);
    if (admin.role !== 'high_board') throw new Error('FORBIDDEN');
    const tk = (db.supportTickets || []).find((x) => x.id === ticketId);
    if (!tk) throw new Error('NOT_FOUND');
    if (tk.status === 'resolved') throw new Error('ALREADY_RESOLVED');
    tk.status = 'resolved';
    tk.replyText = replyText || 'Resolved';
    tk.resolvedBy = admin.id;
    tk.resolvedByName = admin.name;
    this.save(db);
  }

  addSessionFeedback(uid, { sessionId, contentRating, instructorRating, interactionRating, comment = '' }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    db.sessionFeedback = db.sessionFeedback || [];
    const id = `${sessionId}_${user.id}`;
    if (db.sessionFeedback.some((x) => x.id === id)) return;
    db.sessionFeedback.unshift({
      id,
      sessionId,
      authorId: user.id,
      contentRating: Number(contentRating),
      instructorRating: Number(instructorRating),
      interactionRating: Number(interactionRating),
      comment,
    });
    this.save(db);
  }

  addFeedback(uid, { trackId, taskId, studentId, text }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._isLeadOrBoard(user, trackId) || !this._canAccessTrack(user, trackId)) {
      throw new Error('FORBIDDEN');
    }
    db.feedback.unshift({
      id: 'f_' + Math.random().toString(36).slice(2, 9),
      trackId,
      taskId,
      studentId,
      text,
      authorId: user.id,
      authorName: user.name,
      date: iso(0),
    });
    this.save(db);
  }

  setBestMembers(uid, trackId, { showBestMembers, bestMemberIds, bestMemberNames = [] }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._isLeadOrBoard(user) || !this._canAccessTrack(user, trackId)) {
      throw new Error('FORBIDDEN');
    }
    if (bestMemberIds.length > 5) throw new Error('MAX_FIVE_BEST_MEMBERS');
    db.bestMembers = db.bestMembers || {};
    db.bestMembers[trackId] = { showBestMembers: Boolean(showBestMembers), bestMemberIds, bestMemberNames };
    this.save(db);
  }

  setBestCoreTeam(uid, trackId, { showBestMembers, bestMemberIds, bestMemberNames = [] }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._isLeadOrBoard(user) || !this._canAccessTrack(user, trackId)) {
      throw new Error('FORBIDDEN');
    }
    if (bestMemberIds.length > 5) throw new Error('MAX_FIVE_BEST_MEMBERS');
    db.bestCoreTeam = db.bestCoreTeam || {};
    db.bestCoreTeam[trackId] = { showBestMembers: Boolean(showBestMembers), bestMemberIds, bestMemberNames };
    this.save(db);
  }

  createUser(uid, payload) {
    const db = this.load();
    const admin = this._requireUser(db, uid);
    if (admin.role !== 'high_board') throw new Error('FORBIDDEN');
    const password =
      payload.password || generateDefaultPassword(payload.name, payload.phone);
    const username =
      payload.username || payload.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const newUser = {
      id: 'u_' + Math.random().toString(36).slice(2, 9),
      name: payload.name,
      username,
      email: payload.email,
      password,
      role: payload.role,
      title: payload.title || payload.role,
      trackIds: payload.role === 'high_board' ? TRACKS.map((t) => t.id) : payload.trackIds || [],
      active: true,
    };
    db.users.push(newUser);
    this.save(db);
    const { password: _p, ...safe } = newUser;
    return { user: safe, generatedPassword: password };
  }

  toggleUserActive(uid, targetUserId, active, fired = false, emailSent = undefined) {
    const db = this.load();
    const actor = this._requireUser(db, uid);
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('NOT_FOUND');
    if (target.title === 'Chapter Lead' && actor.id !== target.id) throw new Error('FORBIDDEN');
    if (actor.role !== 'high_board') {
      if (actor.role !== 'lead' || !['core_team', 'member'].includes(target.role)) {
        throw new Error('FORBIDDEN');
      }
      if (!target.trackIds.some((tid) => actor.trackIds.includes(tid))) {
        throw new Error('FORBIDDEN');
      }
    }
    target.active = Boolean(active);
    target.fired = Boolean(fired);
    if (typeof emailSent === 'boolean') target.emailSent = emailSent;
    this.save(db);
  }

  updateUserPhone(uid, targetUserId, phone) {
    const db = this.load();
    const actor = this._requireUser(db, uid);
    if (actor.role !== 'high_board') throw new Error('FORBIDDEN');
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) return;
    target.phone = String(phone || '').trim();
    this.save(db);
  }

  updateUserTracks(uid, targetUserId, trackIds) {
    const db = this.load();
    const actor = this._requireUser(db, uid);
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('USER_NOT_FOUND');
    const isHrLead = ['lead', 'co_lead'].includes(actor.role) && (actor.trackIds || []).includes('hr');
    if (actor.role !== 'high_board' && !(isHrLead && target.role === 'core_team' && (target.trackIds || []).includes('hr'))) {
      throw new Error('FORBIDDEN');
    }
    target.trackIds = Array.from(new Set((trackIds || []).map((t) => String(t).trim()).filter(Boolean)));
    this.save(db);
  }

  updateOwnCredentials(uid, { newUsername, newPassword }) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    const changes = [];
    if (newUsername && newUsername.trim() && newUsername.trim() !== user.username) {
      user.username = newUsername.trim().toLowerCase();
      changes.push('username');
    }
    if (newPassword && newPassword.trim()) {
      user.password = newPassword.trim();
      changes.push('password');
    }
    if (changes.length > 0) {
      db.auditLogs = db.auditLogs || [];
      db.auditLogs.unshift({
        id: 'log_' + Math.random().toString(36).slice(2, 9),
        userId: user.id,
        userName: user.name,
        role: user.role,
        changes: changes.join(' & '),
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
      this.save(db);
    }
  }

  submitJoinRequest(payload) {
    const db = this.load();
    db.joinRequests = db.joinRequests || [];
    const req = {
      id: 'jr_' + Math.random().toString(36).slice(2, 9),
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
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.joinRequests.unshift(req);
    this.save(db);
    return req;
  }

  reviewJoinRequest(uid, reqId, status) {
    const db = this.load();
    const actor = this._requireUser(db, uid);
    db.joinRequests = db.joinRequests || [];
    const req = db.joinRequests.find((r) => r.id === reqId);
    if (!req) throw new Error('NOT_FOUND');
    if (actor.role !== 'high_board') {
      if (!['lead', 'co_lead'].includes(actor.role) || !actor.trackIds.includes(req.trackId)) {
        throw new Error('FORBIDDEN');
      }
    }
    if (!['approved', 'rejected'].includes(status)) throw new Error('INVALID_STATUS');
    req.status = status;
    this.save(db);
  }

  _canManageEvents(user) {
    if (user.role === 'high_board') return true;
    return user.role === 'lead' && (user.trackIds || []).some((t) => t === 'hr' || t === 'branding');
  }

  getPublicEvents() {
    const db = this.load();
    return (db.events || []).filter((e) => e.active !== false);
  }

  createEvent(uid, payload) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._canManageEvents(user)) throw new Error('FORBIDDEN');
    db.events = db.events || [];
    const ev = {
      id: 'ev_' + Math.random().toString(36).slice(2, 9),
      title: String(payload.title || '').trim(),
      brief: String(payload.brief || '').trim(),
      registrationMethod: String(payload.registrationMethod || '').trim(),
      registrationUrl: String(payload.registrationUrl || '').trim(),
      imageUrl: String(payload.imageUrl || '').trim(),
      active: true,
      authorId: user.id,
      authorName: user.name,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.events.unshift(ev);
    this.save(db);
    return ev;
  }

  deleteEvent(uid, eventId) {
    const db = this.load();
    const user = this._requireUser(db, uid);
    if (!this._canManageEvents(user)) throw new Error('FORBIDDEN');
    db.events = (db.events || []).filter((e) => e.id !== eventId);
    this.save(db);
  }

  updatePresence(uid, online) {
    const db = this.load();
    const u = db.users.find((x) => x.id === uid);
    if (!u) return;
    u.online = Boolean(online);
    u.lastSeenAt = new Date().toISOString();
    this.save(db);
  }
}

export const demoBackend = new DemoBackend();
