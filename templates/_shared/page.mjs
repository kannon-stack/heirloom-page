import { html, layout } from '../../scripts/lib/html.mjs';
import {
  heroSection, storySection, scheduleSection, venueSection,
  gallerySection, rsvpSection, guestbookSection,
} from './sections.mjs';

// Every template shares the same section order; templates differ in styling and wording.
export function renderPage(c, { description }) {
  const body = html`${heroSection(c)}
<main>
${storySection(c)}
${scheduleSection(c)}
${venueSection(c)}
${gallerySection(c)}
${rsvpSection(c)}
${guestbookSection(c)}
</main>`;
  return layout({
    title: c.title,
    description: c.headline || description,
    body,
    sample: c.sample === true,
    bodyClass: c.theme ? `theme-${c.theme}` : '',
  });
}
