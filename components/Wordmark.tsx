export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <a
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontFamily: "var(--serif)",
        fontSize: 20,
        letterSpacing: "-0.01em",
        color: "var(--ink)",
      }}
    >
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: 10,
          background: "var(--terracotta)",
          color: "#fff7f1",
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--serif)",
          fontSize: 18,
          lineHeight: 1,
        }}
        aria-hidden="true"
      >
        k
      </span>
      kept
    </a>
  );
}
