import { useState } from 'react';
import { ArrowLeft, ExternalLink, Users, Award, UserPlus, CheckCircle2 } from 'lucide-react';
import { TRACKS } from '../config/tracks';
import { CHAPTER_INFO, HIGH_BOARD_LIST, TRACK_LEADS_LIST, TRACK_BRIEFS } from '../config/guestData';
import { useLanguage } from '../context/LanguageContext';
import { submitJoinRequest } from '../services/api';
import { validateJoinRequest } from '../utils/formValidation';

const UNIVERSITIES = ['Zagazig University', 'Zagazig National University', 'El Obour Institute', 'Other'];
const FACULTIES = ['Engineering', 'Computer and Information', 'Science', 'Education', 'Other'];
const ACADEMIC_YEARS = ['Preparatory Year', '1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];

export default function GuestPage({ onBackToLogin }) {
  const { lang, t, toggleLang, theme, toggleTheme } = useLanguage();
  const info = CHAPTER_INFO[lang] || CHAPTER_INFO.en;
  const [joinForm, setJoinForm] = useState({
    name: '',
    email: '',
    phone: '',
    university: UNIVERSITIES[0],
    faculty: FACULTIES[1],
    major: '',
    academicYear: ACADEMIC_YEARS[1],
    trackId: 'ai',
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [joinErr, setJoinErr] = useState('');

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setJoinErr('');
    const check = validateJoinRequest(joinForm, lang);
    if (!check.ok) {
      setJoinErr(check.error);
      return;
    }
    setSubmitting(true);
    try {
      await submitJoinRequest({ ...joinForm, email: check.email, phone: check.normalizedPhone });
      setSubmitted(true);
      setJoinForm({
        name: '',
        email: '',
        phone: '',
        university: UNIVERSITIES[0],
        faculty: FACULTIES[1],
        major: '',
        academicYear: ACADEMIC_YEARS[1],
        trackId: 'ai',
        note: '',
      });
    } catch (err) {
      setJoinErr(err.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Top Bar */}
      <header className="paper-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
            alt="GDG On Campus Zagazig"
            className="w-12 h-12 rounded-full object-cover border-2 border-[var(--ink)]"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl leading-none">{info.title}</h1>
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FBBC04] text-[#231f2e] border border-[#231f2e]">
                {t('guestBadge')}
              </span>
            </div>
            <p className="text-xs font-bold text-[var(--mute)] mt-1">{info.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleLang} className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs">
            {t('langSwitch')}
          </button>
          <button type="button" onClick={toggleTheme} className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs">
            {theme === 'light' ? t('themeDark') : t('themeLight')}
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="paper-btn bg-[#4285F4] text-white px-4 py-1.5 text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            {t('backToLogin')}
          </button>
        </div>
      </header>

      {/* Who We Are */}
      <section className="paper-card p-6 border-s-8 border-s-[#4285F4] space-y-2">
        <h2 className="font-display text-2xl">{t('aboutChapter')}</h2>
        <p className="text-sm sm:text-base font-semibold leading-relaxed text-[var(--mute)]">{info.about}</p>
      </section>

      {/* Guest-Only Request to Join */}
      <section className="paper-card p-6 border-s-8 border-s-[#34A853] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-2xl flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-[#34A853]" />
            {lang === 'ar' ? 'طلب الانضمام للشابتر (للضيوف)' : 'Request to Join Chapter (Guests)'}
          </h2>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#34A853]/15 text-[#34A853] border border-[#34A853]">
            {lang === 'ar' ? 'اختر التراك / اللجنة' : 'Choose Your Community'}
          </span>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border-2 border-[#34A853] flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#34A853]">
              <CheckCircle2 className="w-5 h-5" />
              {lang === 'ar'
                ? 'تم إرسال طلب الانضمام بنجاح! هيراجعه الـ High Board وليد التراك.'
                : 'Your join request has been submitted! High Board & Track Leads will review it.'}
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="paper-btn bg-[var(--paper-sm)] px-3 py-1 text-xs"
            >
              {lang === 'ar' ? 'إرسال طلب آخر' : 'Submit Another'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleJoinSubmit} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('name')} *</label>
              <input
                required
                value={joinForm.name}
                onChange={(e) => setJoinForm({ ...joinForm, name: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('email')} *</label>
              <input
                required
                type="email"
                dir="ltr"
                value={joinForm.email}
                onChange={(e) => setJoinForm({ ...joinForm, email: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('phone')} *</label>
              <input
                required
                dir="ltr"
                value={joinForm.phone}
                onChange={(e) => setJoinForm({ ...joinForm, phone: e.target.value })}
                placeholder="01XXXXXXXXX"
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'الجامعة' : 'University'} *</label>
              <select
                value={joinForm.university}
                onChange={(e) => setJoinForm({ ...joinForm, university: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
              >
                {UNIVERSITIES.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'الكلية' : 'Faculty'} *</label>
              <select
                value={joinForm.faculty}
                onChange={(e) => setJoinForm({ ...joinForm, faculty: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
              >
                {FACULTIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'التخصص (Major)' : 'Major'} *</label>
              <input
                required
                value={joinForm.major}
                onChange={(e) => setJoinForm({ ...joinForm, major: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'السنة الدراسية' : 'Academic Year'} *</label>
              <select
                value={joinForm.academicYear}
                onChange={(e) => setJoinForm({ ...joinForm, academicYear: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'التراك / اللجنة المطلوبة' : 'Community / Track'} *</label>
              <select
                value={joinForm.trackId}
                onChange={(e) => setJoinForm({ ...joinForm, trackId: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
              >
                {TRACKS.map((tr) => (
                  <option key={tr.id} value={tr.id}>{tr.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{lang === 'ar' ? 'ملاحظة (اختياري)' : 'Note (optional)'}</label>
              <input
                value={joinForm.note}
                onChange={(e) => setJoinForm({ ...joinForm, note: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
              />
            </div>
            {joinErr && (
              <p className="sm:col-span-2 lg:col-span-3 text-xs font-extrabold text-[#EA4335]">{joinErr}</p>
            )}
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="paper-btn bg-[#34A853] text-white px-5 py-2 text-sm flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                {submitting
                  ? (lang === 'ar' ? 'جاري الإرسال...' : 'Submitting...')
                  : (lang === 'ar' ? 'إرسال طلب الانضمام' : 'Send Request to Join')}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* High Board & Track Leads */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 text-[#4285F4]">
            <Award className="w-5 h-5" /> {t('highBoardTitle')}
          </h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {HIGH_BOARD_LIST.map((m) => (
              <div key={m.name} className="paper-card-sm p-3">
                <div className="font-extrabold text-sm">{m.name}</div>
                <div className="text-xs font-bold text-[var(--mute)]">{m.role}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 text-[#34A853]">
            <Users className="w-5 h-5" /> {t('boardLeadsTitle')}
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
            {TRACK_LEADS_LIST.map((row) => (
              <div key={row.track} className="paper-card-sm px-3 py-2 flex items-center justify-between gap-2">
                <span className="font-extrabold text-xs px-2 py-0.5 rounded-full bg-[var(--paper)] border border-[var(--ink)]">
                  {row.track}
                </span>
                <span className="text-xs font-bold text-end">{row.leads}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* All 18 Tracks & Committees */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl">{t('allTracks')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TRACKS.map((tr) => (
            <div key={tr.id} className="paper-card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={`${import.meta.env.BASE_URL}${tr.image}`}
                  alt={tr.name}
                  loading="lazy"
                  decoding="async"
                  className="w-12 h-12 rounded-full object-cover border-2 border-[var(--ink)]"
                />
                <div>
                  <h3 className="font-display text-lg flex items-center gap-2 text-[var(--ink)]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                    {tr.name}
                  </h3>
                  <span className="text-[11px] font-bold text-[var(--mute)] uppercase">{tr.category}</span>
                </div>
              </div>
              <p className="text-xs font-semibold leading-relaxed text-[var(--mute)]">
                {TRACK_BRIEFS[tr.id]?.[lang] || TRACK_BRIEFS[tr.id]?.en || ''}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
