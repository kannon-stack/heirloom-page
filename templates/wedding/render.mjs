import { renderPage } from '../_shared/page.mjs';

export const name = 'wedding';

export default function render(content) {
  return renderPage(content, { description: `Join us to celebrate ${content.title}.` });
}
