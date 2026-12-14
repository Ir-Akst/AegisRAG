import React from "react";
import { AlertTriangle, ChevronDown, ChevronRight, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "./Button";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  showDetails: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: "",
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(_error: Error, info: React.ErrorInfo): void {
    this.setState({ componentStack: info.componentStack || "" });
  }

  render() {
    if (this.state.hasError) {
      const details = [
        this.state.error?.message,
        this.state.error?.stack,
        this.state.componentStack,
      ]
        .filter(Boolean)
        .join("\n\n");

      return (
        <div
          className="rounded-[6px] border border-[var(--border)] border-l-2 border-l-[var(--danger)] bg-[var(--surface)] p-5 my-4 space-y-3 max-w-[720px] mx-auto"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="w-4 h-4 mt-0.5 shrink-0 text-[var(--danger)]"
              strokeWidth={1.75}
            />
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text)] m-0">
                Something went wrong displaying this page
              </h2>
              <p className="text-[13px] text-[var(--text-2)] mt-1 mb-0">
                You can reload the application or try rendering this view again.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => window.location.reload()}
              icon={<RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />}
            >
              Reload
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                this.setState({
                  hasError: false,
                  error: null,
                  componentStack: "",
                  showDetails: false,
                })
              }
              icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />}
            >
              Try Again
            </Button>
          </div>

          {details && (
            <div className="pt-1 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => this.setState((s) => ({ ...s, showDetails: !s.showDetails }))}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer"
              >
                {this.state.showDetails ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                <span>Show technical details</span>
              </button>
              {this.state.showDetails && (
                <pre className="mt-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12px] font-mono text-[var(--text-2)] overflow-x-auto max-h-52">
                  {details}
                </pre>
              )}
            </div>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
