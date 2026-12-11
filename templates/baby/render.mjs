import { renderPage } from '../_shared/page.mjs';

export const name = 'baby';

export default function render(content) {
  return renderPage(content, { description: `Celebrate with us: ${content.title}.` });
}
