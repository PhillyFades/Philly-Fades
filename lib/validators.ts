import { stateCode, type AddressInput } from "@/lib/address";
import { isDateOpen, type ScheduleBlock } from "@/lib/availability";
import { referrerRoles } from "@/content/site";
import { findRequestKind, requestKinds } from "@/content/requests";
import { feePlans, memberships } from "@/content/pricing";
import type { FieldErrors } from "@/lib/types";
import { eventHours } from "@/lib/event-pricing";
import { eventKindIds, findBarber, findCrowdMix, findServiceChoice, type CrowdMixId, type EventServiceId } from "@/content/event-services";
import { addressTypes, demographicForReason, qualifyingReasons, type AddressType, type QualifyingReason } from "@/content/compliance";

export type BookingInput = AddressInput & {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  requestedDate: string;
  requestedTime: string;
  demographicCategory: string;
  feePlan: string;
  eligibilityConfirmed: boolean;
  qualifyingReason: QualifyingReason;
  serviceAddressType: AddressType;
  bookingOnBehalf: boolean;
  referrerName: string;
  referrerOrganization: string;
  referrerRole: string;
  referrerContact: string;
  paymentMethod: "pending_card" | "invoice" | "voucher";
  isVeteran: boolean | null;
  hasDisability: "yes" | "no" | "prefer_not_to_say" | null;
  notes: string;
  companyWebsite: string;
  billingConsent: boolean;
};

export type MembershipInput = AddressInput & {
  fullName: string;
  email: string;
  phone: string;
  tierId: string;
  serviceLocation: "home";
  firstVisitDate: string;
  firstVisitTime: string;
  householdNotes: string;
  eligibilityConfirmed: boolean;
  qualifyingReason: QualifyingReason;
  serviceAddressType: AddressType;
  billingConsent: boolean;
  isVeteran: boolean | null;
  hasDisability: "yes" | "no" | "prefer_not_to_say" | null;
  companyWebsite: string;
};

export type EventInput = AddressInput & {
  contactName: string;
  organization: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  locationType: "institution" | "community_site" | "residence" | "other";
  detail: string;
  slotCount: number;
  slotArrangement: "back_to_back" | "concurrent";
  guestCount: number;
  notes: string;
  companyWebsite: string;
  // Event services; empty for requests that are not events.
  services: EventServiceId | "";
  barberId: string;
  startTime: string;
  endTime: string;
  crowd: CrowdMixId | "";
  massage: boolean;
  massageTable: boolean;
};

export type ReferralInput = AddressInput & {
  program: string;
  requestType: string;
  contactName: string;
  organization: string;
  email: string;
  phone: string;
  siteName: string;
  preferredDate: string;
  headcount: string;
  message: string;
  companyWebsite: string;
};

export type VendorInput = {
  organization: string;
  contactName: string;
  title: string;
  email: string;
  phone: string;
  organizationType: string;
  counties: string;
  populations: string;
  needsCoi: boolean;
  needsW9: boolean;
  message: string;
  companyWebsite: string;
};

type Ok<T> = { ok: true; value: T };
type Err = { ok: false; fieldErrors: FieldErrors };

const roleIds = new Set<string>(referrerRoles.map((item) => item.id));
const feeIds = new Set(feePlans.map((item) => item.id));
const tierIds = new Set(memberships.map((item) => item.id));
const requestKindIds = new Set<string>(requestKinds.map((item) => item.id));

