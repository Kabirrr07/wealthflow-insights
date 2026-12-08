import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
  /** Optional label surfaced in the console to locate the failing subtree. */
  label?: string;
}

interface State {
  hasError: boolean;
  error: Error | undefined;
}

/**
 * Last-resort React error boundary.
 *
 * TanStack Router's `errorComponent` only catches loader/route errors. A
 * throw inside a shared provider or the shell (e.g. malformed localStorage
 * data from an older app version, or a crash in a nested chart) bubbles past
 * it and unmounts the whole tree — which is what causes the intermittent
 * "white screen". This boundary catches those and shows a recoverable
 * fallback with a retry, so one bad render never blanks the app.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, error: undefined };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error(
      `[ErrorBoundary${this.props.label ? `: ${this.props.label}` : ""}]`,
      error,
      info?.componentStack,
    );
  }

  reset = (): void =>
    this.setState((prev: State): State => ({ ...prev, hasError: false, error: undefined }));

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Something went wrong</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              The page hit an unexpected error. Your data is safe — try again, or head back home.
            </p>
            {this.state.error?.message ? (
              <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-left font-mono text-[11px] text-muted-foreground break-words">
                {this.state.error.message}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                onClick={this.reset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <RotateCw className="h-4 w-4" />
                Try again
              </button>
              <a
                href="/"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <Home className="h-4 w-4" />
                Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
