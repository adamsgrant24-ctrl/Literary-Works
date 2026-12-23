import {useCallback, useEffect, useState, type FormEvent} from 'react';
import type {User} from 'firebase/auth';
import {
  LogOut,
  Mail,
  PenSquare,
  RefreshCw,
  Reply,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../lib/auth';
import {
  GmailAuthError,
  listGmailMessages,
  sendGmailMessage,
  type GmailMessage,
  type MailboxFolder,
} from '../lib/gmail';

interface PendingSendDraft {
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

function extractEmailAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return match ? match[1].trim() : fromHeader.trim();
}

function formatSenderName(fromHeader: string): string {
  const match = fromHeader.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : fromHeader.trim();
}

export function GmailSection() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [folder, setFolder] = useState<MailboxFolder>('INBOX');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);
  const [mailStatus, setMailStatus] = useState<string | null>(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeReplyMeta, setComposeReplyMeta] = useState<{
    threadId?: string;
    inReplyTo?: string;
    references?: string;
  }>({});
  const [composeError, setComposeError] = useState<string | null>(null);

  const [pendingSend, setPendingSend] = useState<PendingSendDraft | null>(null);
  const [isSending, setIsSending] = useState(false);

  const fetchMailbox = useCallback(
    async (accessToken: string, targetFolder: MailboxFolder, q: string) => {
      setIsLoadingMessages(true);
      setMailError(null);
      try {
        const items = await listGmailMessages(accessToken, targetFolder, q, 15);
        setMessages(items);
        setSelectedId((prev) =>
          prev && items.some((m) => m.id === prev) ? prev : items[0]?.id ?? null,
        );
      } catch (err) {
        if (err instanceof GmailAuthError) {
          clearAccessToken();
          setToken(null);
          setNeedsAuth(true);
          setAuthNotice(err.message);
          setMessages([]);
          setSelectedId(null);
        } else {
          setMailError(
            err instanceof Error
              ? err.message
              : 'Could not load Gmail messages.',
          );
        }
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [],
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!needsAuth && token) {
      fetchMailbox(token, folder, activeQuery);
    }
  }, [needsAuth, token, folder, activeQuery, fetchMailbox]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch {
      setAuthNotice(
        'Sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setMessages([]);
    setSelectedId(null);
    setComposeOpen(false);
    setPendingSend(null);
    setMailStatus(null);
    setMailError(null);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
  };

  const openNewCompose = () => {
    setComposeTo('');
    setComposeSubject('');
    setComposeBody('');
    setComposeReplyMeta({});
    setComposeError(null);
    setMailStatus(null);
    setComposeOpen(true);
  };

  const openReply = (message: GmailMessage) => {
    setComposeTo(extractEmailAddress(message.from));
    setComposeSubject(
      /^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject}`,
    );
    setComposeBody('');
    setComposeReplyMeta({
      threadId: message.threadId,
      inReplyTo: message.messageIdHeader || undefined,
      references: message.referencesHeader || undefined,
    });
    setComposeError(null);
    setMailStatus(null);
    setComposeOpen(true);
  };

  const handlePrepareSend = (e: FormEvent) => {
    e.preventDefault();
    const to = composeTo.trim();
    const subject = composeSubject.trim();
    const body = composeBody.trim();

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setComposeError('Enter a valid recipient email address.');
      return;
    }
    if (!body) {
      setComposeError('Write a message before sending.');
      return;
    }

    setComposeError(null);
    setPendingSend({
      to,
      subject: subject || '(No subject)',
      body,
      ...composeReplyMeta,
    });
  };

  const handleConfirmSend = async () => {
    if (!pendingSend || !token) return;
    setIsSending(true);
    setMailError(null);
    try {
      await sendGmailMessage(token, pendingSend);
      setMailStatus(`Email sent to ${pendingSend.to}.`);
      setPendingSend(null);
      setComposeOpen(false);
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setComposeReplyMeta({});
      if (folder === 'SENT') {
        await fetchMailbox(token, 'SENT', activeQuery);
      }
    } catch (err) {
      if (err instanceof GmailAuthError) {
        clearAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice(err.message);
        setPendingSend(null);
      } else {
        setMailError(
          err instanceof Error ? err.message : 'Failed to send email.',
        );
        setPendingSend(null);
      }
    } finally {
      setIsSending(false);
    }
  };

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  return (
    <section
      id="mail"
      aria-label="Gmail correspondence"
      className="mt-16 border-t border-[#111111] pt-14 text-left"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-editorial-sans text-[11px] font-bold tracking-[0.24em] text-[#555555] uppercase">
            Correspondence
          </p>
          <h2 className="mt-2 font-editorial-serif text-[28px] font-normal text-[#111111]">
            Gmail Inbox &amp; Dispatch
          </h2>
        </div>

        {!needsAuth && user && (
          <div className="flex flex-wrap items-center gap-3 font-editorial-sans text-[11px] tracking-[0.12em] text-[#555555]">
            <span className="truncate max-w-[220px]">{user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#111111]/30 px-3 py-1.5 font-bold tracking-[0.16em] text-[#111111] uppercase transition-colors hover:border-[#111111] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Loading auth state */}
      {isCheckingAuth && (
        <div className="mt-8 border border-[#111111]/20 bg-[#ece7dd] px-6 py-12 text-center">
          <p className="font-editorial-serif text-[16px] italic text-[#555555]">
            Checking Gmail connection...
          </p>
        </div>
      )}

      {/* Signed-out connect screen (never fake seeded emails) */}
      {!isCheckingAuth && needsAuth && (
        <div className="mt-8 border border-[#111111]/25 bg-[#ece7dd] px-6 py-12 text-center sm:px-10">
          <Mail className="mx-auto h-6 w-6 text-[#111111]" aria-hidden="true" />
          <h3 className="mt-4 font-editorial-serif text-2xl font-normal text-[#111111]">
            Connect Gmail to Read &amp; Send Mail
          </h3>
          <p className="mx-auto mt-3 max-w-[52ch] font-editorial-serif text-[16px] leading-[1.65] text-[#444444]">
            Sign in with Google to view incoming Gmail messages, inspect sent
            mail, and send emails or replies directly from this page with your
            permission.
          </p>

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{display: 'block'}}
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          </div>

          {authNotice && (
            <p
              role="alert"
              className="mt-4 font-editorial-serif text-sm italic text-[#7a1d1d]"
            >
              {authNotice}
            </p>
          )}
        </div>
      )}

      {/* Authenticated live Gmail workspace */}
      {!isCheckingAuth && !needsAuth && token && (
        <div className="mt-8 border border-[#111111]/25 bg-[#f4f1ea]">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 border-b border-[#111111]/20 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFolder('INBOX')}
                className={`min-h-[38px] border px-4 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                  folder === 'INBOX'
                    ? 'border-[#111111] bg-[#111111] text-[#f4f1ea]'
                    : 'border-[#111111]/25 text-[#444444] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                Inbox
              </button>
              <button
                type="button"
                onClick={() => setFolder('SENT')}
                className={`min-h-[38px] border px-4 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                  folder === 'SENT'
                    ? 'border-[#111111] bg-[#111111] text-[#f4f1ea]'
                    : 'border-[#111111]/25 text-[#444444] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                Sent
              </button>
              <button
                type="button"
                onClick={() => fetchMailbox(token, folder, activeQuery)}
                disabled={isLoadingMessages}
                aria-label="Refresh mailbox"
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#111111]/25 px-3 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.14em] text-[#111111] uppercase transition-colors hover:border-[#111111] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoadingMessages ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center"
              >
                <label className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#555555]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search mail"
                    aria-label="Search Gmail messages"
                    className="min-h-[38px] w-44 border border-[#111111]/25 bg-white/75 pl-8 pr-2.5 font-editorial-serif text-[14px] text-[#111111] focus:border-[#111111] sm:w-52"
                  />
                </label>
              </form>
              <button
                type="button"
                onClick={openNewCompose}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#111111] bg-[#111111] px-4 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] text-[#f4f1ea] uppercase transition-colors hover:bg-transparent hover:text-[#111111] whitespace-nowrap shrink-0"
              >
                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Compose
              </button>
            </div>
          </div>

          {/* Inline notices */}
          {mailStatus && (
            <div
              role="status"
              className="flex items-center justify-between border-b border-[#111111]/15 bg-[#ece7dd] px-4 py-2.5 font-editorial-serif text-sm text-[#111111]"
            >
              <span>{mailStatus}</span>
              <button
                type="button"
                onClick={() => setMailStatus(null)}
                aria-label="Dismiss notice"
                className="p-1 text-[#555555] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {mailError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[#7a1d1d]/30 bg-[#f6eceb] px-4 py-2.5 font-editorial-serif text-sm text-[#7a1d1d]"
            >
              <span>{mailError}</span>
              <button
                type="button"
                onClick={() => fetchMailbox(token, folder, activeQuery)}
                className="font-editorial-sans text-[11px] font-bold tracking-[0.14em] uppercase underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          )}

          {/* Compose / Reply Panel */}
          {composeOpen && (
            <form
              onSubmit={handlePrepareSend}
              className="border-b border-[#111111] bg-[#ece7dd] p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="font-editorial-sans text-[11px] font-bold tracking-[0.2em] text-[#111111] uppercase">
                  {composeReplyMeta.threadId ? 'Reply via Gmail' : 'New Email'}
                </p>
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  aria-label="Close composer"
                  className="p-1 text-[#555555] hover:text-[#111111]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-editorial-sans text-[10px] font-bold tracking-[0.18em] text-[#555555] uppercase">
                    To *
                  </span>
                  <input
                    type="email"
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="reader@example.com"
                    className="mt-1 w-full border border-[#111111]/30 bg-white/85 px-3 py-2 font-editorial-serif text-[15px] text-[#111111]"
                  />
                </label>
                <label className="block">
                  <span className="font-editorial-sans text-[10px] font-bold tracking-[0.18em] text-[#555555] uppercase">
                    Subject
                  </span>
                  <input
                    type="text"
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    placeholder="Subject line"
                    className="mt-1 w-full border border-[#111111]/30 bg-white/85 px-3 py-2 font-editorial-serif text-[15px] text-[#111111]"
                  />
                </label>
              </div>

              <label className="mt-3 block">
                <span className="font-editorial-sans text-[10px] font-bold tracking-[0.18em] text-[#555555] uppercase">
                  Message *
                </span>
                <textarea
                  rows={5}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Write your email..."
                  className="mt-1 w-full border border-[#111111]/30 bg-white/85 px-3 py-2 font-editorial-serif text-[15px] leading-[1.6] text-[#111111]"
                />
              </label>

              {composeError && (
                <p
                  role="alert"
                  className="mt-2 font-editorial-serif text-sm italic text-[#7a1d1d]"
                >
                  {composeError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="min-h-[38px] border border-[#111111]/30 px-4 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] uppercase hover:border-[#111111]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[38px] items-center gap-2 border border-[#111111] bg-[#111111] px-5 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] text-[#f4f1ea] uppercase transition-colors hover:bg-transparent hover:text-[#111111]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Review &amp; Send
                </button>
              </div>
            </form>
          )}

          {/* Split Mailbox: List + Reader */}
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Message List */}
            <div className="max-h-[460px] overflow-y-auto border-b border-[#111111]/20 md:col-span-5 md:border-b-0 md:border-r">
              {isLoadingMessages ? (
                <div className="space-y-4 p-4">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="space-y-2 border-b border-[#111111]/10 pb-4"
                    >
                      <div className="h-3 w-1/3 bg-[#111111]/10" />
                      <div className="h-4 w-4/5 bg-[#111111]/10" />
                      <div className="h-3 w-full bg-[#111111]/5" />
                    </div>
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <p className="font-editorial-serif text-[15px] italic text-[#555555]">
                    {activeQuery
                      ? 'No emails match your search.'
                      : folder === 'INBOX'
                        ? 'Your inbox is empty.'
                        : 'No sent emails found.'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#111111]/15">
                  {messages.map((msg) => {
                    const isSelected = msg.id === selectedId;
                    const primaryParty =
                      folder === 'SENT'
                        ? msg.to || 'No recipient'
                        : formatSenderName(msg.from);
                    return (
                      <li key={msg.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(msg.id)}
                          className={`block w-full px-4 py-3.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-[#ece7dd]'
                              : 'hover:bg-[#ece7dd]/50'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className={`truncate font-editorial-sans text-[11px] tracking-[0.06em] text-[#111111] ${
                                msg.isUnread ? 'font-bold' : 'font-medium'
                              }`}
                            >
                              {primaryParty}
                            </span>
                            <span className="shrink-0 font-editorial-sans tabular-nums text-[10px] text-[#555555]">
                              {msg.date.split(',')[0]}
                            </span>
                          </div>
                          <p
                            className={`mt-1 truncate font-editorial-serif text-[15px] text-[#111111] ${
                              msg.isUnread ? 'font-bold' : ''
                            }`}
                          >
                            {msg.subject}
                          </p>
                          <p className="mt-0.5 line-clamp-1 font-editorial-serif text-[13px] text-[#555555]">
                            {msg.snippet}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Selected Message Reader */}
            <div className="flex min-h-[300px] flex-col p-5 md:col-span-7 sm:p-6">
              {selectedMessage ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#111111]/15 pb-4">
                    <div className="min-w-0">
                      <h3 className="font-editorial-serif text-xl font-normal text-[#111111]">
                        {selectedMessage.subject}
                      </h3>
                      <p className="mt-1.5 font-editorial-sans text-[11px] text-[#555555]">
                        <span className="font-bold text-[#111111]">From:</span>{' '}
                        {selectedMessage.from}
                      </p>
                      {selectedMessage.to && (
                        <p className="mt-0.5 font-editorial-sans text-[11px] text-[#555555]">
                          <span className="font-bold text-[#111111]">To:</span>{' '}
                          {selectedMessage.to}
                        </p>
                      )}
                      <p className="mt-0.5 font-editorial-sans tabular-nums text-[11px] text-[#555555]">
                        {selectedMessage.date}
                      </p>
                    </div>

                    {folder === 'INBOX' && (
                      <button
                        type="button"
                        onClick={() => openReply(selectedMessage)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#111111] px-3.5 py-1.5 font-editorial-sans text-[11px] font-bold tracking-[0.16em] text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-[#f4f1ea] whitespace-nowrap shrink-0"
                      >
                        <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                        Reply
                      </button>
                    )}
                  </div>

                  <div className="mt-5 whitespace-pre-wrap break-words font-editorial-serif text-[15px] leading-[1.72] text-[#333333]">
                    {selectedMessage.bodyText || '(Empty message)'}
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center">
                  <p className="font-editorial-serif text-[15px] italic text-[#555555]">
                    {isLoadingMessages
                      ? 'Loading messages...'
                      : 'Select an email to read.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Dialog before sending any email */}
      {pendingSend && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm sending email"
          onClick={() => !isSending && setPendingSend(null)}
        >
          <div
            className="w-full max-w-[540px] border border-[#111111] bg-[#f4f1ea] p-6 text-left text-[#111111]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-editorial-sans text-[11px] font-bold tracking-[0.22em] text-[#555555] uppercase">
              Confirm Email Dispatch
            </p>
            <h3 className="mt-2 font-editorial-serif text-2xl font-normal text-[#111111]">
              Send this email via Gmail?
            </h3>

            <dl className="mt-5 border-t border-[#111111]/20 text-sm">
              <div className="border-b border-[#111111]/15 py-2.5">
                <dt className="font-editorial-sans text-[10px] font-bold tracking-[0.16em] text-[#555555] uppercase">
                  To
                </dt>
                <dd className="mt-0.5 font-editorial-serif text-[#111111]">
                  {pendingSend.to}
                </dd>
              </div>
              <div className="border-b border-[#111111]/15 py-2.5">
                <dt className="font-editorial-sans text-[10px] font-bold tracking-[0.16em] text-[#555555] uppercase">
                  Subject
                </dt>
                <dd className="mt-0.5 font-editorial-serif text-[#111111]">
                  {pendingSend.subject}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="font-editorial-sans text-[10px] font-bold tracking-[0.16em] text-[#555555] uppercase">
                  Message Preview
                </dt>
                <dd className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap font-editorial-serif text-[14px] leading-[1.6] text-[#444444]">
                  {pendingSend.body}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSending}
                onClick={() => setPendingSend(null)}
                className="min-h-[40px] border border-[#111111]/35 px-4 py-2 font-editorial-sans text-[11px] font-bold tracking-[0.16em] uppercase hover:border-[#111111] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={handleConfirmSend}
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#111111] bg-[#111111] px-5 py-2 font-editorial-sans text-[11px] font-bold tracking-[0.18em] text-[#f4f1ea] uppercase transition-colors hover:bg-transparent hover:text-[#111111] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {isSending ? 'Sending...' : 'Confirm & Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
