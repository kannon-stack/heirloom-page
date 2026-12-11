import { html, formatDate } from '../../scripts/lib/html.mjs';

const none = () => html``;

export function heroSection(c) {
  return html`<header class="hero">
  <h1>${c.title}</h1>
  ${c.headline ? html`<p class="headline">${c.headline}</p>` : ''}
  <p class="date">${formatDate(c.date)}</p>
</header>`;
}

export function storySection(c) {
  const paras = String(c.story || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return none();
  return html`<section class="story"><h2>Our story</h2>${paras.map((p) => html`<p>${p}</p>`)}</section>`;
}

export function scheduleSection(c) {
  if (!Array.isArray(c.schedule) || !c.schedule.length) return none();
  return html`<section class="schedule"><h2>Schedule</h2><ul>${c.schedule.map(
    (it) => html`<li><span class="time">${it.time}</span> <span class="label">${it.label}</span></li>`,
  )}</ul></section>`;
}

export function venueSection(c) {
  const loc = c.location;
  if (!loc || (!loc.name && !loc.address)) return none();
  return html`<section class="venue"><h2>Where</h2>
  ${loc.name ? html`<p class="venue-name">${loc.name}</p>` : ''}
  ${loc.address ? html`<p class="venue-address">${loc.address}</p>` : ''}
  ${loc.mapUrl ? html`<p><a href="${loc.mapUrl}" target="_blank" rel="noopener">Open in maps</a></p>` : ''}
</section>`;
}

export function gallerySection(c) {
  if (!Array.isArray(c.photos) || !c.photos.length) return none();
  return html`<section class="gallery"><h2>Photos</h2><div class="grid">${c.photos.map(
    (p) => html`<img src="./photos/${p.file}" alt="${p.alt || ''}" loading="lazy">`,
  )}</div></section>`;
}

const honeypot = html`<div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>`;

export function rsvpSection(c) {
  if (!c.rsvp || !c.rsvp.enabled) return none();
  return html`<section class="rsvp" id="rsvp"><h2>RSVP</h2>
  ${c.rsvp.deadline ? html`<p class="note">Please reply by ${formatDate(c.rsvp.deadline)}.</p>` : ''}
  <form data-form="rsvp" data-slug="${c.slug}">
    <label>Your name <input name="name" required maxlength="100" autocomplete="name"></label>
    <label>Email <input name="email" type="email" required maxlength="254" autocomplete="email"></label>
    <fieldset><legend>Will you attend?</legend>
      <label><input type="radio" name="attending" value="yes" checked> Joyfully accept</label>
      <label><input type="radio" name="attending" value="no"> Regretfully decline</label>
    </fieldset>
    <label>Guests, including you <input name="party_size" type="number" min="1" max="20" value="1"></label>
    <label>Note (optional) <textarea name="note" maxlength="1000" rows="3"></textarea></label>
    ${honeypot}
    <button type="submit">Send RSVP</button>
  </form></section>`;
}

export function guestbookSection(c) {
  if (!c.guestbook || !c.guestbook.enabled) return none();
  return html`<section class="guestbook"><h2>Guestbook</h2>
  <form data-form="guestbook" data-slug="${c.slug}">
    <label>Your name <input name="name" required maxlength="100" autocomplete="name"></label>
    <label>Message <textarea name="message" required maxlength="1000" rows="3"></textarea></label>
    ${honeypot}
    <button type="submit">Sign the guestbook</button>
  </form>
  <ul class="entries" data-guestbook data-slug="${c.slug}"></ul></section>`;
}
