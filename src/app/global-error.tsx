"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error ? String(error.digest ?? "") : "";

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090b",
          color: "#f4f4f5",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "32rem",
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(24,24,27,0.9)",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <p style={{ color: "#fbbf24", letterSpacing: "0.25em", fontSize: "10px" }}>
            PLANTGRID
          </p>
          <h1 style={{ fontSize: "24px", textTransform: "uppercase" }}>
            System fault
          </h1>
          <p style={{ color: "#a1a1aa", fontSize: "14px", lineHeight: 1.6 }}>
            The operations shell failed to load. Retry the request, or call direct dispatch on +27 69 834 3972.
          </p>
          {digest ? (
            <p style={{ color: "#71717a", fontSize: "10px", letterSpacing: "0.08em" }}>
              REFERENCE {digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: "24px",
              height: "44px",
              padding: "0 24px",
              background: "#fbbf24",
              color: "#09090b",
              border: 0,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