function record(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

// Longest text kept per field. The forms set these as maxLength, so nothing typed is cut off without warning.
export const fieldMax: Record<string, number> = {
  notes: 2000,
  message: 2000,
  householdNotes: 2000,
  clientName: 120,
  contactName: 120,
  fullName: 120,
  referrerName: 120,
  addressLine1: 120,
  addressLine2: 40,
  city: 80,
  clientEmail: 160,
  email: 160,
  organization: 160,
  referrerContact: 160,
  referrerOrganization: 160,
  siteName: 160,
  clientPhone: 40,
  phone: 40,
};

function text(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function checked(value: unknown) {
  return value === true || value === "true" || value === "on" || value === "1";
}

function optionalPerson(data: Record<string, unknown>, errors: FieldErrors) {
  // The server re-validates the client's parsed value, where the answer is already true or false.
  const veteranRaw = data.isVeteran === true ? "yes" : data.isVeteran === false ? "no" : text(data.isVeteran, 10);
  const disabilityRaw = text(data.hasDisability, 20);
  let isVeteran: boolean | null = null;
  let hasDisability: "yes" | "no" | "prefer_not_to_say" | null = null;
  if (veteranRaw === "yes") isVeteran = true;
  else if (veteranRaw === "no") isVeteran = false;
  else if (veteranRaw) errors.isVeteran = "Choose yes or no.";
  if (disabilityRaw === "yes" || disabilityRaw === "no" || disabilityRaw === "prefer_not_to_say") {
    hasDisability = disabilityRaw;
  } else if (disabilityRaw) {
    errors.hasDisability = "Choose an answer.";
  }
  return { isVeteran, hasDisability };
}

const reasonIds = new Set<string>(qualifyingReasons.map((item) => item.id));
const addressTypeIds = new Set<string>(addressTypes.map((item) => item.id));

function readIntake(data: Record<string, unknown>, errors: FieldErrors) {
  const qualifyingReason = text(data.qualifyingReason, 40);
  const serviceAddressType = text(data.serviceAddressType, 40);
  if (!reasonIds.has(qualifyingReason)) errors.qualifyingReason = "Choose the qualifying reason.";
  if (!addressTypeIds.has(serviceAddressType)) errors.serviceAddressType = "Choose the service address type.";
  if (!checked(data.eligibilityConfirmed)) {
    errors.eligibilityConfirmed = "The client or caregiver certification is required to book.";
  }
  return {
    qualifyingReason: qualifyingReason as QualifyingReason,
    serviceAddressType: serviceAddressType as AddressType,
  };
}

export function digits(value: string) {
  return value.replace(/\D/g, "");
}

export function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function todayInPhiladelphia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
  }).format(new Date());
}

export function readAddress(data: Record<string, unknown>, errors: FieldErrors): AddressInput {
  const addressLine1 = text(data.addressLine1, fieldMax.addressLine1);
  const addressLine2 = text(data.addressLine2, fieldMax.addressLine2);
  const city = text(data.city, fieldMax.city);
  const state = stateCode(text(data.state, 40));
  const zip = text(data.zip, 10).replace(/\D/g, "").slice(0, 5);
  if (addressLine1.length < 3) errors.addressLine1 = "Enter the street address.";
  if (city.length < 2) errors.city = "Enter the city.";
  if (!state) errors.state = "Choose a state.";
  if (!/^\d{5}$/.test(zip)) errors.zip = "Enter a 5-digit ZIP.";
  return { addressLine1, addressLine2, city, state: state || "PA", zip };
}

function rejectClosed(value: string, errors: FieldErrors, key: string, blocks?: ScheduleBlock[]) {
  if (!errors[key] && value && blocks && !isDateOpen(value, blocks)) {
    errors[key] = "That date is closed. Choose another day.";
  }
}

function dateOk(value: string, errors: FieldErrors, key: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    errors[key] = `Choose a ${label}.`;
    return;
  }
  if (value < todayInPhiladelphia()) {
    errors[key] = "That date has already passed.";
  }
}

function timeOk(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d/.test(value);
}

