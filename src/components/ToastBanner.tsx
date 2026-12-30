import { Bell, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { ToastNotice } from '../types/school';

interface ToastBannerProps {
  notice: ToastNotice | null;
  onDismiss: () => void;
}

export function ToastBanner({ notice, onDismiss }: ToastBannerProps) {
  if (!notice) return null;

  const toneStyles =
    notice.tone === 'positive'
      ? 'bg-[#EBF3EE] dark:bg-[#1E2F26] border-[#C5DDD0] dark:border-[#325241] text-[#234736] dark:text-[#9FD3B6]'
      : notice.tone === 'warning'
        ? 'bg-[#FBF1E3] dark:bg-[#332515] border-[#EBD1AA] dark:border-[#5C4122] text-[#7E4612] dark:text-[#EBB978]'
        : 'bg-[#FFFDF9] dark:bg-[#241B15] border-[#E4D6C4] dark:border-[#3E3026] text-[#2B1D14] dark:text-[#F4ECE2]';

  const Icon =
    notice.tone === 'positive'
      ? CheckCircle2
      : notice.tone === 'warning'
        ? AlertTriangle
        : Bell;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:left-6 z-50 sm:w-[400px] no-print"
    >
      <div
        className={`flex items-start gap-3 p-4 rounded-2xl border shadow-lg transition-all ${toneStyles}`}
      >
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-sm leading-snug">
            {notice.title}
          </p>
          <p className="text-xs opacity-90 mt-1 leading-relaxed">{notice.body}</p>
        </div>
        <button
          onClick={onDismiss}
          aria-label="إغلاق الإشعار"
          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
