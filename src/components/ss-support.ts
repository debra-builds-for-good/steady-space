import { CHECKED_ON, servicesFor, SILENT_SOLUTION, type SupportContext } from "../data/support";
import { esc } from "../lib/html";

/**
 * <ss-support context="crisis|unsafe|substances|general">
 * The list of people to contact. Every entry is a real tel: or sms: link, so
 * one tap starts the call on a phone.
 */
export class SsSupport extends HTMLElement {
  static observedAttributes = ["context"];

  connectedCallback(): void {
    this.render();
  }
  attributeChangedCallback(): void {
    if (this.isConnected) this.render();
  }

  get context(): SupportContext {
    const c = this.getAttribute("context");
    return c === "crisis" || c === "unsafe" || c === "substances" ? c : "general";
  }

  render(): void {
    const items = servicesFor(this.context).map((s) => `
      <li>
        <a class="service" href="${esc(s.href)}">
          <strong>${esc(s.name)}</strong>
          <span class="contact">${esc(s.contact)}</span>
        </a>
        <small>${esc(s.detail)} ${esc(s.hours)}.</small>
      </li>`).join("");
    const silent = this.context === "unsafe" ? `<p class="silent">${esc(SILENT_SOLUTION)}</p>` : "";
    this.innerHTML = `${silent}<ul class="services">${items}</ul><p class="checked">UK services. Numbers checked on ${CHECKED_ON}.</p>`;
  }
}
customElements.define("ss-support", SsSupport);
