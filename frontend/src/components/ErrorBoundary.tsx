import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("station render failed", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper-cool px-6 text-center text-ink">
        <p className="p3r-display text-xs text-electric">SIGNAL LOST</p>
        <h1 className="text-2xl font-bold">小站刚刚晃了一下。</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          页面渲染遇到了问题，刷新通常就能恢复。你的内容都安全地存在服务器上。
        </p>
        <button
          className="rounded-md bg-electric px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-hover"
          onClick={() => window.location.reload()}
        >
          重新加载
        </button>
      </main>
    );
  }
}
