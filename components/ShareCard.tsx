"use client";

import { useState } from "react";

/**
 * The share block. Sharing is what an owner does most, so the WhatsApp button
 * is one tap and the link is selectable if they would rather paste it.
 */
export function ShareCard({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older browsers: fall back to selecting the text field.
      const field = document.getElementById("share-link") as HTMLInputElement | null;
      field?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  const message = `${title} — leave a message here: ${url}`;

  return (
    <div className="stack-sm">
      <div className="row">
        <input
          id="share-link"
          className="input"
          value={url}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
          style={{ fontFamily: "var(--sans)", fontSize: 13, textOverflow: "ellipsis" }}
        />
        <button type="button" className="btn btn-secondary btn-small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <a
        className="btn btn-primary"
        href={`https://wa.me/?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noreferrer"
      >
        Share on WhatsApp
      </a>
    </div>
  );
}
