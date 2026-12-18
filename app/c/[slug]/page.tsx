import Link from "next/link";
import { notFound } from "next/navigation";
import { Monogram } from "@/components/Monogram";
import { getSessionUser } from "@/lib/auth";
import {
  formatDate,
  getCardBySlug,
  getSharedMessages,
  occasionLabel,
} from "@/lib/cards";

export default async function PublicCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) notFound();

  const messages = await getSharedMessages(card.id);
  const user = await getSessionUser();
  const isOwner = user?.id === card.owner_id;

  const occasionLine =
    card.occasion === "wedding"
      ? `Their wedding${card.event_date ? ` · ${formatDate(card.event_date)}` : ""}`
      : `A life remembered${card.event_date ? ` · ${formatDate(card.event_date)}` : ""}`;

  return (
    <main className="page" style={{ paddingTop: 36 }}>
      <div className="column">
        {isOwner ? (
          <div className="row-between" style={{ marginBottom: 20 }}>
            <span className="tag">Your card</span>
            <Link className="btn-ghost" href={`/dashboard?card=${card.slug}`}>
              Open dashboard
            </Link>
          </div>
        ) : null}

        <header style={{ textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Monogram names={card.honorees} />
          </div>
          <h1 style={{ fontSize: 32, marginTop: 18 }}>{card.title}</h1>
          <p className="small muted" style={{ marginTop: 8, letterSpacing: "0.02em" }}>
            {occasionLine}
          </p>
          <p
            className="serif"
            style={{
              fontStyle: "italic",
              fontSize: 17,
              color: "var(--ink-soft)",
              marginTop: 18,
            }}
          >
            {card.occasion === "wedding"
              ? "A card from the people who love them."
              : "A place to write what they meant to you."}
          </p>
        </header>

        <div
          aria-hidden="true"
          style={{
            width: 40,
            height: 1,
            background: "var(--gold)",
            margin: "28px auto",
            opacity: 0.7,
          }}
        />

        {messages.length > 0 ? (
          <div>
            {messages.map((message, index) => (
              <article key={message.id}>
                {index > 0 ? (
                  <div style={{ display: "flex", justifyContent: "center", padding: "22px 0" }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: "50%",
                        background: "var(--gold)",
                        opacity: 0.75,
                        display: "block",
                      }}
                    />
                  </div>
                ) : null}
                <p className="message-body" style={{ fontSize: 17 }}>
                  {message.body}
                </p>
                <p
                  className="serif"
                  style={{ color: "var(--terracotta)", fontSize: 16, marginTop: 8 }}
                >
                  — {message.guest_name}
                </p>
              </article>
            ))}
          </div>
        ) : null}

        <p className="small muted" style={{ textAlign: "center", marginTop: messages.length ? 30 : 12 }}>
          {messages.length === 0
            ? "Be the first to write in the book."
            : `${messages.length} ${messages.length === 1 ? "message" : "messages"} so far`}
        </p>

        <div style={{ marginTop: 18 }}>
          <Link className="btn btn-primary" href={`/c/${card.slug}/write`}>
            Write in the book
          </Link>
        </div>

        {card.occasion === "funeral" ? (
          <p className="small muted" style={{ textAlign: "center", marginTop: 14 }}>
            Some messages are kept private to the family.
          </p>
        ) : null}

        <p className="footer-note">
          {occasionLabel(card.occasion)} card · made with Kept
        </p>
      </div>
    </main>
  );
}
