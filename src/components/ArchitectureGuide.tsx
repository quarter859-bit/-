import { useState } from 'react';
import { Check, Copy, Database, Layers, MessageSquare } from 'lucide-react';
import {
  ARCHITECTURE_LAYERS,
  ERD_TABLES,
  NOTIFICATION_TEMPLATES,
} from '../data/schoolSeed';

export function ArchitectureGuide({ onBack }: { onBack?: () => void }) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      setCopiedIdx(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
            المخرجات الهندسية والتنفيذية لمنصة المدارس العراقية
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
            المعمارية ومخطط البيانات ونصوص الإشعارات
          </h1>
        </div>
        {onBack && (
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl border border-[#E4D6C4] dark:border-[#3E3026] bg-[#FFFDF9] dark:bg-[#241B15] text-xs font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] whitespace-nowrap"
          >
            العودة للوحة الرئيسية
          </button>
        )}
      </div>

      {/* 1. Architecture */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
          01. المعمارية التقنية القابلة للتوسع على مستوى العراق
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ARCHITECTURE_LAYERS.map((item) => (
            <article
              key={item.layer}
              className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 space-y-2"
            >
              <h3 className="font-display font-bold text-sm text-[#9C5A2D] dark:text-[#C98552]">
                {item.layer}
              </h3>
              <p className="text-sm font-bold text-[#2B1D14] dark:text-[#F4ECE2]">
                {item.stack}
              </p>
              <p className="text-xs text-[#6B5444] dark:text-[#BEA896] leading-relaxed">
                {item.rationale}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 2. ERD Schema */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Database className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
          02. مخطط قاعدة البيانات (الجداول الأساسية والعلاقات)
        </h2>
        <div className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F1E8DC] dark:bg-[#2E231C] text-xs text-[#6B5444] dark:text-[#BEA896]">
                <tr>
                  <th className="py-3 px-4 font-semibold">الجدول / المجموعة</th>
                  <th className="py-3 px-4 font-semibold">المفاتيح</th>
                  <th className="py-3 px-4 font-semibold">الحقول الرئيسية</th>
                  <th className="py-3 px-4 font-semibold">العلاقة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D6C4] dark:divide-[#3E3026]">
                {ERD_TABLES.map((tbl) => (
                  <tr key={tbl.name}>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#9C5A2D] dark:text-[#C98552] whitespace-nowrap">
                      {tbl.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap text-[#6B5444] dark:text-[#BEA896]">
                      {tbl.keys}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-[#2B1D14] dark:text-[#F4ECE2]">
                      {tbl.fields}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6B5444] dark:text-[#BEA896]">
                      {tbl.relation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Notification Templates */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#9C5A2D] dark:text-[#C98552]" />
          03. نصوص الإشعارات العربية الجاهزة (Push / SMS)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {NOTIFICATION_TEMPLATES.map((tpl, idx) => (
            <article
              key={`${tpl.category}-${tpl.title}`}
              className="bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#6B5444] dark:text-[#BEA896]">
                  {tpl.category} · <span className="font-bold text-[#2B1D14] dark:text-[#F4ECE2]">{tpl.title}</span>
                </p>
                <button
                  onClick={() => void handleCopy(tpl.text, idx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4D6C4] dark:border-[#3E3026] text-[11px] font-semibold hover:bg-[#F1E8DC] dark:hover:bg-[#2E231C] whitespace-nowrap"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="w-3 h-3 text-[#2F5D46]" />
                      تم النسخ
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      نسخ
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#2B1D14] dark:text-[#F4ECE2]">
                {tpl.text}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
