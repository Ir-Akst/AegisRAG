import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "./Button";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="rounded-[6px] border border-[var(--border)] border-l-2 border-l-[var(--danger)] bg-[var(--surface)] p-4 my-4 space-y-3"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="w-4 h-4 mt-0.5 shrink-0 text-[var(--danger)]"
              strokeWidth={1.75}
            />
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text)] m-0">
                Module Rendering Error
              </h2>
              <p className="text-[12px] text-[var(--text-2)] mt-1 mb-0">
                {this.state.error?.message || "An unexpected UI error occurred while rendering this view."}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => this.setState({ hasError: false, error: null })}
            icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />}
          >
            Recover View
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