export function validateBooking(
  raw: unknown,
  options?: { feeIds?: string[]; membershipIds?: string[]; blocks?: ScheduleBlock[] },
): Ok<BookingInput> | Err {
  const data = record(raw);
  const errors: FieldErrors = {};
  const clientName = text(data.clientName, fieldMax.clientName);
  const clientPhone = text(data.clientPhone, fieldMax.clientPhone);
  const clientEmail = text(data.clientEmail, fieldMax.clientEmail);
  const requestedDate = text(data.requestedDate, 10);
  const requestedTime = text(data.requestedTime, 20);
  const address = readAddress(data, errors);
  const intake = readIntake(data, errors);
  const demographicCategory = reasonIds.has(intake.qualifyingReason)
    ? demographicForReason(intake.qualifyingReason)
    : "prefer_not_to_say";
  const feePlan = text(data.feePlan, 40);
  const bookingOnBehalf = checked(data.bookingOnBehalf);
  const referrerName = text(data.referrerName, fieldMax.referrerName);
  const referrerOrganization = text(data.referrerOrganization, fieldMax.referrerOrganization);
  const referrerRole = text(data.referrerRole, 40);
  const referrerContact = text(data.referrerContact, fieldMax.referrerContact);
  const notes = text(data.notes, fieldMax.notes);
  const paymentRaw = text(data.paymentMethod, 20);
  const paymentMethod =
    paymentRaw === "invoice" || paymentRaw === "voucher" ? paymentRaw : "pending_card";

  if (clientName.length < 2) errors.clientName = "Enter the name of the person receiving the cut.";
  if (digits(clientPhone).length < 10 && !emailOk(clientEmail)) {
    errors.clientPhone = errors.clientEmail = "Add a phone number or an email so Mike can confirm the visit.";
  } else if (clientEmail && !emailOk(clientEmail)) {
    errors.clientEmail = "That email does not look complete.";
  } else if (clientPhone && digits(clientPhone).length < 10) {
    errors.clientPhone = "Enter a 10-digit phone number.";
  }
  dateOk(requestedDate, errors, "requestedDate", "visit date");
  if (!timeOk(requestedTime)) errors.requestedTime = "Choose a time.";
  const allowedFees = new Set(options?.feeIds ?? [...feeIds]);
  if (!allowedFees.has(feePlan)) errors.feePlan = "Choose a visit type.";
  rejectClosed(requestedDate, errors, "requestedDate", options?.blocks);
  const membershipPlanIds = new Set(options?.membershipIds ?? memberships.map((tier) => tier.id));
  if (membershipPlanIds.has(feePlan) && !bookingOnBehalf) {
    if (!emailOk(clientEmail)) errors.clientEmail = "Add the member’s email so this visit stays on the care plan.";
    if (digits(clientPhone).length < 10) errors.clientPhone = "Add a phone number so the care plan can be confirmed.";
    if (!checked(data.billingConsent)) errors.billingConsent = "Accept the monthly price and the cancellation terms.";
  }
  if (bookingOnBehalf) {
    if (referrerName.length < 2) errors.referrerName = "Enter the referrer’s name.";
    if (!roleIds.has(referrerRole)) errors.referrerRole = "Choose the referrer’s role.";
    if (referrerContact.length < 5) errors.referrerContact = "Enter a phone or email for the referrer.";
    if (paymentMethod === "pending_card") {
      errors.paymentMethod = "Choose invoice or voucher when booking on behalf of someone.";
    }
  }
  const person = optionalPerson(data, errors);

  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };

  return {
    ok: true,
    value: {
      clientName,
      clientPhone,
      clientEmail,
      requestedDate,
      requestedTime,
      ...address,
      demographicCategory,
      feePlan,
      eligibilityConfirmed: true,
      ...intake,
      bookingOnBehalf,
      referrerName,
      referrerOrganization,
      referrerRole,
      referrerContact,
      paymentMethod: bookingOnBehalf ? paymentMethod : "pending_card",
      isVeteran: person.isVeteran,
      hasDisability: person.hasDisability,
      notes,
      companyWebsite: text(data.companyWebsite, 200),
      billingConsent: membershipPlanIds.has(feePlan) && !bookingOnBehalf && checked(data.billingConsent),
    },
  };
}

export function validateMembership(
  raw: unknown,
  options?: { tierIds?: string[]; blocks?: ScheduleBlock[] },
): Ok<MembershipInput> | Err {
  const data = record(raw);
  const errors: FieldErrors = {};
  const fullName = text(data.fullName, fieldMax.fullName);
  const email = text(data.email, fieldMax.email);
  const phone = text(data.phone, fieldMax.phone);
  const address = readAddress(data, errors);
  const tierId = text(data.tierId, 40);
  const firstVisitDate = text(data.firstVisitDate, 10);
  const firstVisitTime = text(data.firstVisitTime, 20);
  const householdNotes = text(data.householdNotes, fieldMax.householdNotes);

  if (fullName.length < 2) errors.fullName = "Enter the member’s name.";
  if (!emailOk(email)) errors.email = "Enter a valid email.";
  if (digits(phone).length < 10) errors.phone = "Enter a 10-digit phone number.";
  const allowedTiers = new Set(options?.tierIds ?? [...tierIds]);
  if (!allowedTiers.has(tierId)) errors.tierId = "Choose a care plan.";
  dateOk(firstVisitDate, errors, "firstVisitDate", "first visit date");
  if (!timeOk(firstVisitTime)) errors.firstVisitTime = "Choose a time.";
  rejectClosed(firstVisitDate, errors, "firstVisitDate", options?.blocks);
  const intake = readIntake(data, errors);
  if (!checked(data.billingConsent)) errors.billingConsent = "Accept the monthly price and the cancellation terms.";
  const person = optionalPerson(data, errors);

  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  return {
    ok: true,
    value: {
      fullName,
      email,
      phone,
      ...address,
      tierId,
      serviceLocation: "home",
      firstVisitDate,
      firstVisitTime,
      householdNotes,
      eligibilityConfirmed: true,
      ...intake,
      billingConsent: true,
      isVeteran: person.isVeteran,
      hasDisability: person.hasDisability,
      companyWebsite: text(data.companyWebsite, 200),
    },
  };
}

