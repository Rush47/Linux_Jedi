import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  public constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  public static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Nieoczekiwany błąd renderowania interfejsu.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Linux_Jedi UI Boundary]', error, info.componentStack);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen w-full items-center justify-center bg-[#070a10] px-4 py-8 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/35 bg-[#0c121e] p-5 shadow-2xl">
            <h1 className="font-display text-base font-bold text-amber-300">
              Przywracanie podglądu Linux_Jedi Client v21
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Przeglądarka napotkała błąd podczas renderowania widoku. Kliknij poniżej, aby
              bezpiecznie wznowić podgląd systemu.
            </p>
            {this.state.errorMessage && (
              <div className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-[#060911] p-2.5 font-mono text-[11px] text-rose-300">
                {this.state.errorMessage}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Wznów widok
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                Odśwież stronę
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
