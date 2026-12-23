import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Home, TrendingUp, PersonStanding } from 'lucide-react';
import { useArovia } from '../../context/AroviaContext';
import { AroviaMark } from '../ui/Primitives';
import type { MainTab } from '../../types/arovia';

const TABS: { id: MainTab; label: string; Icon: React.FC<{ size?: number; strokeWidth?: number }> }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'trends', label: 'Trends', Icon: TrendingUp },
  { id: 'learn', label: 'Learn', Icon: BookOpen },
  { id: 'activities', label: 'Activities', Icon: PersonStanding },
];

export const BottomNav: React.FC = () => {
  const { activeTab, switchTab, openAsk } = useArovia();

  return (
    <div className="bottom-nav-scrim absolute left-0 right-0 bottom-0 z-30 pointer-events-none px-3.5 pb-5 pt-8">
      <div className="flex items-center gap-2.5 pointer-events-auto">
        <nav
          aria-label="Primary navigation"
          className="glass-pill flex-1 h-[62px] rounded-[28px] flex items-center justify-around px-1.5"
        >
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id && label !== 'Suggested';
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                aria-current={active && label !== 'Suggested' ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center gap-0.5 flex-1 h-[48px] rounded-[20px] cursor-pointer bg-transparent border-0 transition"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontSize: 11,
                  fontWeight: active ? 700 : 500,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[20px]"
                    style={{
                      background: 'var(--nav-pill-bg)',
                      border: '1px solid var(--border-accent)',
                    }}
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                <span className="relative z-10 leading-none">{label}</span>
              </button>
            );
          })}
        </nav>

        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => openAsk()}
          aria-label="Ask Arovia"
          className="relative ask-orb-circle ask-fab w-[62px] h-[62px] rounded-full flex items-center justify-center shrink-0 cursor-pointer border-2"
          style={{
            background: 'var(--ask-orb-bg)',
            borderColor: 'var(--surface)',
            boxShadow: 'var(--ask-glow)',
          }}
        >
          <AroviaMark size={28} />
        </motion.button>
      </div>
    </div>
  );
};

export const FloatingAskButton: React.FC<{ onClick: () => void; label?: string }> = ({
  onClick,
  label = 'Ask Arovia',
}) => (
  <div className="absolute right-5 bottom-6 z-30 pointer-events-auto">
    <motion.button
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.93 }}
      onClick={onClick}
      aria-label={label}
      className="relative ask-orb-circle ask-fab w-[58px] h-[58px] rounded-full flex items-center justify-center cursor-pointer border-2"
      style={{
        background: 'var(--ask-orb-bg)',
        borderColor: 'var(--surface)',
        boxShadow: 'var(--ask-glow)',
      }}
    >
      <AroviaMark size={29} />
    </motion.button>
  </div>
);
