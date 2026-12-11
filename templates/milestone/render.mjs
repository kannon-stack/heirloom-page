import { renderPage } from '../_shared/page.mjs';

export const name = 'milestone';

export default function render(content) {
  return renderPage(content, { description: `Come celebrate ${content.title}!` });
}
