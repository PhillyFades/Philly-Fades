"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { resolveSuggestion, splitUnit, suggestAddresses, US_STATES, type AddressSuggestion } from "@/lib/address";
import type { FieldErrors } from "@/lib/types";
import { fieldMax } from "@/lib/validators";

export function AddressFields({
  errors,
  legend,
  resetKey = 0,
  onFill,
  initial,
}: {
  errors: FieldErrors;
  legend: string;
  resetKey?: number;
  onFill?: (names: string[]) => void;
  initial?: { line1?: string; line2?: string; city?: string; state?: string; zip?: string };
}) {
  const listId = useId();
  const [line1, setLine1] = useState(initial?.line1 ?? "");
  const [line2, setLine2] = useState(initial?.line2 ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [state, setState] = useState(initial?.state || "PA");
  const [zip, setZip] = useState(initial?.zip ?? "");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [openState, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const skipLookup = useRef(false);
  // A saved address shows as is, without opening suggestions on load.
  const savedLine1 = useRef(initial?.line1);
  const open = openState && line1.trim().length >= 3 && suggestions.length > 0;

  const [lastReset, setLastReset] = useState(resetKey);
  if (lastReset !== resetKey) {
    setLastReset(resetKey);
    setLine1("");
    setLine2("");
    setCity("");
    setState("PA");
    setZip("");
    setSuggestions([]);
    setOpen(false);
  }

  useEffect(() => {
    if (skipLookup.current) {
      skipLookup.current = false;
      return;
    }
    const query = splitUnit(line1).street;
    if (query.length < 3 || line1 === savedLine1.current) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      suggestAddresses(query)
        .then((next) => {
          if (controller.signal.aborted) return;
          setSuggestions(next);
          setActive(-1);
          setOpen(next.length > 0);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setSuggestions([]);
          setOpen(false);
        });
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [line1]);

  async function choose(suggestion: AddressSuggestion) {
    setOpen(false);
    const parts = await resolveSuggestion(suggestion);
    const typed = splitUnit(line1);
    const typedNumber = typed.street.match(/^\d+[a-z]?\b/i)?.[0];
    // A street-only match keeps the house number the person already typed.
    const street = typedNumber && !/^\d/.test(parts.addressLine1) ? `${typedNumber} ${parts.addressLine1}` : parts.addressLine1;
    // Skip the lookup the new value would trigger; an unchanged value triggers none.
    skipLookup.current = street !== line1;
    setLine1(street);
    setLine2(parts.addressLine2 || typed.unit || line2);
    setCity(parts.city);
    setState(parts.state || "PA");
    setZip(parts.zip);
    setSuggestions([]);
    onFill?.(["addressLine1", "addressLine2", "city", "state", "zip"]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index < 0 ? (step > 0 ? 0 : suggestions.length - 1) : (index + step + suggestions.length) % suggestions.length));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      void choose(suggestions[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <fieldset className="space-y-4">
      <legend className="text-base font-semibold text-white">{legend}</legend>
      {/* Two columns on phones too: street, unit and city span both; state and ZIP share a row. */}
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-x-3 gap-y-5 md:grid-cols-2 md:gap-5">
        <div className="col-span-2 text-sm text-white">
        <label className="block" htmlFor="addressLine1">
          <span className="mb-2 block font-medium">Street address</span>
          <input
            id="addressLine1"
            name="addressLine1"
            maxLength={fieldMax.addressLine1}
            value={line1}
            placeholder="Start typing, then pick the address"
            autoComplete="address-line1"
            role="combobox"
            aria-invalid={errors.addressLine1 ? true : undefined}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open}
            aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
            required
            onChange={(event) => {
              setLine1(event.target.value);
              if (splitUnit(event.target.value).street.length < 3) setOpen(false);
            }}
            onKeyDown={onKeyDown}
            onFocus={() => {
              if (suggestions.length) setOpen(true);
            }}
            onBlur={() => setOpen(false)}
          />
        </label>
        {/* In the page flow, not floating, so the list never covers the city and ZIP fields. */}
        {open ? (
          <ul id={listId} role="listbox" aria-label="Address suggestions" className="mt-1 overflow-hidden rounded-xl border border-white/15 bg-ink py-1">
            {suggestions.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={`cursor-pointer px-4 py-3 text-sm text-white ${index === active ? "bg-sun/15" : "hover:bg-sun/10"}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(item)}
              >
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}
        {errors.addressLine1 ? <span className="mt-2 block text-sm text-[#ffb4b4]">{errors.addressLine1}</span> : null}
        </div>
        <label className="block text-sm text-white max-md:col-span-2" htmlFor="addressLine2">
          <span className="mb-2 block font-medium">Apt, suite, or unit</span>
          <input
            id="addressLine2"
            name="addressLine2"
            maxLength={fieldMax.addressLine2}
            value={line2}
            autoComplete="address-line2"
            onChange={(event) => setLine2(event.target.value)}
          />
        </label>
        <label className="block text-sm text-white max-md:col-span-2" htmlFor="city">
          <span className="mb-2 block font-medium">City</span>
          <input
            id="city"
            name="city"
            maxLength={fieldMax.city}
            value={city}
            autoComplete="address-level2"
            aria-invalid={errors.city ? true : undefined}
            required
            onChange={(event) => setCity(event.target.value)}
          />
          {errors.city ? <span className="mt-2 block text-sm text-[#ffb4b4]">{errors.city}</span> : null}
        </label>
        <label className="block text-sm text-white" htmlFor="addressState">
          <span className="mb-2 block font-medium">State</span>
          <select
            id="addressState"
            name="state"
            value={state}
            autoComplete="address-level1"
            aria-invalid={errors.state ? true : undefined}
            onChange={(event) => setState(event.target.value)}
          >
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          {errors.state ? <span className="mt-2 block text-sm text-[#ffb4b4]">{errors.state}</span> : null}
        </label>
        <label className="block text-sm text-white" htmlFor="zip">
          <span className="mb-2 block font-medium">ZIP</span>
          <input
            id="zip"
            name="zip"
            value={zip}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            aria-invalid={errors.zip ? true : undefined}
            required
            onChange={(event) => setZip(event.target.value.replace(/\D/g, "").slice(0, 5))}
          />
          {errors.zip ? <span className="mt-2 block text-sm text-[#ffb4b4]">{errors.zip}</span> : null}
        </label>
      </div>
    </fieldset>
  );
}
