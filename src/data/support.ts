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

