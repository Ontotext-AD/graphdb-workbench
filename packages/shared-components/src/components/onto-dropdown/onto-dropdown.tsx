import {Component, Element, Event, EventEmitter, h, Listen, Method, Prop, State, Watch} from '@stencil/core';
import {DropdownItem} from '../../models/dropdown/dropdown-item';
import {TranslationService} from '../../services/translation.service';
import {DropdownItemAlignment} from '../../models/dropdown/dropdown-item-alignment';
import {Awaitable} from '@ontotext/workbench-api';
import {TooltipUtil} from '../../utils/tooltip-util';
import {HTMLElementWithTooltip} from '../onto-tooltip/models/html-element-with-tooltip';
import {OntoTooltipPlacement} from '../onto-tooltip/models/onto-tooltip-placement';
import {LoggerProvider} from '../../services/logger-provider';

/** Used to give each dropdown menu a unique id, which the dropdown button refers to. */
let dropdownMenuIdCounter = 0;

/**
 * A reusable dropdown component built using StencilJS. This component supports configurable labels, tooltips, icons,
 * and items, making it versatile for various use cases. It also integrates with a translation service to handle
 * internationalization.
 */
@Component({
  tag: 'onto-dropdown',
  styleUrl: 'onto-dropdown.scss',
  shadow: false,
})
export class OntoDropdown {

  private readonly logger = LoggerProvider.logger;
  private readonly GUIDE_SELECTOR_ATTR = 'guide-selector';
  private readonly menuId = `onto-dropdown-menu-${++dropdownMenuIdCounter}`;
  private readonly pendingItemTooltips = new Map<HTMLElementWithTooltip, symbol>();
  private dropdownButtonElement: HTMLElementWithTooltip;
  // The item currently hovered, so its tooltip can be refreshed if `items` changes while it's open.
  private activeItemTooltip: {target: HTMLElementWithTooltip; index: number} | null = null;
  private uniqueTooltipRequest: symbol | null = null;
  // Whether the button tooltip is currently hovered, so its content can be refreshed if it changes while it's open.
  private isButtonTooltipActive = false;

  @Element() hostElement: HTMLOntoDropdownElement;

  /**
   * Indicates whether the dropdown menu is open.
   */
  @State() open = false;

  /**
   * Holds the content of the tooltip
   */
  @State() buttonTooltipContent = '';

  /**
   * The name for the dropdown button. This can either be a string (used directly as the button label)
   * or a Stencil component (used to render the button content). It will be used if present;
   * otherwise, the {@link OntoDropdown#dropdownButtonNameLabelKey} will be used.
   */
  @Prop() dropdownButtonName: string;

  /**
   * The translation label key for the dropdown button name. It will be used if {@link OntoDropdown#dropdownButtonName} is not present.
   */
  @Prop() dropdownButtonNameLabelKey: string;

  /**
   * Defines the value of the `guide-selector` attribute for the dropdown trigger button.
   */
  @Prop() dropdownButtonGuideSelector: string;

  /**
   * The dropdown button tooltip. It will be used if present; otherwise, the {@link OntoDropdown#dropdownButtonTooltipLabelKey} will be used.
   */
  @Prop() dropdownButtonTooltip: string | Awaitable<string>;

  /**
   * The translation label key for the dropdown button tooltip. It will be used if {@link OntoDropdown#dropdownButtonTooltip} is not present.
   */
  @Prop() dropdownButtonTooltipLabelKey: string;

  /**
   * Icon class for the main dropdown button.
   */
  @Prop() iconClass = '';

  /**
   * Path or URL to the image used as icon for main dropdown button.
   */
  @Prop() iconImage = '';

  /**
   * Array of dropdown options.
   */
  @Prop() items: DropdownItem<unknown>[];

  /**
   *  The tooltip theme to be used for the trigger. For more information {@link OntoTooltipConfiguration#theme}.
   */
  @Prop() tooltipTheme: string;

  /**
   *  The tooltip theme to be used for the items. For more information {@link OntoTooltipConfiguration#theme}.
   */
  @Prop() itemTooltipTheme: string;

  /**
   *  The tooltip class to be used. For more information {@link OntoTooltipConfiguration#tooltipClass}.
   */
  @Prop() tooltipClass: string;

