import { useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'inline',
}: {
  variant?: 'inline' | 'banner';
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <button
          onClick={() => void handleClick()}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F1E8DC] dark:bg-[#2E231C] hover:bg-[#E4D6C4] dark:hover:bg-[#3A2C22] border border-[#E4D6C4] dark:border-[#3E3026] text-xs font-bold text-[#2B1D14] dark:text-[#F4ECE2] transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-[#9C5A2D] dark:text-[#C98552]" />
          تثبيت التطبيق على الهاتف أو الحاسوب
        </button>
      ) : (
        <button
          onClick={() => void handleClick()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold text-[#2B1D14] dark:text-[#F4ECE2] hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#9C5A2D] dark:text-[#C98552]" />
          <span className="hidden sm:inline">تثبيت التطبيق</span>
        </button>
      )}

      {showGuide && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1E8DC] dark:bg-[#2E231C] flex items-center justify-center text-[#9C5A2D] dark:text-[#C98552]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#2B1D14] dark:text-[#F4ECE2]">
                    تثبيت تطبيق مِرسال المدارس
                  </h3>
                  <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                    يعمل كـ تطبيق كامل على الشاشة الرئيسية
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#2B1D14] dark:text-[#F4ECE2] leading-relaxed list-decimal list-inside">
                <li>
                  افتح الرابط في متصفح <strong>Safari</strong> على الآيفون أو الآيباد.
                </li>
                <li>
                  اضغط زر <strong className="inline-flex items-center gap-1">المشاركة <Share className="w-3.5 h-3.5 inline" /></strong> في شريط المتصفح بالأسفل.
                </li>
                <li>
                  اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> ثم اضغط <strong>إضافة</strong>.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#2B1D14] dark:text-[#F4ECE2] leading-relaxed list-decimal list-inside">
                <li>
                  افتح رابط التطبيق مباشرةً في متصفح <strong>Chrome</strong> أو <strong>Edge</strong> (وليس داخل نافذة المعاينة).
                </li>
                <li>
                  على <strong>أندرويد</strong>: اضغط قائمة المتصفح (⋮) ثم اختر <strong>تثبيت التطبيق (Install App)</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>
                  على <strong>الحاسوب</strong>: اضغط أيقونة التثبيت في شريط العنوان لتشغيله كبرنامج مستقل.
                </li>
              </ol>
            )}

            <button
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white font-display font-bold text-sm transition-colors"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
