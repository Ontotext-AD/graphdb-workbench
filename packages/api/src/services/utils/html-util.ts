import DOMPurify from 'dompurify';

// Scoped instance — hooks are isolated to this instance and won't affect other DOMPurify consumers.
// If we need to sanitize, without the hooks, we can use DOMPurify.sanitize directly.
const purify = DOMPurify(globalThis);

// Default sanitization config — individual call sites can supply their own ALLOWED_TAGS / ALLOWED_ATTR etc.
// target and rel are always allowed, so the afterSanitizeAttributes hook can enforce _blank / noopener.
const DEFAULT_CONFIG: DOMPurify.Config = {
  ADD_ATTR: ['target', 'rel'],
};

// The HTML entity of each character with a special meaning in HTML. '&' is first, so the entities are not escaped again.
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#039;',
};

purify.addHook('afterSanitizeAttributes', (node) => {
  if (node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer');
  } else if (!node.hasAttribute('target') && (node.hasAttribute('xlink:href') || node.hasAttribute('href'))) {
    node.setAttribute('xlink:show', 'new');
  }
});

export class HtmlUtil {
  static sanitize(html: string, config: DOMPurify.Config = {}): string {
    const mergedConfig: DOMPurify.Config = {
      ...DEFAULT_CONFIG,
      ...config
    };
    return purify.sanitize(html, mergedConfig);
  }

  /**
   * Escapes the characters that have a special meaning in HTML, so the text shows as text.
   *
   * @param text - The text to escape.
   * @returns The escaped text, or an empty string if no text is provided.
   */
  static escape(text: string): string {
    if (!text) {
      return '';
    }
    return Object.entries(HTML_ENTITIES)
      .reduce((escaped, [character, entity]) => escaped.split(character).join(entity), text);
  }
}
