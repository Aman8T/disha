'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CitedText, OpenJsonUi } from '../components/OpenJsonUi';
import type { AssistantTurn, ChatMessage, Locale, OpenJsonUi as OpenJsonUiPayload, OpenJsonUiComponent } from '../lib/contracts';
import { betaLocales, dictionaries, localeNames } from '../lib/i18n';
import { readSse } from '../lib/sse';

type ConversationItem =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; content: string; turn: AssistantTurn };

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function componentIncludesSourceList(component: OpenJsonUiComponent): boolean {
  if (component.type.toLowerCase() === 'source-list') return true;
  return (component.children ?? []).some(componentIncludesSourceList);
}

function includesSourceList(payload: OpenJsonUiPayload): boolean {
  return payload.spec.components.some(componentIncludesSourceList);
}

export default function Home() {
  const [locale, setLocale] = useState<Locale>('en');
  const [input, setInput] = useState('');
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [phase, setPhase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lastRequest, setLastRequest] = useState<{ text?: string; values?: Record<string, string | number | boolean | null> } | null>(null);
  const [sessionId, setSessionId] = useState(makeId);
  const endRef = useRef<HTMLDivElement>(null);
  const t = useMemo(() => dictionaries[locale], [locale]);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [items, phase, error]);

  function history(extraUser?: string): ChatMessage[] {
    const previous = items.map((item) => ({ role: item.role, content: item.content } satisfies ChatMessage));
    if (extraUser) previous.push({ role: 'user', content: extraUser });
    return previous.slice(-8);
  }

  async function ask(text?: string, formValues?: Record<string, string | number | boolean | null>) {
    if (busy) return;
    const cleanText = text?.trim();
    if (!cleanText && !formValues) return;

    const nextMessages = history(cleanText);
    if (!nextMessages.length) return;
    const { ChatRequestSchema, safeTurn } = await import('../lib/contracts');
    const payload = ChatRequestSchema.safeParse({ session_id: sessionId, locale, messages: nextMessages, form_values: formValues });
    if (!payload.success) {
      setError(t.error);
      return;
    }

    if (cleanText) setItems((current) => [...current, { id: makeId(), role: 'user', content: cleanText }]);
    setInput('');
    setBusy(true);
    setError('');
    setPhase(t.phase);
    setLastRequest({ text: cleanText, values: formValues });

    try {
      const response = await fetch(`${apiBase}/api/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify(payload.data),
      });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      let receivedTurn = false;
      await readSse(response, ({ event, data }) => {
        if (event === 'phase' && data && typeof data === 'object' && 'label' in data && typeof data.label === 'string') setPhase(data.label);
        if (event === 'turn') {
          const turn = safeTurn(data);
          if (!turn) throw new Error('Unsafe assistant response');
          receivedTurn = true;
          setItems((current) => [...current, { id: makeId(), role: 'assistant', content: turn.answer, turn }]);
          setPhase('');
        }
        if (event === 'error') {
          const message = data && typeof data === 'object' && 'message' in data && typeof data.message === 'string' ? data.message : t.error;
          throw new Error(message);
        }
      });
      if (!receivedTurn) throw new Error('No answer received');
    } catch (caught) {
      setError(caught instanceof Error && caught.message && !caught.message.startsWith('Request failed') ? caught.message : t.error);
      setPhase('');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  function reset() {
    setItems([]);
    setInput('');
    setError('');
    setPhase('');
    setSessionId(makeId());
  }

  return <div className="app-shell">
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#main" aria-label="Disha home">
          <span className="brand-mark" aria-hidden="true">दि</span>
          <span><strong>Disha</strong><small>{t.brandSubtitle}</small></span>
        </a>
        <div className="header-actions">
          {items.length > 0 && <button type="button" className="new-chat" onClick={reset}>{t.newChat}</button>}
          <span className="prototype-badge">{t.independent}</span>
          <label className="language-control"><span className="sr-only">{t.language}</span><select value={locale} onChange={(event) => setLocale(event.target.value as Locale)} aria-label={t.language}>{(Object.keys(localeNames) as Locale[]).map((code) => <option key={code} value={code}>{localeNames[code]}</option>)}</select></label>
        </div>
      </div>
    </header>

    <main id="main" className={items.length ? 'main-content conversation-main' : 'main-content'}>
      {items.length === 0 ? <section className="welcome" aria-labelledby="welcome-title">
        <div className="eyebrow-row"><p className="eyebrow">{t.kicker}</p>{betaLocales.has(locale) && <span className="beta-badge">{t.beta}</span>}</div>
        <h1 id="welcome-title">{t.title}</h1>
        <p className="intro">{t.intro}</p>
        <div className="quick-prompts" aria-labelledby="examples-title"><p id="examples-title" className="quick-label">{t.examplesLabel}</p><div className="prompt-grid">{t.examples.map((example, index) => <button key={example} type="button" onClick={() => setInput(example)}><span className="prompt-icon" aria-hidden="true">{['✦', '✓', '▤', '?'][index]}</span><span>{example}</span><span className="arrow" aria-hidden="true">→</span></button>)}</div></div>
        <aside className="trust-note" aria-label="Important information"><p>{t.notice}</p>{locale !== 'en' && <p className="translation-note">{t.translation}</p>}</aside>
      </section> : <section className="conversation" aria-live="polite" aria-label="Conversation">
        {items.map((item) => item.role === 'user' ? <article className="message user-message" key={item.id}><p className="message-label">{t.you}</p><div className="message-bubble"><p>{item.content}</p></div></article> : <article className={`message assistant-message status-${item.turn.status}`} key={item.id}><div className="assistant-heading"><span className="mini-mark" aria-hidden="true">दि</span><p className="message-label">{t.assistant}</p></div><p className="sr-only"><CitedText text={item.turn.answer} sources={item.turn.sources} /></p><div className="generated-ui"><OpenJsonUi payload={item.turn.ui} sources={item.turn.sources} dictionary={t} disabled={busy} onFormSubmit={(values) => void ask(undefined, values)} /></div>{item.turn.sources.length > 0 && !includesSourceList(item.turn.ui) && <div className="source-list"><h3>{t.sources}</h3><ul>{item.turn.sources.map((source) => <li key={source.source_id}><a href={source.url} target="_blank" rel="noreferrer"><span>{source.source_id}</span><strong>{source.title}</strong><span aria-hidden="true">↗</span></a></li>)}</ul></div>}{item.turn.notices.length > 0 && <ul className="turn-notices">{item.turn.notices.map((notice, index) => <li key={`${notice}-${index}`}>{notice}</li>)}</ul>}</article>)}
        {phase && <div className="phase-row" role="status"><span className="phase-dot" aria-hidden="true" /><span>{phase}</span></div>}
        {error && <div className="error-row" role="alert"><p>{error}</p><button type="button" onClick={() => lastRequest && void ask(lastRequest.text, lastRequest.values)} disabled={busy}>{t.retry}</button></div>}
        <div ref={endRef} />
      </section>}
    </main>

    <footer className="composer-wrap">
      <div className="composer-inner">
        <form className="composer" onSubmit={submit}><label className="sr-only" htmlFor="question">{t.placeholder}</label><textarea id="question" rows={1} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); if (input.trim()) void ask(input); } }} placeholder={t.placeholder} maxLength={1200} disabled={busy} /><button type="submit" disabled={busy || !input.trim()} aria-label={t.send}><span>{t.send}</span><span aria-hidden="true">↑</span></button></form>
        <p className="privacy-note"><span aria-hidden="true">◇</span>{t.privacy}</p>
        <p className="minor-note">{t.minor}</p>
      </div>
    </footer>
  </div>;
}
