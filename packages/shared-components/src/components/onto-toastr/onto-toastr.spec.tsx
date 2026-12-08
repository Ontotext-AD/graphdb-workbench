import {newSpecPage, SpecPage} from '@stencil/core/testing';

jest.mock('@ontotext/workbench-api', () => mockWorkbenchApi());

// The spec DOM does not implement the textarea value the sanitizer relies on, so only the sanitizer is replaced.
jest.mock('../../utils/html-utils', () => ({
  ...jest.requireActual('../../utils/html-utils'),
  sanitizeHTML: (html: string) => html,
}));

const mockNavigate = jest.fn();
const mockBundleListeners: ((bundle: Record<string, unknown>) => void)[] = [];

let OntoToastr: typeof import('./onto-toastr').OntoToastr;
let TranslateLabel: typeof import('../translate-label/translate-label').TranslateLabel;

beforeAll(async () => {
  ({OntoToastr} = await import('./onto-toastr'));
  ({TranslateLabel} = await import('../translate-label/translate-label'));
});

// The default timeouts of the real toastr config, which the mocked API returns.
const TIMEOUTS = {error: 10000, warning: 8000, success: 5000, info: 5000};

let nextId = 0;

describe('onto-toastr', () => {
  let page: SpecPage;

  beforeEach(async () => {
    mockNavigate.mockReset();
    page = await newSpecPage({components: [OntoToastr, TranslateLabel], html: '<onto-toastr></onto-toastr>'});
    jest.useFakeTimers({doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask']});
  });

  afterEach(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mockBundleListeners.forEach((listener) => listener(require('../../assets/i18n/en.json')));
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  // Adds a toast and leaves it joining, before it lands.
  const join = async (type: string, message = `${type} ${++nextId}`, config?: Record<string, unknown>) => {
    page.body.dispatchEvent(new CustomEvent('create-toast-event', {detail: {id: `${++nextId}`, type, message, config}}));
    await page.waitForChanges();
  };

  // Ends the joining animation, which lands the joining toast.
  const land = async (type: string) => {
    group(type).querySelector('[data-test="toast-in-front"]').dispatchEvent(new Event('animationend'));
    await page.waitForChanges();
  };

  // Adds a toast, which lands if it joins.
  const raise = async (type: string, message?: string, config?: Record<string, unknown>) => {
    await join(type, message, config);
    if (isJoining(type)) {
      await land(type);
    }
  };

  const advance = async (ms: number) => {
    jest.advanceTimersByTime(ms);
    await page.waitForChanges();
  };

  const group = (type: string) => page.root.querySelector(`[data-test="toast-group-${type}"]`);
  const groupElements = () => Array.from(page.root.querySelectorAll('.toast-group')) as HTMLElement[];
  const typeOf = (element: Element) => element.getAttribute('data-test').replace('toast-group-', '');
  // The order on screen, top first, which the order class sets.
  const order = (element: Element) => Number(/toast-group-order-(\d)/.exec(element.className)[1]);
  const groupTypes = () => groupElements()
    .sort((a, b) => order(a) - order(b))
    .map(typeOf);
  const badge = (type: string) => group(type)?.querySelector('[data-test="toast-group-badge"]') as HTMLButtonElement;
  const badgeCount = (type: string) => badge(type)?.querySelector('[data-test="toast-group-badge-count"]').textContent;
  const badgeName = (type: string) => badge(type)?.querySelector('[data-test="toast-group-badge-name"]').textContent;
  const messages = (element: Element) => Array.from(element?.querySelectorAll('[data-test="toast-message"]') ?? [])
    .map((message) => message.textContent);
  const front = (type: string) => messages(group(type)?.querySelector('[data-test="toast-in-front"]'));
  // The toast behind is only shown, it is not a toast of its own, so it has no data-test of a toast.
  const behind = (type: string) => Array.from(group(type)?.querySelectorAll('[data-test="toast-behind"] .toast-message') ?? [])
    .map((message) => message.textContent);
  const isJoining = (type: string) => !!group(type).querySelector('[data-test="toast-in-front"].toast-joining');
  const list = (type: string) => messages(group(type)?.querySelector('[data-test="toast-list"]'));
  const toastElement = (message: string) => Array.from(page.root.querySelectorAll('.onto-toast[data-test]'))
    .find((toast) => toast.querySelector('[data-test="toast-message"]').textContent === message);

  it('shows the first toast of a severity in front, without a badge or joining', async () => {
    await raise('error', 'first');

    expect(front('error')).toEqual(['first']);
    expect(behind('error')).toEqual([]);
    expect(isJoining('error')).toBe(false);
    expect(badge('error')).toBeNull();
  });

  it('groups toasts by severity, with the group that changed last at the top', async () => {
    await raise('error', 'first error');
    await raise('info', 'info');
    await raise('error', 'second error');

    expect(groupTypes()).toEqual(['error', 'info']);
    expect(front('error')).toEqual(['second error']);
    expect(front('info')).toEqual(['info']);
    expect(badgeCount('error')).toBe('2');
    expect(badge('info')).toBeNull();
  });

  it('shows a toast joining a group in front at once, over the previous one, without a badge yet', async () => {
    await raise('error', 'first');
    await join('error', 'second');

    expect(front('error')).toEqual(['second']);
    expect(behind('error')).toEqual(['first']);
    expect(isJoining('error')).toBe(true);
    expect(badge('error')).toBeNull();
  });

  it('counts a joining toast and stops showing the toast behind once it lands', async () => {
    await raise('error', 'first');
    await join('error', 'second');

    await land('error');

    expect(front('error')).toEqual(['second']);
    expect(behind('error')).toEqual([]);
    expect(isJoining('error')).toBe(false);
    expect(badgeCount('error')).toBe('2');
  });

  it('lands a joining toast only at the end of its own animation', async () => {
    await raise('error', 'first');
    await join('error', 'second');

    group('error').querySelector('[data-test="toast-error"]').dispatchEvent(new Event('animationend', {bubbles: true}));
    await page.waitForChanges();

    expect(isJoining('error')).toBe(true);
  });

  it('counts only the toast in front as a toast of its severity while another joins', async () => {
    await raise('error', 'first');
    await join('error', 'second');

    expect(group('error').querySelectorAll('[data-test="toast-error"]')).toHaveLength(1);
    expect(group('error').querySelector('[data-test="toast-behind"]').getAttribute('aria-hidden')).toBe('true');
  });

  it('moves a group to the top on screen without moving it in the page', async () => {
    await raise('error', 'error');
    await raise('info', 'info');
    const inPage = groupElements().map(typeOf);

    await raise('error', 'second error');

    expect(groupTypes()).toEqual(['error', 'info']);
    expect(groupElements().map(typeOf)).toEqual(inPage);
  });

  it('shows the newest joining toast over the one that joined before it, counting it once it lands', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    await join('error', 'third');

    expect(front('error')).toEqual(['third']);
    expect(behind('error')).toEqual(['second']);
    expect(badgeCount('error')).toBe('2');

    await land('error');
    expect(badgeCount('error')).toBe('3');
  });

  it('bumps the badge when a toast lands', async () => {
    await raise('error');
    await raise('error');
    await join('error');
    const count = badge('error').querySelector('[data-test="toast-group-badge-count"]');

    await land('error');

    expect(badge('error').querySelector('[data-test="toast-group-badge-count"]')).not.toBe(count);
  });

  it('labels the badge with the count and the severity', async () => {
    await raise('warning');
    await raise('warning');
    await raise('warning');

    expect(badge('warning').tagName).toBe('BUTTON');
    expect(badgeName('warning')).toBe('Show all 3 warning notifications');
  });

  it('translates the name of the badge when the language changes', async () => {
    await raise('warning');
    await raise('warning');

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mockBundleListeners.forEach((listener) => listener(require('../../assets/i18n/fr.json')));
    await page.waitForChanges();

    expect(badgeName('warning')).toBe('Afficher les 2 notifications d\'avertissement');
  });

  it('shows 99+ on the badge above 99 toasts', async () => {
    for (let i = 0; i < 100; i++) {
      await raise('info');
    }

    expect(badgeCount('info')).toBe('99+');
    expect(badgeName('info')).toBe('Show all 100 info notifications');
  });

  it.each(Object.entries(TIMEOUTS))('closes a %s toast after %i ms', async (type, timeout) => {
    await raise(type);

    await advance(timeout - 1);
    expect(group(type)).not.toBeNull();

    await advance(1);
    expect(group(type)).toBeNull();
  });

  it('closes a toast after its own timeout instead of the default of its severity', async () => {
    await raise('error', 'first', {timeout: 3000});

    await advance(2999);
    expect(group('error')).not.toBeNull();

    await advance(1);
    expect(group('error')).toBeNull();
  });

  it('closes each toast after its own timeout and removes the group with the last one', async () => {
    await raise('error', 'first');
    await advance(1000);
    await raise('error', 'second', {timeout: 20000});
    await raise('error', 'third');
    expect(badgeCount('error')).toBe('3');

    await advance(TIMEOUTS.error - 1000);
    expect(badgeCount('error')).toBe('2');

    await advance(1000);
    expect(front('error')).toEqual(['second']);
    expect(badge('error')).toBeNull();

    await advance(10000);
    expect(group('error')).toBeNull();
  });

  it('shows the next toast in front without joining when the joining toast closes', async () => {
    await raise('error', 'first');
    await join('error', 'second', {removeOnClick: true});

    toastElement('second').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    expect(front('error')).toEqual(['first']);
    expect(behind('error')).toEqual([]);
    expect(isJoining('error')).toBe(false);
  });

  it('stops showing a toast joining when the toast behind it closes', async () => {
    await raise('error', 'first');
    await advance(TIMEOUTS.error - 1000);
    await join('error', 'second');
    await advance(1000);

    expect(front('error')).toEqual(['second']);
    expect(behind('error')).toEqual([]);
    expect(isJoining('error')).toBe(false);
  });

  it('pauses the timers of all toasts of a collapsed group while it is hovered', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    await raise('info', 'info');

    group('error').dispatchEvent(new Event('mouseenter'));
    await raise('error', 'third');
    await advance(TIMEOUTS.error * 2);

    expect(front('error')).toEqual(['third']);
    expect(badgeCount('error')).toBe('3');
    expect(group('info')).toBeNull();

    group('error').dispatchEvent(new Event('mouseleave'));
    await advance(TIMEOUTS.error);
    expect(group('error')).toBeNull();
  });

  it('runs the click of the front toast, follows its link and shows the next toast in front', async () => {
    const onClick = jest.fn();
    await raise('error', 'first');
    await raise('error', 'second', {onClick, link: '/sparql'});

    toastElement('second').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/sparql');
    expect(front('error')).toEqual(['first']);
    expect(badge('error')).toBeNull();
  });

  it('keeps the badge, so it does not bump, when the toast in front closes', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    await raise('error', 'third', {removeOnClick: true});
    const count = badge('error').querySelector('[data-test="toast-group-badge-count"]');

    toastElement('third').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    expect(badgeCount('error')).toBe('2');
    expect(badge('error').querySelector('[data-test="toast-group-badge-count"]')).toBe(count);
  });

  it('lands a joining toast, so the badge bumps, when another toast joins before it lands', async () => {
    await raise('error');
    await raise('error');
    await join('error');
    const count = badge('error').querySelector('[data-test="toast-group-badge-count"]');

    await join('error');

    expect(badgeCount('error')).toBe('3');
    expect(badge('error').querySelector('[data-test="toast-group-badge-count"]')).not.toBe(count);
  });

  it('keeps the badge, so it does not bump or appear again, when a toast behind closes', async () => {
    await raise('error', 'first');
    await advance(1000);
    await raise('error', 'second');
    await raise('error', 'third');
    const count = badge('error').querySelector('[data-test="toast-group-badge-count"]');
    const classes = count.className;

    await advance(TIMEOUTS.error - 1000);

    expect(badgeCount('error')).toBe('2');
    expect(badge('error').querySelector('[data-test="toast-group-badge-count"]')).toBe(count);
    expect(count.className).toBe(classes);
  });

  it('keeps a clicked toast open unless it has a link or removeOnClick', async () => {
    await raise('error', 'first');
    await raise('error', 'second');

    toastElement('second').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    expect(front('error')).toEqual(['second']);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('lists the toasts of a group newest first when its badge is clicked, keeping other groups collapsed', async () => {
    const onClick = jest.fn();
    await raise('error', 'first', {onClick});
    await raise('error', 'second', {onClick});
    await raise('info', 'info 1');
    await raise('info', 'info 2');
    await raise('error', 'third', {onClick});

    badge('error').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    expect(onClick).not.toHaveBeenCalled();
    expect(list('error')).toEqual(['third', 'second', 'first']);
    expect(badge('error')).toBeNull();
    expect(front('info')).toEqual(['info 2']);
    expect(badgeCount('info')).toBe('2');
  });

  it('lists a toast arriving into an expanded group at once', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    badge('error').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    await raise('error', 'third');

    expect(list('error')).toEqual(['third', 'second', 'first']);
  });

  it('keeps the toasts of a group expanded while hovered paused until the pointer leaves the group', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    group('error').dispatchEvent(new Event('mouseenter'));
    badge('error').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    await advance(TIMEOUTS.error * 2);
    expect(list('error')).toEqual(['second', 'first']);

    group('error').dispatchEvent(new Event('mouseleave'));
    await advance(TIMEOUTS.error);
    expect(group('error')).toBeNull();
  });

  it('pauses only the hovered toast of an expanded group', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    badge('error').dispatchEvent(new Event('click'));
    await page.waitForChanges();

    group('error').dispatchEvent(new Event('mouseenter'));
    toastElement('first').dispatchEvent(new Event('mouseenter'));
    await advance(TIMEOUTS.error);

    expect(list('error')).toEqual(['first']);
  });

  it('closes a hovered toast of an expanded group once the pointer leaves the group, without leaving the toast', async () => {
    await raise('error', 'first');
    await raise('error', 'second');
    badge('error').dispatchEvent(new Event('click'));
    await page.waitForChanges();
    group('error').dispatchEvent(new Event('mouseenter'));
    toastElement('first').dispatchEvent(new Event('mouseenter'));

    group('error').dispatchEvent(new Event('mouseleave'));
    await advance(TIMEOUTS.error);

    expect(group('error')).toBeNull();
  });
});

/**
 * Builds the replacement of the workbench API for this spec. The spec resolves the API package to its type
 * declarations only, so everything the component uses at run time is provided here.
 */
function mockWorkbenchApi() {
  const languageContextService = {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    getDefaultBundle: () => require('../../assets/i18n/en.json'),
    onLanguageBundleChanged: (listener: (bundle: Record<string, unknown>) => void) => {
      mockBundleListeners.push(listener);
      return jest.fn();
    },
    onSelectedLanguageChanged: (callback: (language: string) => void) => {
      callback('en');
      return jest.fn();
    },
    getDefaultLanguage: () => 'en',
  };
  return {
    HtmlUtil: {sanitize: (html: string) => html},
    ToastType: {ERROR: 'error', INFO: 'info', SUCCESS: 'success', WARNING: 'warning'},
    ToastrConfig: {getDefaultConfig: () => ({timeouts: TIMEOUTS, position: 'bottom-right'})},
    WindowService: {getWindow: () => globalThis, getDocument: () => document},
    LanguageContextService: class {},
    Loggers: {getLoggerInstance: () => ({error: jest.fn(), warn: jest.fn()})},
    ServiceProvider: {get: () => languageContextService},
    navigate: (link: string) => mockNavigate(link),
  };
}
