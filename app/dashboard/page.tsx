import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Monogram } from "@/components/Monogram";
import { ShareCard } from "@/components/ShareCard";
import { SignOutButton } from "@/components/SignOutButton";
import { Wordmark } from "@/components/Wordmark";
import { displayPhone, getSessionUser } from "@/lib/auth";
import {
  formatDate,
  getCardForOwner,
  getCardsForOwner,
  getMessages,
  timeAgo,
} from "@/lib/cards";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ card?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");

  const cards = await getCardsForOwner(user.id);
  const { card: requested } = await searchParams;

  if (cards.length === 0) {
    return (
      <main className="page">
        <div className="column">
          <div className="row-between" style={{ marginBottom: 32 }}>
            <Wordmark href="/dashboard" />
            <SignOutButton />
          </div>
          <div className="panel" style={{ textAlign: "center", padding: "32px 22px" }}>
            <h1 style={{ fontSize: 24 }}>You have no card yet</h1>
            <p className="lede">
              Make one in two minutes, then share the link on WhatsApp. Every message people write
              lands here.
            </p>
            <Link className="btn btn-primary" href="/cards/new" style={{ marginTop: 20 }}>
              Create a card
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const active =
    (requested ? await getCardForOwner(requested, user.id) : null) ?? cards[0];
  const messages = await getMessages(active.id);
  const privateCount = messages.filter((message) => message.visibility === "family").length;

  const headerList = await headers();
  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https";
  const shareUrl = `${protocol}://${host}/c/${active.slug}`;

  return (
    <main className="page">
      <div className="column">
        <div className="row-between" style={{ marginBottom: 20 }}>
          <Wordmark href="/dashboard" />
          <div className="row" style={{ gap: 4 }}>
            <Link className="btn btn-secondary btn-small" href="/cards/new">
              New card
            </Link>
            <SignOutButton />
          </div>
        </div>

        {cards.length > 1 ? (
          <div className="row" style={{ gap: 8, overflowX: "auto", paddingBottom: 4, marginBottom: 16 }}>
            {cards.map((card) => (
              <Link
                key={card.id}
                href={`/dashboard?card=${card.slug}`}
                className="pill"
                style={{
                  borderColor: card.id === active.id ? "var(--terracotta)" : undefined,
                  background: card.id === active.id ? "var(--terracotta-soft)" : undefined,
                  color: card.id === active.id ? "var(--terracotta-dark)" : undefined,
                }}
              >
                {card.title}
              </Link>
            ))}
          </div>
        ) : null}

        <section className="stack-sm">
          <div className="row">
            <Monogram names={active.honorees} size={44} />
            <div className="spacer">
              <div className="eyebrow">Your card</div>
              <div className="serif" style={{ fontSize: 20 }}>
                {active.title}
              </div>
              <p className="small muted" style={{ margin: "4px 0 0" }}>
                {active.occasion === "wedding" ? "Wedding" : "Funeral"}
                {active.event_date ? ` · ${formatDate(active.event_date)}` : ""}
                {active.closes_on ? ` · closes ${formatDate(active.closes_on)}` : ""}
              </p>
            </div>
            <Link
              className="btn btn-secondary btn-small"
              href={`/c/${active.slug}`}
              target="_blank"
            >
              View
            </Link>
          </div>
        </section>

        <section
          className="card"
          style={{ marginTop: 18, padding: "20px 20px 18px", display: "flex", gap: 18 }}
        >
          <div style={{ minWidth: 92 }}>
            <div className="serif" style={{ fontSize: 38, lineHeight: 1 }}>
              {messages.length}
            </div>
            <div className="eyebrow" style={{ marginTop: 6 }}>
              {messages.length === 1 ? "Message" : "Messages"}
            </div>
          </div>
          <div style={{ width: 1, background: "var(--line)" }} />
          <div style={{ paddingTop: 6 }}>
            <div className="serif" style={{ fontSize: 20, color: "var(--ink-soft)" }}>
              {privateCount}
            </div>
            <div className="small muted" style={{ marginTop: 4 }}>
              {privateCount === 1 ? "kept private to the family" : "kept private to the family"}
            </div>
          </div>
        </section>

        <section id="share" style={{ marginTop: 18 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            Share the link
          </div>
          <ShareCard url={shareUrl} title={active.title} />
        </section>

        <section style={{ marginTop: 26 }}>
          <div className="row-between" style={{ marginBottom: 4 }}>
            <div className="eyebrow">Messages</div>
            <span className="small muted">Newest first</span>
          </div>

          {messages.length === 0 ? (
            <div className="panel" style={{ marginTop: 8 }}>
              <p className="serif" style={{ fontSize: 18, margin: 0 }}>
                No messages yet.
              </p>
              <p className="small muted" style={{ marginTop: 6, marginBottom: 0 }}>
                Share the link above. The first one usually arrives within the hour.
              </p>
            </div>
          ) : (
            <div>
              {messages.map((message) => (
                <article key={message.id} className="message">
                  <div className="avatar" aria-hidden="true">
                    {message.guest_name.slice(0, 1).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="message-name">{message.guest_name}</div>
                    <p
                      className="message-body"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {message.body}
                    </p>
                    <div className="message-meta">
                      <span>{timeAgo(message.created_at)}</span>
                      {message.visibility === "family" ? (
                        <span className="pill" style={{ padding: "2px 9px", fontSize: 11 }}>
                          Private
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {messages.length > 0 ? (
          <p className="small muted" style={{ textAlign: "center", marginTop: 22 }}>
            All {messages.length} {messages.length === 1 ? "message" : "messages"}
          </p>
        ) : null}

        <p className="footer-note">
          Signed in as {displayPhone(user.phone)} · <Link href={`/c/${active.slug}`}>see the public page</Link>
        </p>
      </div>
    </main>
  );
}