  /**
   * Specifies the items tooltip placement. Accepts a string of the placement or a function that returns the placement.
   * The function takes the isOpen parameter as a boolean and returns the placement as a string.
   * If not provided, the tooltip will be placed to the left.
   *
   */
  @Prop() tooltipPlacement: OntoTooltipPlacement | ((isOpen: boolean) => OntoTooltipPlacement) = OntoTooltipPlacement.LEFT;

  /**
   * Specifies the dropdown items' alignment. If not provided, the items and the dropdown button will be aligned to the left.
   *
   */
  @Prop() dropdownAlignment: DropdownItemAlignment = DropdownItemAlignment.LEFT;

  /**
   * Flag to determine if the dropdown should close automatically when a click occurs outside the dropdown.
   */
  @Prop() autoClose = false;

  /**
   * Indicates whether the dropdown is disabled.
   */
  @Prop() disabled = false;

  /**
   * Event emitted when a dropdown item is selected.
   * The event payload contains the value of the selected item.
   */
  @Event() valueChanged: EventEmitter;

  /**
   * Event emitted when the dropdown opens or closes.
   * The event detail is true when open and false when closed.
   */
  @Event() toggle: EventEmitter<boolean>;

  /**
   * Listens for the Escape key keydown event globally.
   * Closes the dropdown menu if the Escape key is pressed. If the focus is inside the open dropdown,
   * it is returned to the dropdown button.
   *
   * @param ev The keyboard event triggered by the Escape key.
   */
  @Listen('keydown', {target: 'window'})
  keydownListener(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      const shouldReturnFocus = this.open && this.hostElement.contains(document.activeElement);
      this.closeMenu();
      if (shouldReturnFocus) {
        this.dropdownButtonElement?.focus();
      }
    }
  }

  /**
   * Listens for mouse click events globally.
   * Closes the dropdown menu if the click occurs outside the dropdown.
   *
   * @param ev The mouse event triggered by a click.
   */
  @Listen('click', {target: 'window'})
  mouseClickListener(ev: PointerEvent): void {
    const target: HTMLElement = ev.target as HTMLElement;
    if (this.autoClose && !this.hostElement.contains(target)) {
      this.closeMenu();
    }
  }

  // Refresh only when the inputs change; refreshing on every update re-fetches the tooltip
  // after the component's own tooltip state changes re-render it.
  @Watch('dropdownButtonTooltip')
  @Watch('items')
  onTooltipSourceChanged() {
    void this.refreshButtonTooltip();
  }

  /**
 * Allows callers to force an immediate button tooltip refresh (e.g. on a repository list change),
 * instead of waiting for the next poll.
 */
  @Method()
  async refreshButtonTooltip(): Promise<void> {
    if (this.isButtonTooltipActive) {
      await this.refreshActiveButtonTooltip();
    }

    if (this.activeItemTooltip) {
      await this.refreshActiveItemTooltip();
    }
  }

  /**
   * Recomputes the button tooltip content if it's currently hovered, since `dropdownButtonTooltip`
   * may have been rebuilt (new function/data) while the tooltip was already showing.
   */
  private async refreshActiveButtonTooltip(): Promise<void> {
    if (!this.dropdownButtonElement) {
      return;
    }

    if (!this.isButtonTooltipActive) {
      if (this.buttonTooltipContent && this.buttonTooltipContent !== '') {
        TooltipUtil.updateTooltipContent(this.dropdownButtonElement, this.buttonTooltipContent);
      } else {
        TooltipUtil.destroyTooltip(this.dropdownButtonElement);
      }
      return;
    }

    if (typeof this.dropdownButtonTooltip === 'function') {
      const tooltipContent = await this.extractDropdownTooltipContent(this.dropdownButtonTooltip);
      if (tooltipContent === undefined) {
        return;
      }

      this.buttonTooltipContent = tooltipContent;
      TooltipUtil.updateTooltipContent( this.dropdownButtonElement, tooltipContent );
    }
  }

  /**
   * Recomputes the tooltip content for the item currently under the mouse, since `items` may
   * have been rebuilt (new tooltip function/data) while the tooltip was already showing.
   */
  private async refreshActiveItemTooltip(): Promise<void> {
    const active = this.activeItemTooltip;
    if (!active?.target.isConnected) {
      return;
    }

    const item = this.items?.[active.index];
    if (!item) {
      return;
    }

    const tempUniqueId = Symbol();
    this.pendingItemTooltips.set(active.target, tempUniqueId);
    let tooltipContent: string | undefined;

    if (typeof item.tooltip === 'function') {
      tooltipContent = await this.getTooltipContent(item.tooltip);
    } else {
      tooltipContent = item.tooltip ?? this.translate(item.tooltipLabelKey);
    }

    if (this.pendingItemTooltips.get(active.target) !== tempUniqueId || !active.target.isConnected) {
      return;
    }

    this.pendingItemTooltips.delete(active.target);
    active.target.setAttribute('tooltip-content', tooltipContent);
    TooltipUtil.updateTooltipContent(active.target, tooltipContent);
  }

  componentDidRender() {
    // A tooltip created before this render still shows the old attribute value.
    TooltipUtil.updateTooltipContent(this.dropdownButtonElement, this.buttonTooltipContent);
  }

  render() {
    const dropdownAlignmentClass = this.dropdownAlignment === DropdownItemAlignment.RIGHT
      ? 'onto-dropdown-right-item-alignment' : 'onto-dropdown-left-item-alignment';
    const tooltipPlacement = typeof this.tooltipPlacement === 'function' ? this.tooltipPlacement(this.open) : this.tooltipPlacement;
    const menuItemTooltipTheme = this.itemTooltipTheme ?? this.tooltipTheme;

    return (
      <div class={`onto-dropdown ${this.open ? 'open' : 'closed'}`}>
        <button class="onto-dropdown-button label-base-regular"
          data-test={'onto-dropdown-button'}
          ref={(el) => this.dropdownButtonElement = el as unknown as HTMLElementWithTooltip}
          {...(this.dropdownButtonGuideSelector ? { [this.GUIDE_SELECTOR_ATTR]: this.dropdownButtonGuideSelector } : {})}
          tooltip-placement={tooltipPlacement}
          tooltip-content={this.buttonTooltipContent}
          tooltip-class={this.tooltipClass}
          {...(this.tooltipTheme ? {'tooltip-theme': this.tooltipTheme} : {})}
          onMouseEnter={this.setDropdownButtonTooltip()}
          onMouseLeave={this.clearButtonTooltip}
          onClick={this.toggleButtonClickHandler}
          aria-expanded={this.open ? 'true' : 'false'}
          aria-controls={this.menuId}
          disabled={this.disabled}>
          {this.iconClass ? <i class={'button-icon ri-lg ' + this.iconClass} aria-hidden="true"></i> : ''}
          <span class='button-name'>
            {this.dropdownButtonName ?? this.translate(this.dropdownButtonNameLabelKey)}
          </span>
          <i class={`ri-arrow-down-s-line ${this.open ? 'rotate-180' : ''}`} aria-hidden="true"
            data-test="onto-dropdown-button-arrow"></i>
        </button>

        <div id={this.menuId}
          class={'onto-dropdown-menu ' + dropdownAlignmentClass}>
          {this.items?.map((item, index) =>
            <button class={'onto-dropdown-menu-item label-base-regular ' + item.cssClass}
              {...(item.guideSelector ? { [this.GUIDE_SELECTOR_ATTR]: item.guideSelector } : {})}
              tooltip-placement={OntoTooltipPlacement.LEFT}
              tooltip-class={this.tooltipClass}
              {...(menuItemTooltipTheme ? {'tooltip-theme': menuItemTooltipTheme} : {})}
              onMouseEnter={this.setDropdownItemTooltip(item, index)}
              onMouseLeave={this.clearPendingDropdownItemTooltip}
              onClick={this.itemClickHandler(item.value)}
              disabled={this.disabled}>
              {item.iconClass ? <span class={'onto-dropdown-option-icon ' + item.iconClass}></span> : ''}
              {item.iconImage ? <img class='onto-dropdown-option-image-icon' src={item.iconImage} alt={item.name ?? this.translate(item.nameLabelKey)}></img> : '' }
              <span>{item.name ?? this.translate(item.nameLabelKey)}</span>
            </button>)}
        </div>
      </div>
    );
  }

  private setDropdownButtonTooltip() {
    return async () => {
      let tooltipContent: string | undefined = '';
      if (typeof this.dropdownButtonTooltip === 'function') {
        // Mark the tooltip as hovered before awaiting, so a refresh requested while the first
        // content is still loading (e.g. the repository size request finishing) is not dropped.
        this.isButtonTooltipActive = true;
        tooltipContent = await this.extractDropdownTooltipContent(this.dropdownButtonTooltip);

        if (tooltipContent === undefined) {
          return;
        }
        if (!tooltipContent) {
          this.isButtonTooltipActive = false;
          return;
        }
      } else {
        tooltipContent = (this.dropdownButtonTooltip ?? this.translate(this.dropdownButtonTooltipLabelKey));
      }
      this.buttonTooltipContent = tooltipContent;
    };
  }

  private async extractDropdownTooltipContent(tooltipFunction: () => Promise<string>): Promise<string | undefined> {
    const tempUniqueId = Symbol();
    this.uniqueTooltipRequest = tempUniqueId;
    const tooltipContent = await this.getTooltipContent(tooltipFunction);
    if (this.uniqueTooltipRequest !== tempUniqueId) {
      return;
    }

    return  tooltipContent;
  }

  private readonly clearButtonTooltip = (): void => {
    TooltipUtil.destroyTooltip(this.dropdownButtonElement);
    this.buttonTooltipContent = '';
    this.uniqueTooltipRequest = null;
    this.isButtonTooltipActive = false;
  };

  private setDropdownItemTooltip(item, index: number) {
    return async (event: MouseEvent) => {
      const target = event.currentTarget as HTMLElementWithTooltip;
      const request = Symbol();
      this.pendingItemTooltips.set(target, request);
      const tooltipContent = typeof item.tooltip === 'function'
        ? await this.getTooltipContent(item.tooltip)
        : (item.tooltip ?? this.translate(item.tooltipLabelKey));

      if (this.pendingItemTooltips.get(target) !== request || !target.isConnected) {
        return;
      }
      this.pendingItemTooltips.delete(target);
      this.activeItemTooltip = {target, index};

      target.setAttribute('tooltip-content', tooltipContent);
      // Push the (possibly asynchronously resolved) content into an already created
      // tooltip instance, since setting the attribute alone does not update it.
      TooltipUtil.updateTooltipContent(target, tooltipContent);

      // Re-dispatch a bubbling 'mouseover' event so the document-level tooltip listener
      // (onto-tooltip) re-evaluates the target and shows the tooltip with the resolved
      // content. This is required because 'mouseenter' does not bubble to that listener,
      // and its handler may already have run (with a stale/empty attribute) before the
      // async tooltip content above was resolved.
      target.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}));
    };
  }

  private readonly clearPendingDropdownItemTooltip = (event: MouseEvent): void => {
    const target = event.currentTarget as HTMLElementWithTooltip;
    this.pendingItemTooltips.delete(target);
    if (this.activeItemTooltip?.target === target) {
      this.activeItemTooltip = null;
    }
  };

  private readonly toggleButtonClickHandler = () => {
    TooltipUtil.destroyTooltip(this.dropdownButtonElement);
    this.buttonTooltipContent = '';
    this.clearButtonTooltip();
    this.clearDropdownItemTooltips();
    this.toggleComponent();
  };

  private clearDropdownItemTooltips(): void {
    this.pendingItemTooltips.clear();
    this.activeItemTooltip = null;
    this.hostElement
      .querySelectorAll<HTMLElement>('.onto-dropdown-menu-item')
      .forEach((el) => {
        TooltipUtil.destroyTooltip(el as HTMLElementWithTooltip);
        el.setAttribute('tooltip-content', '');
      });
  }

  private itemClickHandler<T>(value: T) {
    return () => this.onSelect(value);
  }

  private translate(key) {
    return key ? TranslationService.translate(key) : '';
  }

  private onSelect<T>(value: T): void {
    this.clearButtonTooltip();
    this.clearDropdownItemTooltips();
    this.open = false;
    this.toggle.emit(this.open);
    this.valueChanged.emit(value);
    // The selected item is hidden with the menu, so keep the focus on the dropdown.
    this.dropdownButtonElement?.focus();
  }

  private toggleComponent(): void {
    this.open = !this.open;
    this.toggle.emit(this.open);
  }

  private closeMenu(): void {
    this.clearDropdownItemTooltips();
    this.open = false;
    this.toggle.emit(this.open);
  }

  private async getTooltipContent(tooltipFunction: () => Promise<string>): Promise<string> {
    let tooltipContent = '';
    try {
      tooltipContent = await tooltipFunction();
    } catch (error) {
      this.logger.error(error);
    }
    return tooltipContent;
  }
}
