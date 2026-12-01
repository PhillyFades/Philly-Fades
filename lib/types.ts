export type FieldErrors = Record<string, string>;

export type ActionResult =
  | {
      ok: true;
      id: string;
      checkoutUrl: string | null;
      detail?: string;
    }
  | {
      ok: false;
      error: string;
      code: "not_configured" | "validation" | "insert_failed";
      fieldErrors?: FieldErrors;
    };

export const NOT_CONFIGURED_MESSAGE =
  "This form cannot save a request yet. Reach Mike on Instagram, or book an in-shop chair at Barbers on Broad.";
