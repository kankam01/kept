/**
 * The card's face when there is no photograph: initials in a warm circle.
 * It keeps the page feeling like a keepsake instead of an empty image slot.
 */
export function Monogram({
  names,
  size = 84,
}: {
  names: string;
  size?: number;
}) {
  const initials = names
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "var(--cream)",
        border: "1px solid var(--line)",
        color: "var(--terracotta)",
        display: "grid",
        placeItems: "center",
        fontFamily: "var(--serif)",
        fontSize: size * 0.4,
        letterSpacing: "0.02em",
        flex: "0 0 auto",
      }}
    >
      {initials || "·"}
    </div>
  );
}
