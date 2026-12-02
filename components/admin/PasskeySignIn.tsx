"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { useState } from "react";

export function PasskeySignIn({
  optionsPath,
  verifyPath,
  nextPath,
}: {
  optionsPath: string;
  verifyPath: string;
  nextPath: string;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    setMessage(null);
    try {
      const optionsResponse = await fetch(optionsPath, { method: "POST", credentials: "same-origin" });
      const optionsPayload = await optionsResponse.json().catch(() => null);
      if (!optionsResponse.ok || !optionsPayload || optionsPayload.ok === false) {
        setMessage(typeof optionsPayload?.message === "string" ? optionsPayload.message : "A passkey sign-in could not be started.");
        return;
      }
      const credential = await startAuthentication({ optionsJSON: optionsPayload });
      const verified = await fetch(verifyPath, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(credential),
      });
      if (!verified.ok) {
        setMessage("That passkey could not be used.");
        return;
      }
      window.location.assign(nextPath);
    } catch {
      setMessage("The passkey prompt was closed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-[#e4dfd6] bg-white px-4 text-sm font-semibold text-[#1c1915] hover:border-[#1c1915] disabled:opacity-60"
      >
        {pending ? "Waiting for the passkey…" : "Sign in with passkey"}
      </button>
      {message ? <p className="mt-2 text-sm leading-5 text-muted">{message}</p> : null}
    </div>
  );
}
