import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  History,
  Maximize2,
  Mic,
  Plus,
  Send,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { formatDeltaT } from '../lib/domain';
import { AroviaMark } from '../components/ui/Primitives';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AskSheet: React.FC = () => {
  const {
    askOpen,
    askContext,
    closeAsk,
    state,
    currentDay,
    sendAskMessage,
    setChatFeedback,
    navigate,
    showToast,
  } = useArovia();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastMsgRef = useRef<HTMLDivElement | null>(null);

  const thread = state.chatThreads.find((t) => t.id === state.activeThreadId) ?? state.chatThreads[0];
  const lastMsgs = thread?.messages ?? [];

  useEffect(() => {
    if (!askOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAsk();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [askOpen, closeAsk]);

  useEffect(() => {
    if (!askOpen) return;
    const last = lastMsgs[lastMsgs.length - 1];
    if (last?.role === 'assistant' && lastMsgRef.current) {
      lastMsgRef.current.scrollIntoView({ behavior: lastMsgs.length <= 1 ? 'auto' : 'smooth', block: 'start' });
    } else if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [askOpen, lastMsgs]);

  const handleSend = (text?: string) => {
    const val = (text ?? input).trim();
    if (!val) return;
    sendAskMessage(val);
    setInput('');
    setAttachOpen(false);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    showToast('Reply copied');
  };

  const handleVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Rec) {
      showToast('Voice input unavailable — try typing below');
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results[0]?.[0]?.transcript;
        if (transcript) setInput(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      showToast('Microphone unavailable');
    }
  };

  const bgMetric =
    askContext.dosha === 'pitta'
      ? `${currentDay.pittaPct ?? '—'}%`
      : askContext.dosha === 'kapha'
      ? `${currentDay.kaphaPct ?? '—'}%`
      : askContext.metric === 'delta_t'
      ? formatDeltaT(currentDay.deltaT, state.unitSystem)
      : `${currentDay.vataPct ?? '—'}%`;

  return (
    <AnimatePresence>
      {askOpen && thread && (
        <motion.div
          key="ask-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 z-50 flex flex-col justify-end"
          style={{ background: 'rgba(6, 9, 11, 0.72)', backdropFilter: 'blur(6px)' }}
          onClick={closeAsk}
        >
          {/* Dimmed metric peeking above sheet */}
          <div className="px-6 pt-8 pb-5 text-center pointer-events-none select-none opacity-65">
            <div className="label-caps mb-1.5" style={{ color: '#FFFFFF' }}>
              {currentDay.label}
            </div>
            <div className="text-[54px] font-bold leading-none tabular-nums tracking-[-0.03em]" style={{ color: '#FFFFFF' }}>
              {bgMetric}
            </div>
          </div>

          {/* Half-to-tall Ask Bottom Sheet */}
          <motion.div
            key="ask-panel"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="w-full rounded-t-[28px] flex flex-col overflow-hidden"
            style={{
              height: '76%',
              background: 'var(--surface-sheet)',
              borderTop: '1px solid var(--border)',
              boxShadow: '0 -20px 60px rgba(0, 0, 0, 0.45)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background: 'var(--dash-off)' }} />
        </div>

        {/* Header Row matching UI v1 page 3 */}
        <div className="flex items-center justify-between px-4 py-2 shrink-0">
          <div
            className="flex items-center gap-2 rounded-full px-3.5 py-1.5 border"
            style={{ borderColor: 'var(--brand-sage)' }}
          >
            <AroviaMark size={18} tone={state.theme === 'dark' ? 'light' : 'dark'} />
            <span className="label-caps">Arovia Ask</span>
            <span className="text-muted-arovia">Beta</span>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              aria-label="Conversation history"
              onClick={() => {
                closeAsk();
                navigate({ name: 'ask_full', threadId: thread.id });
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <History size={20} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              aria-label="Expand full chat"
              onClick={() => {
                closeAsk();
                navigate({ name: 'ask_full', threadId: thread.id });
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <Maximize2 size={18} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              aria-label="Close Ask"
              onClick={closeAsk}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={20} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Viewing context pill */}
        <div className="px-4 pb-2 shrink-0">
          <span
            className="card-inset inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {thread.contextLabel}
          </span>
        </div>

        {/* Scrollable Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-clean px-4 pb-3 flex flex-col gap-3.5">
          {lastMsgs.map((msg, idx) => (
            <div
              key={msg.id}
              ref={idx === lastMsgs.length - 1 ? lastMsgRef : undefined}
              className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {msg.role === 'user' ? (
                <div
                  className="rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%] text-[14.5px] leading-snug"
                  style={{ background: 'var(--brand-deep)', color: '#FFFFFF' }}
                >
                  {msg.text}
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 w-full">
                  {msg.escalation && (
                    <div
                      className="rounded-xl p-3 flex items-center gap-2 border"
                      style={{ background: 'var(--brand-pitta-bg)', borderColor: 'var(--brand-terracotta)', color: 'var(--text-primary)' }}
                    >
                      <ShieldAlert size={18} style={{ color: 'var(--brand-terracotta)' }} />
                      <span className="text-[12px] font-bold">Seek professional medical care</span>
                    </div>
                  )}

                  <p className="text-[15.5px] leading-[1.55] m-0" style={{ color: 'var(--text-primary)' }}>
                    {msg.text}
                  </p>

                  {msg.evidence && (
                    <div className="card-surface p-3 flex flex-col gap-1 w-full">
                      <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                        {msg.evidence.label}
                      </span>
                      <span className="text-muted-arovia">{msg.evidence.detail}</span>
                      <span className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {msg.evidence.qualityNote ?? `Confidence: ${msg.evidence.confidence}`} · {msg.evidence.freshness}
                      </span>
                    </div>
                  )}

                  {msg.limits && (
                    <div className="text-muted-arovia italic">{msg.limits}</div>
                  )}

                  {msg.lessonId && (
                    <button
                      type="button"
                      onClick={() => {
                        closeAsk();
                        navigate({ name: 'lesson', lessonId: msg.lessonId! });
                      }}
                      className="text-[12px] font-semibold bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4 self-start"
                      style={{ color: 'var(--brand-sage)' }}
                    >
                      Learn more: {msg.lessonTitle ?? msg.lessonId}
                    </button>
                  )}

                  {msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-0.5">
                      {msg.quickReplies.map((qr) => (
                        <button
                          key={qr}
                          type="button"
                          onClick={() => {
                            if (qr === 'Log this in Daily Rhythm') {
                              closeAsk();
                              navigate({ name: 'rhythm_log' });
                            } else if (qr === 'When to see a professional') {
                              closeAsk();
                              navigate({ name: 'lesson', lessonId: 'E12' });
                            } else {
                              handleSend(qr);
                            }
                          }}
                          className="btn-outline-sage whitespace-nowrap shrink-0 py-2 px-3.5 min-h-[38px]"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Feedback Icons matching UI v1 page 3 */}
                  <div className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    <button
                      type="button"
                      aria-label="Copy"
                      onClick={() => handleCopy(msg.text)}
                      className="w-10 h-8 flex items-center justify-center rounded-lg bg-transparent border-0 cursor-pointer hover:bg-white/5"
                      style={{ color: 'inherit' }}
                    >
                      <Copy size={16} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      aria-label="Helpful"
                      onClick={() => setChatFeedback(thread.id, msg.id, 'up')}
                      className="w-10 h-8 flex items-center justify-center rounded-lg bg-transparent border-0 cursor-pointer hover:bg-white/5"
                      style={{ color: msg.feedback === 'up' ? 'var(--brand-sage)' : 'inherit' }}
                    >
                      <ThumbsUp size={16} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      aria-label="Not helpful"
                      onClick={() => setChatFeedback(thread.id, msg.id, 'down')}
                      className="w-10 h-8 flex items-center justify-center rounded-lg bg-transparent border-0 cursor-pointer hover:bg-white/5"
                      style={{ color: msg.feedback === 'down' ? 'var(--brand-terracotta)' : 'inherit' }}
                    >
                      <ThumbsDown size={16} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Optional + quick prompts drawer */}
        {attachOpen && (
          <div className="px-4 pb-2 flex flex-wrap gap-1.5 shrink-0">
            {[
              'Why is my skin temp higher?',
              'What is my Prakriti?',
              'What does Vikriti mean?',
              'Explain Pitta simply',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                className="card-inset px-3 py-1.5 rounded-full text-[12px] font-medium border-0 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="px-4 pb-5 pt-2 flex flex-col gap-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="composer-pill card-inset flex items-center gap-2 rounded-full p-1.5 border transition"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              aria-label="Suggested prompts"
              onClick={() => setAttachOpen((v) => !v)}
              className="w-9 h-9 rounded-full flex items-center justify-center border-0 cursor-pointer shrink-0"
              style={{ background: 'var(--pill-active)', color: '#FFFFFF' }}
            >
              <Plus size={18} strokeWidth={2} />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Arovia anything"
              className="flex-1 bg-transparent border-0 text-[14px] outline-none min-w-0"
              style={{ color: 'var(--text-primary)' }}
            />
            {input.trim() ? (
              <button
                type="submit"
                aria-label="Send message"
                className="w-9 h-9 rounded-full flex items-center justify-center border-0 cursor-pointer shrink-0"
                style={{ background: 'var(--brand-deep)', color: '#F3EDE3' }}
              >
                <Send size={16} />
              </button>
            ) : (
              <button
                type="button"
                aria-label={listening ? 'Listening' : 'Voice input'}
                onClick={handleVoice}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer shrink-0"
                style={{ color: listening ? 'var(--brand-terracotta)' : 'var(--text-primary)' }}
              >
                <Mic size={19} strokeWidth={1.8} />
              </button>
            )}
          </form>
          <div className="text-muted-arovia text-center">Wellness guidance, not medical advice</div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
