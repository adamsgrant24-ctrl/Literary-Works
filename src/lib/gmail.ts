export type MailboxFolder = 'INBOX' | 'SENT';

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailMessagePart {
  mimeType?: string;
  body?: {data?: string; size?: number};
  parts?: GmailMessagePart[];
  headers?: GmailHeader[];
}

export interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  internalDate: string;
  labelIds: string[];
  from: string;
  to: string;
  subject: string;
  date: string;
  messageIdHeader: string;
  referencesHeader: string;
  bodyText: string;
  isUnread: boolean;
}

export class GmailAuthError extends Error {
  constructor(message = 'Your Gmail session expired. Please sign in again.') {
    super(message);
    this.name = 'GmailAuthError';
  }
}

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', {fatal: false}).decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function encodeMimeHeaderValue(value: string): string {
  const clean = stripHeaderNewlines(value);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const bytes = new TextEncoder().encode(clean);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}

function extractBodyText(payload?: GmailMessagePart): string {
  if (!payload) return '';

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data).trim();
  }

  if (payload.parts && payload.parts.length > 0) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data).trim();
      }
    }
    for (const part of payload.parts) {
      const nested = extractBodyText(part);
      if (nested) return nested;
    }
  }

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return htmlToPlainText(decodeBase64Url(payload.body.data));
  }

  if (payload.body?.data) {
    const decoded = decodeBase64Url(payload.body.data);
    return /<[a-z][\s\S]*>/i.test(decoded) ? htmlToPlainText(decoded) : decoded.trim();
  }

  return '';
}

function getHeader(headers: GmailHeader[] | undefined, name: string): string {
  const target = name.toLowerCase();
  return headers?.find((h) => h.name.toLowerCase() === target)?.value ?? '';
}

function formatMessageDate(dateHeader: string, internalDate: string): string {
  const parsed = dateHeader ? new Date(dateHeader) : new Date(Number(internalDate));
  if (Number.isNaN(parsed.getTime())) {
    return dateHeader || '';
  }
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

async function gmailFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new GmailAuthError();
  }

  if (!res.ok) {
    let message = `Gmail request failed (${res.status}).`;
    try {
      const errData = (await res.json()) as {error?: {message?: string}};
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  return res.json();
}

export async function listGmailMessages(
  accessToken: string,
  folder: MailboxFolder,
  query = '',
  maxResults = 15,
): Promise<GmailMessage[]> {
  const params = new URLSearchParams({
    labelIds: folder,
    maxResults: String(maxResults),
  });
  if (query.trim()) {
    params.set('q', query.trim());
  }

  const listData = (await gmailFetch(
    `${GMAIL_API_BASE}/messages?${params.toString()}`,
    accessToken,
  )) as {messages?: {id: string; threadId: string}[]};

  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      gmailFetch(`${GMAIL_API_BASE}/messages/${ref.id}?format=full`, accessToken),
    ),
  );

  return details.map((raw) => {
    const payload = raw.payload as GmailMessagePart | undefined;
    const headers = payload?.headers;
    const dateHeader = getHeader(headers, 'Date');
    const bodyText = extractBodyText(payload) || (raw.snippet as string) || '';
    const labelIds = (raw.labelIds as string[]) ?? [];

    return {
      id: raw.id as string,
      threadId: raw.threadId as string,
      snippet: (raw.snippet as string) ?? '',
      internalDate: (raw.internalDate as string) ?? '',
      labelIds,
      from: getHeader(headers, 'From') || 'Unknown sender',
      to: getHeader(headers, 'To'),
      subject: getHeader(headers, 'Subject') || '(No subject)',
      date: formatMessageDate(dateHeader, (raw.internalDate as string) ?? ''),
      messageIdHeader: getHeader(headers, 'Message-ID'),
      referencesHeader: getHeader(headers, 'References'),
      bodyText,
      isUnread: labelIds.includes('UNREAD'),
    };
  });
}

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

export async function sendGmailMessage(
  accessToken: string,
  input: SendEmailInput,
): Promise<{id: string; threadId: string}> {
  const cleanTo = stripHeaderNewlines(input.to);
  const cleanSubject = input.subject.trim() || '(No subject)';
  const headers = [
    `To: ${cleanTo}`,
    `Subject: ${encodeMimeHeaderValue(cleanSubject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
  ];

  if (input.inReplyTo) {
    const cleanReplyTo = stripHeaderNewlines(input.inReplyTo);
    headers.push(`In-Reply-To: ${cleanReplyTo}`);
    const refs = input.references
      ? `${stripHeaderNewlines(input.references)} ${cleanReplyTo}`
      : cleanReplyTo;
    headers.push(`References: ${refs}`);
  }

  const rfc822 = `${headers.join('\r\n')}\r\n\r\n${input.body.replace(/\r?\n/g, '\r\n')}`;
  const raw = encodeBase64Url(rfc822);

  const payload: {raw: string; threadId?: string} = {raw};
  if (input.threadId) {
    payload.threadId = input.threadId;
  }

  return (await gmailFetch(`${GMAIL_API_BASE}/messages/send`, accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  })) as {id: string; threadId: string};
}
