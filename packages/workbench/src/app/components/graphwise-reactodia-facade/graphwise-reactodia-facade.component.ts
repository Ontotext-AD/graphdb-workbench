import {Component, computed, CUSTOM_ELEMENTS_SCHEMA, inject, input, OnDestroy} from '@angular/core';
import type {EventDetail, ReactodiaConfig, SparqlQueryFunction, SparqlQueryParams} from 'graphwise-reactodia';
import {defineCustomElements} from 'graphwise-reactodia/loader';
import {
  GraphExploreLink,
  GraphNavigatorStorageService,
  Rdf4jRepositoryService,
  service,
  SparqlDataProviderSettings,
  UriUtil
} from '@ontotext/workbench-api';
import {translate} from '@jsverse/transloco';
import {LoggerProvider} from '../../services/logger/logger-provider';
import {ConfirmationProviderService} from '../../services/dialog/confirmation-provider.service';
import {GRAPHWISE_REACTODIA_EVENT_HANDLERS} from './models/graphwise-reactodia-event-handlers';
import {ErrorEventHandler} from './service/error-event-handler.service';
import {TextSearchEventHandler} from './service/text-search-event-handler.service';
import {GRAPHWISE_REACTODIA_UI_CONFIG} from './config/ui-config';

defineCustomElements();

/**
 * Hosts the graphwise-reactodia web component and wires it to the active
 * repository. It injects a `queryFunction` that routes graphwise-reactodia's SPARQL requests through the workbench HTTP layer (auth
 * interceptors included). The `currentRepository`/`language` it renders with are provided by the
 * page;
 */
@Component({
  selector: 'app-graphwise-reactodia-facade',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './graphwise-reactodia-facade.component.html',
  styleUrl: './graphwise-reactodia-facade.component.scss',
  providers: [
    // Event handlers
    {provide: GRAPHWISE_REACTODIA_EVENT_HANDLERS, useClass: ErrorEventHandler, multi: true},
    {provide: GRAPHWISE_REACTODIA_EVENT_HANDLERS, useClass: TextSearchEventHandler, multi: true}
  ]
})
export class GraphwiseReactodiaFacadeComponent implements OnDestroy {
  private readonly rdf4jRepositoryService = service(Rdf4jRepositoryService);
  private readonly graphNavigatorStorageService = service(GraphNavigatorStorageService);
  private readonly eventHandlers = inject(GRAPHWISE_REACTODIA_EVENT_HANDLERS);
  private readonly confirmationProviderService = inject(ConfirmationProviderService);
  private readonly logger = LoggerProvider.logger;
  /** Resolves the replacement decision of the dialog that is shown, if one is. */
  private pendingReplaceDecision?: (confirmed: boolean) => void;

  /** The active repository id; re-points (and resets) the diagram when it changes at runtime. */
  readonly currentRepository = input.required<string>();
  /** The selected UI language passed to the web component. */
  readonly language = input<string>();
  /** The applied theme passed to the web component. */
  readonly theme = input<string>();
  /** The resource IRIs to seed the diagram with */
  readonly seedIris = input<string[]>([]);
  /**
   * Pre-resolved graph to place on the canvas. Used for query-driven
   * graphs (e.g. CONSTRUCT results) whose links are not persisted in the repository and therefore
   * cannot be resolved lazily from the SPARQL endpoint.
   */
  readonly seedGraph = input<GraphExploreLink[]>([]);
  /**
   * The repository's graph-navigator query preset (graphwise-reactodia `SparqlDataProviderSettings`).
   */
  readonly providerSettings = input<SparqlDataProviderSettings>();

  /**
   * Transport for graphwise-reactodia's SPARQL requests. graphwise-reactodia chooses the `Accept` per query
   * (SPARQL-results JSON for SELECT lookups, RDF/Turtle for CONSTRUCT element info) and passes
   * it in `params.headers`
   */
  readonly queryFunction: SparqlQueryFunction = (params) => this.executeRequest(params);

  readonly config = computed<ReactodiaConfig>(() => ({
    queryFunction: this.queryFunction,
    getResourceLinkUrl: (iri: string) => `${UriUtil.RESOURCE_URL}?uri=${encodeURIComponent(iri)}`,
    seedIris: this.seedIris(),
    seedGraph: this.seedGraph(),
    ui: GRAPHWISE_REACTODIA_UI_CONFIG,
    storageKey: this.graphNavigatorStorageService.getDiagramStorageKey(),
    confirmGraphReplace: (request) => this.askToReplaceDiagram(request)
  }));

  /**
   * Hands an event of graphwise-reactodia to the first handler that can handle its type.
   *
   * @param event - The `graphwiseReactodiaEvent` event.
   */
  onGraphwiseReactodiaEvent(event: CustomEvent<EventDetail>): void {
    const eventDetail = event.detail;
    // TODO: Should we allow multiple handlers for the same event type?
    const handler = this.eventHandlers.find((eventHandler) => eventHandler.canHandle(eventDetail.type));
    handler?.handle(eventDetail);
  }

  /**
   * Asks the user to confirm replacing the non-empty diagram, e.g. when a diagram file is imported. Dismissing the
   * dialog (Esc or the close button) cancels the replacement, so the diagram is not lost by accident. A dialog that
   * is dropped without a decision, e.g. replaced by another dialog, counts as a cancel too.
   *
   * @param request - The replacement details graphwise-reactodia supplied.
   * @returns A Promise that resolves to `true` if the user confirmed the replacement, or `false` to cancel it.
   */
  private askToReplaceDiagram({elementCount}: {elementCount: number}): Promise<boolean> {
    // the confirmation service shows one dialog at a time, so an earlier pending decision is dropped by this one
    this.settleReplaceDecision(false);
    const translationKey = 'graph_navigator.confirmation.on_graph_replace';
    return new Promise((resolve) => {
      this.pendingReplaceDecision = resolve;
      this.confirmationProviderService.confirm({
        header: translate(`${translationKey}.title`),
        message: translate(`${translationKey}.message`, {elementCount}),
        acceptButton: {label: translate(`${translationKey}.accept`), type: 'danger'},
        acceptHandler: () => this.settleReplaceDecision(true),
        rejectHandler: () => this.settleReplaceDecision(false)
      });
    });
  }

  /**
   * A pending replacement that is never decided by the user is declined when the facade is destroyed.
   */
  ngOnDestroy(): void {
    this.settleReplaceDecision(false);
  }

  /**
   * Resolves the pending replacement decision, if any, and forgets it.
   *
   * @param confirmed - `true` to proceed with the replacement, `false` to cancel it.
   */
  private settleReplaceDecision(confirmed: boolean): void {
    const resolve = this.pendingReplaceDecision;
    this.pendingReplaceDecision = undefined;
    resolve?.(confirmed);
  }

  /**
   * Sends one graphwise-reactodia request through the workbench HTTP layer. GDB requires the query to be
   * sent in the body of a POST request, but it is optional in the params, so reject, when we don't have a query.
   *
   * @param params - The request descriptor graphwise-reactodia supplied.
   * @returns A promise resolving to the raw response.
   * @throws Error when the SPARQL query is missing.
   */
  private async executeRequest(params: SparqlQueryParams): Promise<Response> {
    if (!params.body) {
      throw new Error(`Unsupported graphwise-reactodia ${params.method} request: the SPARQL query is missing`);
    }
    return this.rdf4jRepositoryService
      .executeSparqlRequest(params.url, params.body, params.headers['Accept'], params.signal);
  }
}
