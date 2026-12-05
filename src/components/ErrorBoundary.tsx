import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('অ্যাপ্লিকেশন ত্রুটি:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-6 text-[#17201C] dark:bg-[#0D1311] dark:text-[#EDF2EF]">
          <div className="max-w-lg rounded-xl border border-[#E4E1D8] bg-white p-6 shadow-xs dark:border-[#23312B] dark:bg-[#131C19]">
            <h1 className="font-display text-xl font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
              একটি ত্রুটি ঘটেছে
            </h1>
            <p className="mt-2 text-sm text-[#526059] dark:text-[#9CAEA6]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#14533C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F422F] cursor-pointer"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
