"use client";

import Link from "next/link";
import { useState } from "react";
import { visibilityLabel, type Visibility } from "@/lib/shared";

const MAX = 500;

/**
 * The guest's page: it should read like a page in a book that someone has
 * already started writing on, not like a form.
 */
export function WriteForm({
  slug,
  honorees,
  initialVisibility,
}: {
  slug: string;
  honorees: string;
  initialVisibility: Visibility;
}) {
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<Visibility>(initialVisibility);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const response = await fetch(`/api/cards/${slug}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: name, body, visibility }),
    });
    const data = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(data.error ?? "Could not save your message.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="stack" style={{ textAlign: "center", paddingTop: 40 }}>
        <div className="serif" style={{ fontSize: 26 }}>
          Your message is in the book.
        </div>
        <p className="lede">
          {visibility === "everyone"
            ? "It is on the card now, for everyone who opens the link."
            : "It went to the family only. They will read it."}
        </p>
        <Link className="btn btn-primary" href={`/c/${slug}`} style={{ marginTop: 12 }}>
          See the card
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack">
      <p className="serif" style={{ fontStyle: "italic", fontSize: 22, margin: 0 }}>
        Dear {honorees},
      </p>

      <div className="card" style={{ padding: 18 }}>
        <textarea
          className="textarea"
          placeholder="Write what you would say if you were standing in front of them…"
          value={body}
          maxLength={MAX}
          onChange={(event) => setBody(event.target.value)}
          style={{ border: 0, background: "transparent", padding: 0, minHeight: 200 }}
          autoFocus
        />
        <div className="row-between small muted" style={{ marginTop: 10 }}>
          <span>{name ? `— ${name}` : "Your name goes here"}</span>
          <span>
            {body.length} of {MAX}
          </span>
        </div>
      </div>

      <label className="field">
        <span>Your name</span>
        <input
          className="input"
          placeholder="Adwoa Mensah"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </label>

      <div>
        <button
          type="button"
          className="quiet-row"
          onClick={() => setVisibility(visibility === "everyone" ? "family" : "everyone")}
        >
          <span>Who can read it</span>
          <span className="quiet-value">
            {visibilityLabel(visibility)}
            <span aria-hidden="true" style={{ color: "var(--muted)" }}>
              ⌄
            </span>
          </span>
        </button>
        <p className="small muted" style={{ margin: 0 }}>
          Change it any time. It only decides who reads your words.
        </p>
      </div>

      {error ? <p className="notice notice-error">{error}</p> : null}

      <div>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Signing the book…" : "Sign the book"}
        </button>
        <p className="small muted" style={{ textAlign: "center", marginTop: 10 }}>
          {visibility === "everyone"
            ? "Anyone with the link will be able to read this."
            : "Only the family will read this."}
        </p>
      </div>
    </form>
  );
}
