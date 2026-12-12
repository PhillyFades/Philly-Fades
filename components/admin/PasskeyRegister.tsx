"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useState } from "react";

export function PasskeyRegister({ optionsPath, verifyPath }: { optionsPath: string; verifyPath: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function add() {
    setPending(true);
    setMessage(null);
    try {
      const optionsResponse = await fetch(optionsPath, { method: "POST", credentials: "same-origin" });
      const optionsPayload = await optionsResponse.json().catch(() => null);
      if (!optionsResponse.ok || !optionsPayload || optionsPayload.ok === false) {
        setMessage(typeof optionsPayload?.message === "string" ? optionsPayload.message : "A passkey could not be started.");
        return;
      }
      const credential = await startRegistration({ optionsJSON: optionsPayload });
      const verified = await fetch(verifyPath, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(credential),
      });
      if (!verified.ok) {
        setMessage("That passkey was not saved.");
        return;
      }
      window.location.reload();
    } catch {
      setMessage("The passkey prompt was closed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={add}
        disabled={pending}
        className="inline-flex h-9 items-center rounded-full bg-sun hover:bg-[#ffd633] px-4 text-sm font-semibold text-ink disabled:opacity-60"
      >
        {pending ? "Waiting for the passkey…" : "Add a passkey"}
      </button>
      {message ? <p className="mt-2 text-sm text-muted">{message}</p> : null}
    </div>
  );
}
