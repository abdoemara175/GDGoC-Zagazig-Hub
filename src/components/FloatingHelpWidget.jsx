import { useState } from 'react';
import { LifeBuoy, X, CheckCircle2, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function FloatingHelpWidget({
  user,
  tickets = [],
  onCreateTicket,
  onResolveTicket,
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replies, setReplies] = useState({});
  const [boardTab, setBoardTab] = useState('open'); // 'open' | 'resolved'

  // Hidden for Chapter Lead per spec ("ظاهر لكل الناس ما عدا الـ Chapter Lead")
  const isChapterLead = user.title === 'Chapter Lead' || user.id === 'u_chapter_lead';
  const isHighBoard = user.role === 'high_board';

  // If user is Chapter Lead and has no High Board ticket queue to show? Wait: Chapter Lead DOES see High Board ticket queue!
  // Only the "Submit a complaint/help request" floating button is for non-Chapter-Lead users, OR High Board sees the inbox icon.
  const openTickets = tickets.filter((tk) => tk.status === 'open');
  const resolvedTickets = tickets.filter((tk) => tk.status === 'resolved');
  const myTickets = tickets.filter((tk) => tk.authorId === user.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onCreateTicket({ subject, message });
    setSubject('');
    setMessage('');
  };

  const handleResolve = async (ticketId) => {
    const replyText = replies[ticketId] || 'Resolved';
    await onResolveTicket(ticketId, replyText);
    setReplies((prev) => ({ ...prev, [ticketId]: '' }));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="paper-btn fixed bottom-5 end-5 z-40 bg-[#4285F4] text-white px-4 py-2.5 text-xs sm:text-sm flex items-center gap-2 rounded-full"
      >
        <LifeBuoy className="w-4 h-4" />
        <span>
          {isHighBoard
            ? `${t('openTickets')} (${openTickets.length})`
            : t('helpButton')}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="paper-card w-full max-w-xl p-6 max-h-[88vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-[#4285F4]" />
                {t('helpTitle')}
              </h3>
              <button type="button" onClick={() => setOpen(false)} className="paper-btn bg-[var(--paper-sm)] p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isChapterLead && (
              <form onSubmit={handleSubmit} className="paper-card-sm p-4 space-y-3">
                <p className="text-xs font-bold text-[var(--mute)]">{t('helpSub')}</p>
                <input
                  required
                  placeholder={t('ticketSubject')}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white text-sm font-bold"
                />
                <textarea
                  required
                  placeholder={t('ticketMessage')}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white text-sm min-h-[75px]"
                />
                <button type="submit" className="paper-btn bg-[#34A853] text-white px-4 py-2 text-xs flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  {t('submitTicket')}
                </button>
              </form>
            )}

            {isHighBoard ? (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBoardTab('open')}
                    className={`paper-btn px-3 py-1.5 text-xs ${boardTab === 'open' ? 'bg-[#EA4335] text-white' : 'bg-[var(--paper-sm)]'}`}
                  >
                    {t('openTickets')} ({openTickets.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardTab('resolved')}
                    className={`paper-btn px-3 py-1.5 text-xs ${boardTab === 'resolved' ? 'bg-[#34A853] text-white' : 'bg-[var(--paper-sm)]'}`}
                  >
                    {t('resolvedTickets')} ({resolvedTickets.length})
                  </button>
                </div>

                {(boardTab === 'open' ? openTickets : resolvedTickets).length === 0 ? (
                  <p className="text-xs font-bold text-[var(--mute)]">{t('noTickets')}</p>
                ) : (
                  (boardTab === 'open' ? openTickets : resolvedTickets).map((tk) => (
                    <div key={tk.id} className="paper-card-sm p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm">{tk.subject}</span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper)]">
                          {tk.authorName}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--mute)]" dir="auto">{tk.message}</p>

                      {tk.status === 'open' ? (
                        <div className="flex gap-2 pt-1">
                          <input
                            placeholder={t('replyPlaceholder')}
                            value={replies[tk.id] || ''}
                            onChange={(e) => setReplies({ ...replies, [tk.id]: e.target.value })}
                            className="flex-1 border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleResolve(tk.id)}
                            className="paper-btn bg-[#34A853] text-white px-3 py-1.5 text-xs flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t('markResolved')}
                          </button>
                        </div>
                      ) : (
                        <div className="p-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-[#34A853] text-xs">
                          <b>{t('resolvedBy')} {tk.resolvedByName}:</b> {tk.replyText}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <h4 className="font-display text-base">{t('myTickets')}</h4>
                {myTickets.length === 0 ? (
                  <p className="text-xs font-bold text-[var(--mute)]">{t('noTickets')}</p>
                ) : (
                  myTickets.map((tk) => (
                    <div key={tk.id} className="paper-card-sm p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm">{tk.subject}</span>
                        <span
                          className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-[var(--ink)] ${
                            tk.status === 'resolved' ? 'bg-[#34A853] text-white' : 'bg-[#FBBC04] text-[#231f2e]'
                          }`}
                        >
                          {tk.status === 'resolved' ? t('statusDone') : 'Open'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--mute)]">{tk.message}</p>
                      {tk.status === 'resolved' && (
                        <div className="p-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-[#34A853] text-xs mt-1">
                          <b>{t('resolvedBy')} {tk.resolvedByName}:</b> {tk.replyText}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
