/**
 * UK support services. Every number, cost and opening time was checked against
 * the service's own website on 27 December 2026 (sources below). Re-check them
 * before any release: services change.
 *
 *   999                 nhs.uk/nhs-services/mental-health-services
 *   NHS 111             nhs.uk/every-mind-matters/urgent-support (England),
 *                       gov.wales/nhs-111-press-2 (Wales), nhs24.scot (Scotland)
 *   Samaritans          samaritans.org/how-we-can-help/contact-samaritan
 *   Shout               giveusashout.org/get-help
 *   FRANK               talktofrank.com/contact-frank
 *   Domestic abuse      nationaldahelpline.org.uk (Refuge)
 *   Men's Advice Line   mensadviceline.org.uk (Respect)
 *   Silent Solution     policeconduct.gov.uk/our-work/key-areas-of-work/silent-solution
 */

export type SupportContext = "crisis" | "unsafe" | "general" | "substances";

export interface SupportService {
  id: string;
  name: string;
  contact: string;          // what to dial or text, as shown
  href: string;             // tel: or sms: link
  detail: string;
  hours: string;
}

export const SERVICES: Record<string, SupportService> = {
  emergency: { id: "emergency", name: "Emergency services", contact: "Call 999", href: "tel:999",
    detail: "If you are in immediate danger, or have hurt yourself.", hours: "Any time" },
  nhs111: { id: "nhs111", name: "NHS 111, mental health option", contact: "Call 111", href: "tel:111",
    detail: "Urgent mental health help from a trained practitioner. England: choose the mental health option. Wales: press 2. Scotland: NHS 24 on 111, choose the mental health option.",
    hours: "24 hours, free" },
  samaritans: { id: "samaritans", name: "Samaritans", contact: "Call 116 123", href: "tel:116123",
    detail: "Someone to talk to about anything, without judgement.", hours: "24 hours, free from any phone" },
  shout: { id: "shout", name: "Shout", contact: "Text SHOUT to 85258", href: "sms:85258?&body=SHOUT",
    detail: "Text support, if talking out loud feels like too much.", hours: "24 hours, free" },
  frank: { id: "frank", name: "FRANK", contact: "Call 0300 123 6600", href: "tel:03001236600",
    detail: "Confidential advice about drugs and alcohol.", hours: "24 hours, normal call rate" },
  womensAbuse: { id: "womensAbuse", name: "National Domestic Abuse Helpline (Refuge)", contact: "Call 0808 2000 247", href: "tel:08082000247",
    detail: "For women experiencing domestic abuse, and anyone supporting them.", hours: "24 hours, free" },
  mensAbuse: { id: "mensAbuse", name: "Men's Advice Line (Respect)", contact: "Call 0808 801 0327", href: "tel:08088010327",
    detail: "For men experiencing domestic abuse, and anyone supporting them.", hours: "Monday to Friday, 10am to 5pm, free" },
};

const ORDER: Record<SupportContext, string[]> = {
  crisis: ["emergency", "nhs111", "samaritans", "shout"],
  unsafe: ["emergency", "womensAbuse", "mensAbuse", "samaritans"],
  substances: ["emergency", "frank", "samaritans", "shout"],
  general: ["emergency", "nhs111", "samaritans", "shout", "frank", "womensAbuse", "mensAbuse"],
};

export const servicesFor = (context: SupportContext): SupportService[] =>
  ORDER[context].map((id) => SERVICES[id]!).filter(Boolean);

export const CHECKED_ON = "27 December 2026";

/** For when speaking would put someone in danger. Mobile phones only. */
export const SILENT_SOLUTION =
  "Can't speak? Call 999 from a mobile, cough or tap the phone if you can, then press 55 when you're asked. It puts you through to the police. It doesn't share your location, so tell them where you are if you can.";
