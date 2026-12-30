import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في عرض الصفحة.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('UI ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 bg-[#FAF6F0] dark:bg-[#1A130F] text-[#2B1D14] dark:text-[#F4ECE2]"
        >
          <div className="max-w-md w-full bg-[#FFFDF9] dark:bg-[#241B15] border border-[#E4D6C4] dark:border-[#3E3026] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#FAECEA] dark:bg-[#3A2220] text-[#9A332A] dark:text-[#DF7367] flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold mb-2">
              تعذّر إكمال العرض
            </h2>
            <p className="text-sm text-[#6B5444] dark:text-[#BEA896] mb-6 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#9C5A2D] hover:bg-[#7E4620] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
