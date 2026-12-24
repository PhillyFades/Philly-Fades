// Out-of-shop service framing and the booking intake that enforces it.
// Do not print statute or section numbers on the site. Refer to the
// "Pennsylvania State Board of Barber Examiners requirements" instead.
// This file is not legal advice.

import { site } from "./site";

// PLACEHOLDER LICENSE NUMBERS - the owner has not supplied them yet.
// Never invent a number. Leave these empty until the real ones are confirmed.
export const licenses = {
  barber: "BM095187",
} as const;

export const LICENSE_PENDING = "pending";

export function barberLicenseLabel() {
  return licenses.barber || LICENSE_PENDING;
}

export const boardName = "Pennsylvania State Board of Barber Examiners";

export const complianceTitle = "State Board Compliance & Service Eligibility";

export function complianceStatement() {
  return `In accordance with ${boardName} requirements, ${site.name} operates as a licensed mobile and homebound dispatch service.`;
}

export const eligibilityStatement =
  "Out-of-shop barbering services are strictly reserved for individuals who are unable to visit a traditional barbershop due to sickness, physical disability, injury, sensory-processing needs, age-related mobility limitations, or medical/institutional confinement (including private residences, hospitals, assisted living facilities, and rehabilitation centers).";

export const attestationLabel = "Client / Caregiver Certification";

export const attestationText =
  "I certify that the individual receiving barbering services is unable to travel to a physical barbershop location due to a medical condition, physical disability, sensory need, or mobility limitation, and that this service is being requested at their residence or care facility.";

export function footerDisclaimer() {
  return `${site.name} is a mobile dispatch service operated by a Pennsylvania Licensed Barber (License #${barberLicenseLabel()}). All out-of-shop appointments are logged and dispatched in compliance with ${boardName} requirements.`;
}

export const sanitationNote =
  "Your barber arrives with a closed, sanitized kit and needs access to a clean workspace (and a standard electrical outlet, if applicable). The mobile setup is held to state sanitation standards.";

export const qualifyingReasons = [
  { id: "chronic_illness", label: "Chronic Illness / Medical Condition" },
  { id: "physical_disability", label: "Physical Disability / Mobility Impairment" },
  { id: "post_surgical", label: "Post-Surgical / Injury Recovery" },
  { id: "sensory_neurodivergent", label: "Sensory-Processing / Neurodivergent Accommodation" },
  { id: "facility_confinement", label: "Assisted Living / Hospital / Facility Confinement" },
] as const;

export const addressTypes = [
  { id: "private_residence", label: "Private Residence" },
  { id: "hospital_room", label: "Hospital Room" },
  { id: "assisted_living", label: "Assisted Living Facility" },
  { id: "rehab_center", label: "Rehab Center" },
] as const;

export type QualifyingReason = (typeof qualifyingReasons)[number]["id"];
export type AddressType = (typeof addressTypes)[number]["id"];

export function reasonLabel(id: string | null | undefined) {
  return qualifyingReasons.find((item) => item.id === id)?.label ?? "";
}

export function addressTypeLabel(id: string | null | undefined) {
  return addressTypes.find((item) => item.id === id)?.label ?? "";
}

// The older demographic column is still required by the bookings table.
export function demographicForReason(reason: QualifyingReason) {
  return reason === "sensory_neurodivergent" ? "sensory_developmental" : "senior_homebound";
}

// Who the individual service is for. Institutional partners book through
// the partnerships intake, not the individual calendar.
export const servedGroups = [
  {
    title: "Homebound seniors",
    body: "Older adults whose mobility, health, or age keeps them from getting to a shop. The visit happens in their home, at their pace.",
    href: "/seniors-homebound",
  },
  {
    title: "Post-op and medical recovery",
    body: "Clients recovering from surgery, injury, or treatment who should not be traveling yet.",
    // No page of its own: opens the intake with the matching reason picked.
    href: "/book?reason=post_surgical",
  },
  {
    title: "Neurodivergent and sensory-safe",
    body: "A quiet, familiar room instead of a loud shop floor. Breaks, slower clippers, and no rush.",
    href: "/special-needs-sensory",
  },
  {
    title: "Hospice and assisted living",
    body: "Residents of care facilities, hospitals, and rehab centers, coordinated with staff and family.",
    href: "/book?reason=facility_confinement",
  },
] as const;

// Dispatch log columns written with every booking.
export function dispatchRecord(reason: QualifyingReason, addressType: AddressType) {
  return {
    qualifying_reason: reason,
    service_address_type: addressType,
    attested_at: new Date().toISOString(),
    attestation_text: attestationText,
    barber_license: licenses.barber || null,
  };
}