export function validateEvent(raw: unknown, options?: { blocks?: ScheduleBlock[] }): Ok<EventInput> | Err {
  const data = record(raw);
  const errors: FieldErrors = {};
  const contactName = text(data.contactName, fieldMax.contactName);
  const organization = text(data.organization, fieldMax.organization);
  const email = text(data.email, fieldMax.email);
  const phone = text(data.phone, fieldMax.phone);
  // The server re-validates the parsed value, which names the field eventType.
  const eventType = text(data.requestType ?? data.eventType, 40);
  const detail = text(data.detail, 40);
  const eventDate = text(data.eventDate, 10);
  const address = readAddress(data, errors);
  const slotCount = Number(text(data.slotCount, 4));
  const slotArrangement = text(data.slotArrangement, 20);
  const guestCount = Number(text(data.guestCount, 6));
  const notes = text(data.notes, fieldMax.notes);
  const kind = findRequestKind(eventType);
  const detailOk = Boolean(kind?.details.some((item) => item.id === detail));

  if (contactName.length < 2) errors.contactName = "Enter your name.";
  if (organization.length < 2) errors.organization = "Enter the organization, team, or household.";
  if (!emailOk(email)) errors.email = "Enter a valid email.";
  if (digits(phone).length < 10) errors.phone = "Enter a 10-digit phone number.";
  if (!requestKindIds.has(eventType) || !kind) errors.requestType = "Choose what you are looking for.";
  if (kind && kind.details.length > 0 && !detailOk) errors.detail = "Choose a detail.";
  dateOk(eventDate, errors, "eventDate", "preferred date");
  rejectClosed(eventDate, errors, "eventDate", options?.blocks);
  const isEvent = eventKindIds.has(eventType);
  const choice = isEvent ? findServiceChoice(text(data.services, 20)) : null;
  const barberId = choice?.barber ? text(data.barberId, 40) : "";
  const startTime = isEvent ? text(data.startTime, 5) : "";
  const endTime = isEvent ? text(data.endTime, 5) : "";
  const crowd = choice?.nails ? findCrowdMix(text(data.crowd, 20)) : null;
  const massage = isEvent && checked(data.massage);
  const hours = isEvent ? eventHours(startTime, endTime) : null;
  if (isEvent) {
    if (!choice) errors.services = "Choose barber, nails, or both.";
    if (choice?.barber && !findBarber(barberId)) errors.barberId = "Choose a barber.";
    if (choice?.nails && !crowd) errors.crowd = "Choose the crowd mix.";
    if (!/^\d{2}:\d{2}$/.test(startTime)) errors.startTime = "Enter a start time.";
    if (!hours || hours > 12) errors.endTime = "Enter an end time after the start, up to 12 hours.";
  } else {
    if (!Number.isInteger(slotCount) || slotCount < 1 || slotCount > 24) {
      errors.slotCount = "Enter at least 1 slot, up to 24.";
    }
    // One slot has nothing to arrange, so the question only applies from two slots up.
    if (slotCount > 1 && slotArrangement !== "back_to_back" && slotArrangement !== "concurrent") {
      errors.slotArrangement = "Say whether the slots run back-to-back or at the same time.";
    }
  }
  if (!Number.isFinite(guestCount) || guestCount < 1 || guestCount > 500) {
    errors.guestCount = "Enter an estimated headcount between 1 and 500.";
  }

  if (Object.keys(errors).length || !kind) return { ok: false, fieldErrors: errors };
  const arrangement: EventInput["slotArrangement"] = slotArrangement === "concurrent" ? "concurrent" : "back_to_back";
  return {
    ok: true,
    value: {
      contactName,
      organization,
      email,
      phone,
      eventType,
      detail,
      eventDate,
      ...address,
      locationType: kind.locationType,
      // An event's time frame sets its 4-hour slots, so Mike's calendar math stays the same.
      slotCount: hours ? Math.ceil(hours / 4) : slotCount,
      slotArrangement: hours ? "back_to_back" : arrangement,
      guestCount,
      notes,
      companyWebsite: text(data.companyWebsite, 200),
      services: choice?.id ?? "",
      barberId,
      startTime,
      endTime,
      crowd: crowd?.id ?? "",
      massage,
      massageTable: massage && checked(data.massageTable),
    },
  };
}

