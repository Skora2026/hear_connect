import { Ear, HeartPulse, MessageSquare, Stethoscope } from "lucide-react";

/**
 * Clinic content shared by the Services page and the home page, so the same
 * service wording and imagery appear in both places.
 */
export const SERVICE_VISUALS = [
  {
    match: /audiometry|assessment|diagnostic/i,
    icon: Ear,
    image: "/media/services/service-assessment.webp",
    kicker: "Diagnostic audiology",
    highlight: "Written audiogram & summary included",
    metaLine: "30–60 min clinic visit",
  },
  {
    match: /speech|language|therapy/i,
    icon: MessageSquare,
    image: "/media/services/service-therapy.webp",
    kicker: "Speech & language",
    highlight: "One-to-one with home practice plans",
    metaLine: "Children & adults",
  },
  {
    match: /fitting|repair|servicing/i,
    icon: Stethoscope,
    image: "/media/services/service-fitting.webp",
    kicker: "Fitting & servicing",
    highlight: "Matched to your audiogram in clinic",
    metaLine: "Trial & in-house repair",
  },
  {
    match: /tinnitus|wax|ear care/i,
    icon: HeartPulse,
    image: "/media/services/service-ear-care.webp",
    kicker: "Tinnitus & ear care",
    highlight: "Safe ear care & ringing management",
    metaLine: "Specialist consultation",
  },
];

export function resolveServiceVisual(service, index) {
  const title = String(service?.title || "");
  const matched =
    SERVICE_VISUALS.find((entry) => entry.match.test(title)) ||
    SERVICE_VISUALS[index % SERVICE_VISUALS.length];

  return matched;
}

/** The four steps of a clinic visit, in the order a patient meets them. */
export const VISIT_STEPS = [
  {
    title: "Talk to us first",
    time: "Booking",
    text: "Tell us what you have noticed — missed words, ringing, a child not speaking yet. We book the right assessment, not the longest one.",
  },
  {
    title: "The assessment",
    time: "30–60 min",
    text: "30 to 60 minutes in a sound-treated room, including otoscopy and pure-tone audiometry. Speech evaluations are play-based for children.",
  },
  {
    title: "Results explained",
    time: "Same visit",
    text: "You see the audiogram or report on the screen and leave with a printed copy and a plain-language summary.",
  },
  {
    title: "A plan and a review",
    time: "Follow-up call",
    text: "Therapy schedule, hearing aid trial or a simple watch-and-review date — plus a follow-up call from your specialist.",
  },
];
