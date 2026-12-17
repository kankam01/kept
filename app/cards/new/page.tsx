"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/Wordmark";
import { formatDate, type Occasion } from "@/lib/shared";

export default function NewCardPage() {
  const router = useRouter();
  const [occasion, setOccasion] = useState<Occasion>("wedding");
  const [title, setTitle] = useState("");
  const [honorees, setHonorees] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [closesOn, setClosesOn] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const response = await fetch("/api/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ occasion, title, honorees, eventDate, closesOn }),
    });
    const data = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(data.error ?? "Could not create the card.");
      return;
    }
    router.push(`/dashboard?card=${data.slug}`);
  }

  return (
    <main className="page">
      <div className="column">
        <div className="row-between" style={{ marginBottom: 28 }}>
          <Wordmark href="/dashboard" />
          <a className="btn-ghost" href="/dashboard">
            Cancel
          </a>
        </div>

        <form onSubmit={create} className="stack">
          <div>
            <div className="eyebrow">Create a card</div>
            <h1 style={{ marginTop: 8 }}>Who are we celebrating?</h1>
            <p className="lede">
              Two minutes and you have a link to share. You can change anything later.
            </p>
          </div>

          <div className="stack-sm">
            <button
              type="button"
              className="choice"
              data-selected={occasion === "wedding"}
              onClick={() => setOccasion("wedding")}
            >
              <span style={{ color: "var(--terracotta)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="9" cy="14" r="5" />
                  <circle cx="15" cy="10" r="5" />
                </svg>
              </span>
              <span>
                <span className="choice-title">Wedding</span>
                <span className="choice-sub" style={{ display: "block" }}>
                  A happy day, and everyone can read what people wrote
                </span>
              </span>
            </button>

            <button
              type="button"
              className="choice"
              data-selected={occasion === "funeral"}
              onClick={() => setOccasion("funeral")}
            >
              <span style={{ color: "var(--terracotta)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M12 3c1.6 1.6 2.4 3.2 2.4 4.8 0 1.8-1.1 3.2-2.4 3.2s-2.4-1.4-2.4-3.2C9.6 6.2 10.4 4.6 12 3z" />
                  <path d="M9 13h6v7H9z" />
                  <path d="M7.5 20h9" />
                </svg>
              </span>
              <span>
                <span className="choice-title">Funeral</span>
                <span className="choice-sub" style={{ display: "block" }}>
                  A life remembered, kept close to the family
                </span>
              </span>
            </button>
          </div>

          <label className="field">
            <span>Card title</span>
            <input
              className="input"
              placeholder={occasion === "wedding" ? "Ama & Kwesi" : "In memory of Kwame Asante"}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Who it is for</span>
            <input
              className="input"
              placeholder={
                occasion === "wedding" ? "Ama Serwaa & Kwesi Boateng" : "Kwame Asante, 1948 – 2026"
              }
              value={honorees}
              onChange={(event) => setHonorees(event.target.value)}
              required
            />
            <span className="field-hint">This is the line people read first on the card.</span>
          </label>

          <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
            <label className="field" style={{ flex: 1 }}>
              <span>{occasion === "wedding" ? "Wedding day" : "Service day"}</span>
              <input
                className="input"
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
              />
            </label>
            <label className="field" style={{ flex: 1 }}>
              <span>Messages close on</span>
              <input
                className="input"
                type="date"
                value={closesOn}
                onChange={(event) => setClosesOn(event.target.value)}
              />
            </label>
          </div>

          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>
              How the card opens
            </div>
            <div className="serif" style={{ fontSize: 24, lineHeight: 1.2 }}>
              {title || (occasion === "wedding" ? "Ama & Kwesi" : "In memory of Kwame Asante")}
            </div>
            <div className="muted small" style={{ marginTop: 6 }}>
              {honorees || (occasion === "wedding" ? "Ama Serwaa & Kwesi Boateng" : "Kwame Asante")}
              {eventDate ? ` · ${formatDate(eventDate)}` : ""}
            </div>
            <hr className="hairline" style={{ margin: "14px 0" }} />
            <div className="small muted">
              {occasion === "wedding"
                ? "Messages show on the card as they arrive."
                : "Messages go to the family first. Guests can choose to share theirs."}
            </div>
          </div>

          {error ? <p className="notice notice-error">{error}</p> : null}

          <div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Creating the card…" : "Create the card"}
            </button>
            <p className="small muted" style={{ textAlign: "center", marginTop: 10 }}>
              About two minutes. Nothing is shared until you send the link.
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}
