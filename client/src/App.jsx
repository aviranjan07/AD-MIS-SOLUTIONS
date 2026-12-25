import { Component, lazy, Suspense } from "react";

// Separate document entries keep the admin and studio CSS resets isolated.
const path = location.pathname.replace(/\/+$/, "");
const Page = lazy(() =>
  /^\/(admin|manager|super-admin|employee|client|student|profile|portal|login|forgot-password|reset-password|verify-email|access-denied)(\/|$)/.test(path)
    ? import("./Pages/AdminPage")
    : path === "/academy"
      ? import("./Pages/Academy")
      : ["/workspace/client", "/workspace"].includes(path)
        ? import("./Pages/Workspace")
        : import("./Pages/Public"),
);

window.addEventListener("error", () =>
  console.error("Application runtime error"),
);
window.addEventListener("unhandledrejection", () =>
  console.error("Unhandled application request"),
);

class RouteErrorBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    console.error("Route rendering failed");
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}
        >
          <h1>Unable to load this page</h1>
          <p>Something went wrong. Check your connection and reload.</p>
          <button type="button" onClick={() => location.reload()}>
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<div role="status">Loading...</div>}>
        <Page />
      </Suspense>
    </RouteErrorBoundary>
  );
}
