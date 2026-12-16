import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {GraphwiseReactodiaFacadeComponent} from './graphwise-reactodia-facade.component';
import {provideTranslocoForTesting} from '../../../testing-utils/transloco-utils';
import {
  Rdf4jRepositoryService,
  AutocompleteContextService,
  GraphNavigatorContextService,
  GraphNavigatorSettings,
  OntoToastrService,
  ServiceProvider,
  SparqlDataProviderSettings,
  WindowService
} from '@ontotext/workbench-api';
import {LoggerProvider} from '../../services/logger/logger-provider';
import EN_labels from '../../../assets/i18n/en.json';
import {NotificationProviderService} from '../../services/notification/notification-provider.service';
import {ConfirmationProviderService} from '../../services/dialog/confirmation-provider.service';

jest.mock('graphwise-reactodia/loader', () => ({
  defineCustomElements: jest.fn()
}));

describe('GraphwiseReactodiaFacadeComponent', () => {
  const ERROR_LABELS = EN_labels.graph_navigator.errors;
  let component: GraphwiseReactodiaFacadeComponent;
  let fixture: ComponentFixture<GraphwiseReactodiaFacadeComponent>;
  let toastrErrorSpy: jest.SpyInstance;
  let loggerErrorSpy: jest.SpyInstance;
  let confirmSpy: jest.Mock;

  beforeEach(async () => {
    toastrErrorSpy = jest.spyOn(NotificationProviderService.prototype, 'error').mockImplementation();
    loggerErrorSpy = jest.spyOn(LoggerProvider.logger, 'error').mockImplementation();
    confirmSpy = jest.fn();

    await TestBed.configureTestingModule({
      imports: [
        GraphwiseReactodiaFacadeComponent,
        provideTranslocoForTesting()
      ],
      providers: [{provide: ConfirmationProviderService, useValue: {confirm: confirmSpy}}],
      schemas: [NO_ERRORS_SCHEMA]
    })
      .compileComponents();

    fixture = TestBed.createComponent(GraphwiseReactodiaFacadeComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('currentRepository', 'test-repo');
    fixture.componentRef.setInput('language', 'en');
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const getReactodiaElement = (): HTMLElement => fixture.nativeElement.querySelector('graphwise-reactodia');

  const dispatchReactodiaError = (code: string, error: Error): void => {
    getReactodiaElement().dispatchEvent(new CustomEvent('graphwiseReactodiaEvent', {detail: {type: 'error', payload: {code, error}}}));
  };

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('graph replace confirmation', () => {
    const confirmGraphReplace = (request: {elementCount: number}): Promise<boolean> =>
      (getReactodiaElement() as unknown as {config: {confirmGraphReplace: (request: {elementCount: number}) => Promise<boolean>}})
        .config.confirmGraphReplace(request);

    it('should ask the user with the number of elements to be replaced', () => {
      confirmSpy.mockImplementation(() => undefined);

      void confirmGraphReplace({elementCount: 3});

      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(confirmSpy.mock.calls[0][0].message).toContain('3');
    });

    it('should resolve to true when the user confirms the replacement', async () => {
      confirmSpy.mockImplementation(({acceptHandler}) => acceptHandler());

      await expect(confirmGraphReplace({elementCount: 2})).resolves.toBe(true);
    });

    it('should resolve to false when the user cancels or dismisses the replacement', async () => {
      confirmSpy.mockImplementation(({rejectHandler}) => rejectHandler());

      await expect(confirmGraphReplace({elementCount: 2})).resolves.toBe(false);
    });

    it('should decline an earlier replacement that another dialog drops', async () => {
      // Given a replacement dialog that is still waiting for the user
      const earlier = confirmGraphReplace({elementCount: 2});

      // When another replacement dialog is shown, which replaces the earlier one on screen
      const later = confirmGraphReplace({elementCount: 3});

      // Then the earlier replacement is declined, and the later one waits for its own decision
      await expect(earlier).resolves.toBe(false);
      confirmSpy.mock.calls[1][0].acceptHandler();
      await expect(later).resolves.toBe(true);
    });

    it('should decline a pending replacement when the page is destroyed', async () => {
      // Given a replacement dialog that is still waiting for the user
      const pending = confirmGraphReplace({elementCount: 2});

      // When the page is destroyed before the user decides
      fixture.destroy();

      // Then the replacement is declined
      await expect(pending).resolves.toBe(false);
    });
  });

  it('should pass the Workbench UI configuration', () => {
    const {ui} = (getReactodiaElement() as unknown as {config: {ui: unknown}}).config;

    expect(ui).toEqual({
      nodeActions: ['group', 'remove', 'expand', 'connections', 'add-to-filter', 'annotate', 'establish-link']
    });
  });

  it('should link a node to its resource view', () => {
    const {getResourceLinkUrl} = (getReactodiaElement() as unknown as {config: {getResourceLinkUrl: (iri: string) => string}}).config;

    expect(getResourceLinkUrl('http://example.com/a#b')).toBe('resource?uri=http%3A%2F%2Fexample.com%2Fa%23b');
  });

  describe('graphwise-reactodia errors', () => {
    it.each([
      ['missing-required-prop', ERROR_LABELS['missing-required-prop']],
      ['data-fetch', ERROR_LABELS['data-fetch']],
      ['diagram-load', ERROR_LABELS['diagram-load']],
      ['diagram-import', ERROR_LABELS['diagram-import']],
      ['local-diagram-read', ERROR_LABELS['local-diagram-read']],
      ['local-diagram-save', ERROR_LABELS['local-diagram-save']]
    ])('should show the matching toast and log the error, when a "%s" error is reported', (code, message) => {
      const error = new Error('Something failed');

      dispatchReactodiaError(code, error);

      expect(toastrErrorSpy).toHaveBeenCalledTimes(1);
      expect(toastrErrorSpy).toHaveBeenCalledWith(message);
      expect(loggerErrorSpy).toHaveBeenCalledTimes(1);
      expect(loggerErrorSpy).toHaveBeenCalledWith(message, error);
    });

    it('should show the matching toast, when an "unknown-ui-config" error is reported', () => {
      dispatchReactodiaError('unknown-ui-config', new Error('Unknown dock'));

      expect(toastrErrorSpy).toHaveBeenCalledTimes(1);
      expect(toastrErrorSpy).toHaveBeenCalledWith(ERROR_LABELS['unknown-ui-config']);
    });

    it('should show the default toast and log the error, when its code is unknown', () => {
      const error = new Error('Something failed');

      dispatchReactodiaError('unknown-code', error);

      expect(toastrErrorSpy).toHaveBeenCalledTimes(1);
      expect(toastrErrorSpy).toHaveBeenCalledWith(ERROR_LABELS.default);
      expect(loggerErrorSpy).toHaveBeenCalledTimes(1);
      expect(loggerErrorSpy).toHaveBeenCalledWith(ERROR_LABELS.default, error);
    });

    it('should not show a toast or log an error, when the event type has no handler', () => {
      getReactodiaElement().dispatchEvent(new CustomEvent('graphwiseReactodiaEvent', {detail: {type: 'unknown-type'}}));

      expect(toastrErrorSpy).not.toHaveBeenCalled();
      expect(loggerErrorSpy).not.toHaveBeenCalled();
    });

    it('should not show a toast or log by itself, when the query function fails', async () => {
      const error = new Error('Query failed');
      jest.spyOn(ServiceProvider.get(Rdf4jRepositoryService), 'executeSparqlRequest').mockRejectedValue(error);
      const {queryFunction} = (getReactodiaElement() as unknown as {config: {queryFunction: (params: unknown) => Promise<unknown>}}).config;

      const request = queryFunction({url: 'test-repo', body: 'SELECT * {}', headers: {}, method: 'POST'});

      // The failure is passed on to graphwise-reactodia, which reports it back as a "data-fetch" error
      await expect(request).rejects.toBe(error);
      expect(toastrErrorSpy).not.toHaveBeenCalled();
      expect(loggerErrorSpy).not.toHaveBeenCalled();
    });
  });

  describe('text search', () => {
    const AUTOCOMPLETE_SEARCH = {
      prefix: 'PREFIX auto: <http://www.ontotext.com/plugins/autocomplete#>',
      queryPattern: '?inst auto:query "${text}" BIND(0 as ?score)'
    };
    const createProviderSettings = (fullTextSearch: SparqlDataProviderSettings['fullTextSearch']): SparqlDataProviderSettings => ({
      defaultPrefix: '',
      schemaLabelProperty: 'rdfs:label',
      dataLabelProperty: 'rdfs:label',
      elementInfoQuery: '',
      linksInfoQuery: '',
      imageQueryPattern: '',
      linkTypesOfQuery: '',
      linkTypesStatisticsQuery: '',
      lookupQuery: '',
      filterRefElementLinkPattern: '',
      filterTypePattern: '',
      filterElementInfoPattern: '',
      filterAdditionalRestriction: '',
      fullTextSearch,
      linkConfigurations: [],
      propertyConfigurations: []
    });
    const setProviderSettings = (providerSettings: SparqlDataProviderSettings): void => {
      ServiceProvider.get(GraphNavigatorContextService).updateSettings(new GraphNavigatorSettings({uploaded: false, providerSettings}));
    };
    const setAutocompleteEnabled = (enabled: boolean): void => {
      ServiceProvider.get(AutocompleteContextService).updateAutocompleteEnabled(enabled);
    };
    let warningSpy: jest.SpyInstance;
    let navigateSpy: jest.SpyInstance;

    beforeEach(() => {
      warningSpy = jest.spyOn(ServiceProvider.get(OntoToastrService), 'warning').mockImplementation();
      navigateSpy = jest.spyOn(WindowService, 'navigateSingleSpa').mockImplementation();
    });

    afterEach(() => {
      ServiceProvider.get(GraphNavigatorContextService).updateSettings(undefined);
      ServiceProvider.get(GraphNavigatorContextService).updateAutocompleteWarned(false);
      jest.restoreAllMocks();
    });

    const searchByText = () => {
      getReactodiaElement().dispatchEvent(new CustomEvent('graphwiseReactodiaEvent', {detail: {type: 'text-search'}}));
    };

    it('should warn that autocomplete is off when the settings use autocomplete', () => {
      // Given settings that search with autocomplete, while autocomplete is off
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(false);

      // When the user searches by text
      searchByText();

      // Then the user is warned that autocomplete is off
      expect(warningSpy).toHaveBeenCalledTimes(1);
      const [message, config] = warningSpy.mock.calls[0];
      expect(message).toContain('Autocomplete is OFF<br>Go to Setup -> Autocomplete');
      // And the warning leads to the autocomplete page
      config.onClick();
      expect(navigateSpy).toHaveBeenCalledWith(expect.stringMatching(/\/autocomplete$/));
    });

    it('should warn only once', () => {
      // Given settings that search with autocomplete, while autocomplete is off
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(false);

      // When the user searches by text twice
      searchByText();
      searchByText();

      // Then the user is warned once
      expect(warningSpy).toHaveBeenCalledTimes(1);
    });

    it('should not warn when autocomplete is on', () => {
      // Given settings that search with autocomplete, while autocomplete is on
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(true);

      // When the user searches by text
      searchByText();

      // Then the user is not warned
      expect(warningSpy).not.toHaveBeenCalled();
    });

    it('should not warn when the settings do not use autocomplete', () => {
      // Given settings that search with a regex, while autocomplete is off
      setProviderSettings(createProviderSettings({
        prefix: '',
        queryPattern: '?inst rdfs:label ?search1 FILTER regex(str(?search1), "${text}", "i") BIND(0 as ?score)'
      }));
      setAutocompleteEnabled(false);

      // When the user searches by text
      searchByText();

      // Then the user is not warned
      expect(warningSpy).not.toHaveBeenCalled();
    });

    it('should warn again when the warning is reset for another repository selection', () => {
      // Given settings that search with autocomplete, while autocomplete is off
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(false);
      // And the user is already warned
      searchByText();

      // When the warning is reset, as it is on each repository selection
      ServiceProvider.get(GraphNavigatorContextService).updateAutocompleteWarned(false);
      // And the user searches by text
      searchByText();

      // Then the user is warned again
      expect(warningSpy).toHaveBeenCalledTimes(2);
    });

    it('should warn when the default prefix declares autocomplete', () => {
      // Given settings whose default prefix declares autocomplete, while autocomplete is off
      setProviderSettings({
        ...createProviderSettings({prefix: '', queryPattern: '?inst auto:query "${text}" BIND(0 as ?score)'}),
        defaultPrefix: AUTOCOMPLETE_SEARCH.prefix
      });
      setAutocompleteEnabled(false);

      // When the user searches by text
      searchByText();

      // Then the user is warned that autocomplete is off
      expect(warningSpy).toHaveBeenCalledTimes(1);
    });
  });
});
