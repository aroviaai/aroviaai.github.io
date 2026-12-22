import React, { useMemo, useRef, useState } from 'react';
import { Copy, Download, MessageSquarePlus, Search, Send, ShieldAlert, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { useArovia } from '../context/AroviaContext';
import { buildChatMarkdown, triggerFileDownload } from '../lib/export';
import { ScreenHeader } from '../components/ui/Primitives';

export const AskFullScreen: React.FC<{ threadId?: string }> = ({ threadId }) => {
  const {
    state,
    goBack,
    sendAskMessage,
    setChatFeedback,
    selectThread,
    startNewThread,
    deleteChatThread,
    navigate,
    showToast,
  } = useArovia();
  const [view, setView] = useState<'chat' | 'history'>('chat');
  const [search, setSearch] = useState('');
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeId = threadId ?? state.activeThreadId;
  const thread = state.chatThreads.find((t) => t.id === activeId) ?? state.chatThreads[0];

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.chatThreads;
    return state.chatThreads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [search, state.chatThreads]);

  const handleSend = (text?: string) => {
    const val = (text ?? input).trim();
    if (!val) return;
    sendAskMessage(val);
    setInput('');
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  return (
    <div className="flex flex-col h-full animate-fade-in">
      <div className="px-2 pt-3 shrink-0">
        <ScreenHeader
          title={view === 'history' ? 'Chat History' : 'Arovia Ask'}
          onBack={goBack}
          rightAction={
            <button
              type="button"
              onClick={() => setView((v) => (v === 'chat' ? 'history' : 'chat'))}
              className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer px-2.5"
              style={{ color: 'var(--brand-sage)' }}
            >
              {view === 'history' ? 'Chat' : 'History'}
            </button>
          }
        />
      </div>

      {view === 'history' ? (
        <div className="flex-1 overflow-y-auto scroll-clean px-4 pt-2 pb-24 flex flex-col gap-3">
          <div className="card-inset flex items-center gap-2 px-3 h-11 rounded-full">
            <Search size={16} style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="flex-1 bg-transparent border-0 outline-none text-[14px]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              startNewThread();
              setView('chat');
            }}
            className="btn-primary-sage w-full"
          >
            <MessageSquarePlus size={18} />
            New conversation
          </button>

          {filteredThreads.map((t) => (
            <div
              key={t.id}
              className="card-surface p-3.5 border flex items-center gap-2"
              style={{ borderColor: t.id === thread?.id ? 'var(--brand-sage)' : 'transparent' }}
            >
              <button
                type="button"
                onClick={() => {
                  selectThread(t.id);
                  setView('chat');
                }}
                className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold truncate">{t.title}</span>
                  <span className="text-muted-arovia shrink-0">{t.updatedAt}</span>
                </div>
                <span className="text-muted-arovia truncate">
                  {t.messages[t.messages.length - 1]?.text ?? t.contextLabel}
                </span>
              </button>
              {state.chatThreads.length > 1 && (
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={() => deleteChatThread(t.id)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="px-4 pb-2 shrink-0 flex items-center justify-between gap-2">
            <span className="card-inset rounded-full px-3 py-1.5 text-[12px] font-medium truncate">
              {thread?.contextLabel ?? 'Arovia Ask'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {thread && (
                <button
                  type="button"
                  onClick={() => {
                    triggerFileDownload(`arovia-chat-${thread.id}.md`, buildChatMarkdown(thread), 'text/markdown;charset=utf-8');
                    showToast('Exported conversation transcript');
                  }}
                  aria-label="Export conversation"
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Download size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewThread()}
                className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer shrink-0"
                style={{ color: 'var(--brand-sage)' }}
              >
                + New
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scroll-clean px-4 pb-4 flex flex-col gap-3.5">
            {thread?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                {msg.role === 'user' ? (
                  <div
                    className="rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%] text-[14px]"
                    style={{ background: 'var(--brand-deep)', color: '#FFFFFF' }}
                  >
                    {msg.text}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full">
                    {msg.escalation && (
                      <div
                        className="rounded-xl p-3 flex items-center gap-2 border"
                        style={{ background: 'var(--brand-pitta-bg)', borderColor: 'var(--brand-terracotta)' }}
                      >
                        <ShieldAlert size={18} style={{ color: 'var(--brand-terracotta)' }} />
                        <span className="text-[12px] font-bold">Seek professional medical care</span>
                      </div>
                    )}
                    <p className="text-[15px] leading-[1.55] m-0">{msg.text}</p>
                    {msg.evidence && (
                      <div className="card-surface p-3 flex flex-col gap-0.5">
                        <span className="label-caps" style={{ color: 'var(--brand-sage)' }}>
                          {msg.evidence.label}
                        </span>
                        <span className="text-muted-arovia">{msg.evidence.detail}</span>
                        <span className="text-[12px] font-semibold">
                          {msg.evidence.qualityNote ?? `Confidence: ${msg.evidence.confidence}`} · {msg.evidence.freshness}
                        </span>
                      </div>
                    )}
                    {msg.lessonId && (
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'lesson', lessonId: msg.lessonId! })}
                        className="text-[12px] font-semibold bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4 self-start"
                        style={{ color: 'var(--brand-sage)' }}
                      >
                        {msg.lessonTitle ?? `Open lesson ${msg.lessonId}`}
                      </button>
                    )}
                    {msg.quickReplies && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => handleSend(qr)}
                            className="btn-outline-sage py-1.5 px-3 min-h-[34px]"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-1" style={{ color: 'var(--text-muted)' }}>
                      <button
                        type="button"
                        aria-label="Copy"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.text).catch(() => undefined);
                          showToast('Reply copied');
                        }}
                        className="w-9 h-8 flex items-center justify-center bg-transparent border-0 cursor-pointer"
                        style={{ color: 'inherit' }}
                      >
                        <Copy size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Helpful"
                        onClick={() => setChatFeedback(thread.id, msg.id, 'up')}
                        className="w-9 h-8 flex items-center justify-center bg-transparent border-0 cursor-pointer"
                        style={{ color: msg.feedback === 'up' ? 'var(--brand-sage)' : 'inherit' }}
                      >
                        <ThumbsUp size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Not helpful"
                        onClick={() => setChatFeedback(thread.id, msg.id, 'down')}
                        className="w-9 h-8 flex items-center justify-center bg-transparent border-0 cursor-pointer"
                        style={{ color: msg.feedback === 'down' ? 'var(--brand-terracotta)' : 'inherit' }}
                      >
                        <ThumbsDown size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="px-4 pb-5 pt-2 shrink-0 flex flex-col gap-1.5" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="card-inset flex items-center gap-2 rounded-full p-1.5 border"
              style={{ borderColor: 'var(--border)' }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about ΔT, Prakriti, Vikriti, or test symptoms..."
                className="flex-1 bg-transparent border-0 text-[14px] outline-none pl-3"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                aria-label="Send"
                className="w-9 h-9 rounded-full flex items-center justify-center border-0 cursor-pointer"
                style={{ background: 'var(--brand-deep)', color: '#F3EDE3' }}
              >
                <Send size={16} />
              </button>
            </form>
            <div className="text-muted-arovia text-center">
              Wellness guidance, not medical advice · Try typing “chest pain” to preview safety escalation.
            </div>
          </div>
        </>
      )}
    </div>
  );
};
