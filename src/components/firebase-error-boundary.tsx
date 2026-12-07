import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Admin ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.error) {
      let friendly = this.state.error.message;
      try {
        const parsed = JSON.parse(friendly) as { error?: string; operationType?: string; path?: string };
        if (parsed?.error) {
          friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? "op"} on ${parsed.path})` : ""}`;
        }
      } catch {
        // non-JSON error message
      }
      return (
        <div className="desk-bg grid min-h-svh place-items-center p-6 text-[#1a1814]">
          <div className="w-full max-w-md rounded-2xl border border-[#e4ddd2] bg-[#fffdf8] p-6 shadow-sm">
            <p className="text-[11px] font-medium tracking-[0.26em] text-[#7a5a24]">NAMRATA STUDY LIBRARY</p>
            <h1 className="mt-2 text-2xl font-semibold">Firestore Error</h1>
            <p className="mt-2 break-words text-sm text-slate-600">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#12110e] px-4 py-2.5 text-sm text-[#f6f3ec]"
            >
              Reload Admin
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