const referralPrograms = new Set([
  "seniors_homebound",
  "sensory",
  "veterans",
  "unhoused",
  "youth",
  "sponsor_a_cut",
]);

export function validateReferral(raw: unknown, options?: { blocks?: ScheduleBlock[] }): Ok<ReferralInput> | Err {
  const data = record(raw);
  const errors: FieldErrors = {};
  const program = text(data.program, 40);
  const requestType = text(data.requestType, 60);
  const contactName = text(data.contactName, fieldMax.contactName);
  const organization = text(data.organization, fieldMax.organization);
  const email = text(data.email, fieldMax.email);
  const phone = text(data.phone, fieldMax.phone);
  const siteName = text(data.siteName, fieldMax.siteName);
  const address = readAddress(data, errors);
  const preferredDate = text(data.preferredDate, 10);
  const headcount = text(data.headcount, 20);
  const message = text(data.message, fieldMax.message);

  if (!referralPrograms.has(program)) errors.program = "Choose a program.";
  if (requestType.length < 2) errors.requestType = "Choose a request type.";
  if (contactName.length < 2) errors.contactName = "Enter your name.";
  if (!emailOk(email) && digits(phone).length < 10) {
    errors.email = errors.phone = "Add a phone number or an email so Mike can reply.";
  } else if (email && !emailOk(email)) {
    errors.email = "That email does not look complete.";
  }
  if (preferredDate) {
    dateOk(preferredDate, errors, "preferredDate", "preferred date");
    rejectClosed(preferredDate, errors, "preferredDate", options?.blocks);
  }
  if (message.length < 8) errors.message = "Add a short note about the request.";

  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  return {
    ok: true,
    value: {
      program,
      requestType,
      contactName,
      organization,
      email,
      phone,
      siteName,
      ...address,
      preferredDate,
      headcount,
      message,
      companyWebsite: text(data.companyWebsite, 200),
    },
  };
}

const orgTypes = new Set([
  "foundation",
  "case_management",
  "housing",
  "va",
  "school",
  "health",
  "other",
]);

export function validateVendor(raw: unknown): Ok<VendorInput> | Err {
  const data = record(raw);
  const errors: FieldErrors = {};
  const organization = text(data.organization, fieldMax.organization);
  const contactName = text(data.contactName, fieldMax.contactName);
  const title = text(data.title, 120);
  const email = text(data.email, fieldMax.email);
  const phone = text(data.phone, fieldMax.phone);
  const organizationType = text(data.organizationType, 40);
  const counties = text(data.counties, 200);
  const populations = text(data.populations, 400);
  const message = text(data.message, fieldMax.message);

  if (organization.length < 2) errors.organization = "Enter the organization name.";
  if (contactName.length < 2) errors.contactName = "Enter a contact name.";
  if (title.length < 2) errors.title = "Enter a title.";
  if (!emailOk(email)) errors.email = "Enter a valid work email.";
  if (digits(phone).length < 10) errors.phone = "Enter a 10-digit phone number.";
  if (!orgTypes.has(organizationType)) errors.organizationType = "Choose an organization type.";
  if (counties.length < 2) errors.counties = "List the counties you cover.";
  if (message.length < 8) errors.message = "Say what you need from the partnership.";

  if (Object.keys(errors).length) return { ok: false, fieldErrors: errors };
  return {
    ok: true,
    value: {
      organization,
      contactName,
      title,
      email,
      phone,
      organizationType,
      counties,
      populations,
      needsCoi: checked(data.needsCoi),
      needsW9: checked(data.needsW9),
      message,
      companyWebsite: text(data.companyWebsite, 200),
    },
  };
}
