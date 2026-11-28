import {FlatTranslationBundle, TranslationBundle} from '../../models/language';
import {HtmlUtil} from './html-util';

/**
 * Resolves translations from a {@link TranslationBundle}, fills in their `{{name}}` placeholders and flattens bundles.
 */
export class TranslationUtil {
  /**
   * Resolves, interpolates, and sanitizes a translation from a bundle.
   *
   * @param bundle - The bundle containing the translations.
   * @param key - The translation key.
   * @param parameters - Values used to replace placeholders such as `{{name}}`.
   * @returns The sanitized translation, or `undefined` if it is unavailable.
   */
  static translate(bundle: TranslationBundle | undefined, key: string, parameters: Record<string, string> = {}): string | undefined {
    if (!bundle) {
      return undefined;
    }

    const translation = bundle[key];
    if (typeof translation !== 'string') {
      return undefined;
    }

    return HtmlUtil.sanitize(TranslationUtil.applyParameters(translation, parameters));
  }

  /**
   * Finds the message of a key, written either as one key (`'a.b'`) or as nested keys (`{a: {b: '…'}}`).
   *
   * @param bundle - The bundle containing the translations.
   * @param key - The dot-separated translation key.
   * @returns The message, or `undefined` if it is unavailable.
   */
  static find(bundle: TranslationBundle | undefined, key: string): string | undefined {
    if (!bundle) {
      return undefined;
    }
    let value: string | TranslationBundle | undefined = bundle[key];
    if (typeof value === 'string') {
      return value;
    }
    value = bundle;
    for (const part of key.split('.')) {
      if (!value || typeof value === 'string') {
        return undefined;
      }
      value = value[part];
    }
    return typeof value === 'string' ? value : undefined;
  }

  /**
   * Resolves a translation that may contain markup and fills in its parameters. The parameter values are
   * HTML-escaped and the result is sanitised, so it can be set as `innerHTML`.
   *
   * @param bundle - The bundle containing the translations.
   * @param key - The dot-separated translation key.
   * @param parameters - Values used to replace placeholders such as `{{name}}`. They are converted to text.
   * @returns The sanitised HTML, or `undefined` if the translation is unavailable.
   */
  static translateHtml(bundle: TranslationBundle | undefined, key: string, parameters: Record<string, unknown> = {}): string | undefined {
    const translation = TranslationUtil.find(bundle, key);
    if (translation === undefined) {
      return;
    }
    const escapedParameters = Object.fromEntries(
      Object.entries(parameters).map(([name, value]) => [name, HtmlUtil.escape(String(value))])
    );
    return HtmlUtil.sanitize(TranslationUtil.applyParameters(translation, escapedParameters));
  }

  /**
   * Replaces placeholders with the corresponding parameter values.
   *
   * @param translation - The translation containing placeholders.
   * @param parameters - Values mapped to placeholder names.
   * @returns The translation with all matching placeholders replaced.
   */
  static applyParameters(translation: string, parameters: Record<string, string> = {}): string {
    return Object.entries(parameters).reduce((result, [key, value]) => TranslationUtil.replaceAll(result, key, value), translation);
  }

  /**
   * Replaces every occurrence of a placeholder with the provided value.
   *
   * @param translation - The translation containing the placeholder.
   * @param key - The placeholder name without braces.
   * @param value - The replacement value.
   * @returns The translation with every matching placeholder replaced.
   */
  static replaceAll(translation: string, key: string, value: string): string {
    return translation.split(`{{${key}}}`).join(value);
  }

  /**
   * Turns a bundle with grouped keys into a bundle with only top-level keys, e.g.
   * `{sparql_editor: {title: 'SPARQL'}}` becomes `{'sparql_editor.title': 'SPARQL'}`.
   * Keys without a message are left out.
   *
   * @param bundle - The bundle to flatten.
   * @returns The flat bundle.
   */
  static flatten(bundle: TranslationBundle): FlatTranslationBundle {
    const flatBundle: FlatTranslationBundle = {};
    TranslationUtil.addFlatMessages(bundle, '', flatBundle);
    return flatBundle;
  }

  private static addFlatMessages(bundle: TranslationBundle, keyPrefix: string, flatBundle: FlatTranslationBundle): void {
    for (const [key, value] of Object.entries(bundle)) {
      const fullKey = keyPrefix + key;
      if (typeof value === 'string') {
        flatBundle[fullKey] = value;
      } else if (value) {
        TranslationUtil.addFlatMessages(value, `${fullKey}.`, flatBundle);
      }
    }
  }
}
