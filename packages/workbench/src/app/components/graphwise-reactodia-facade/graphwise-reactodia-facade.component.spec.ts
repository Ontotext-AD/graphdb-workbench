import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {GraphwiseReactodiaFacadeComponent} from './graphwise-reactodia-facade.component';
import {provideTranslocoForTesting} from '../../../testing-utils/transloco-utils';
import {
  Rdf4jRepositoryService,
  AutocompleteCodes,
  AutocompleteContextService,
  GraphNavigatorContextService,
  GraphNavigatorSettings,
  GraphNavigatorCodes,
  NotificationType,
  ServiceProvider,
  SparqlDataProviderSettings
} from '@ontotext/workbench-api';
import {LoggerProvider} from '../../services/logger/logger-provider';
import {NotificationProviderService} from '../../services/notification/notification-provider.service';

jest.mock('graphwise-reactodia/loader', () => ({
  defineCustomElements: jest.fn()
}));

describe('GraphwiseReactodiaFacadeComponent', () => {
  let component: GraphwiseReactodiaFacadeComponent;
  let fixture: ComponentFixture<GraphwiseReactodiaFacadeComponent>;
  let notifySpy: jest.SpyInstance;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(async () => {
    notifySpy = jest.spyOn(NotificationProviderService.prototype, 'notify').mockImplementation();
    loggerErrorSpy = jest.spyOn(LoggerProvider.logger, 'error').mockImplementation();

    await TestBed.configureTestingModule({
      imports: [
        GraphwiseReactodiaFacadeComponent,
        provideTranslocoForTesting()
      ],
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
      ['missing-required-prop', GraphNavigatorCodes.REQUIRED_SETTING_MISSING],
      ['data-fetch', GraphNavigatorCodes.DATA_FETCH_FAILED],
      ['diagram-load', GraphNavigatorCodes.DIAGRAM_LOAD_FAILED],
      ['diagram-import', GraphNavigatorCodes.DIAGRAM_IMPORT_FAILED],
      ['local-diagram-read', GraphNavigatorCodes.LOCAL_DIAGRAM_READ_FAILED],
      ['local-diagram-save', GraphNavigatorCodes.LOCAL_DIAGRAM_SAVE_FAILED]
    ])('should raise the matching error notification and log the error, when a "%s" error is reported', (code, notificationCode) => {
      const error = new Error('Something failed');

      dispatchReactodiaError(code, error);

      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(notifySpy).toHaveBeenCalledWith(expect.objectContaining({code: notificationCode, type: NotificationType.ERROR}));
      expect(loggerErrorSpy).toHaveBeenCalledTimes(1);
      expect(loggerErrorSpy).toHaveBeenCalledWith(expect.stringContaining(code), error);
    });

    it('should raise a warning notification, when an "unknown-ui-config" error is reported', () => {
      dispatchReactodiaError('unknown-ui-config', new Error('Unknown dock'));

      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(notifySpy).toHaveBeenCalledWith(
        expect.objectContaining({code: GraphNavigatorCodes.UI_CONFIG_UNKNOWN, type: NotificationType.WARNING})
      );
    });

    it('should raise the unexpected error notification and log the error, when its code is unknown', () => {
      const error = new Error('Something failed');

      dispatchReactodiaError('unknown-code', error);

      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(notifySpy).toHaveBeenCalledWith(
        expect.objectContaining({code: GraphNavigatorCodes.UNEXPECTED_ERROR, type: NotificationType.ERROR})
      );
      expect(loggerErrorSpy).toHaveBeenCalledTimes(1);
      expect(loggerErrorSpy).toHaveBeenCalledWith(expect.stringContaining('unknown-code'), error);
    });

    it('should not show a toast or log an error, when the event type has no handler', () => {
      getReactodiaElement().dispatchEvent(new CustomEvent('graphwiseReactodiaEvent', {detail: {type: 'unknown-type'}}));

      expect(notifySpy).not.toHaveBeenCalled();
      expect(loggerErrorSpy).not.toHaveBeenCalled();
    });

    it('should not show a toast or log by itself, when the query function fails', async () => {
      const error = new Error('Query failed');
      jest.spyOn(ServiceProvider.get(Rdf4jRepositoryService), 'executeSparqlRequest').mockRejectedValue(error);
      const {queryFunction} = (getReactodiaElement() as unknown as {config: {queryFunction: (params: unknown) => Promise<unknown>}}).config;

      const request = queryFunction({url: 'test-repo', body: 'SELECT * {}', headers: {}, method: 'POST'});

      // The failure is passed on to graphwise-reactodia, which reports it back as a "data-fetch" error
      await expect(request).rejects.toBe(error);
      expect(notifySpy).not.toHaveBeenCalled();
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

      // Then the user is warned that autocomplete is off, with a link to the autocomplete page
      expect(notifySpy).toHaveBeenCalledTimes(1);
      expect(notifySpy).toHaveBeenCalledWith(expect.objectContaining({
        code: AutocompleteCodes.OFF,
        type: NotificationType.WARNING,
        link: 'autocomplete'
      }));
    });

    it('should warn only once', () => {
      // Given settings that search with autocomplete, while autocomplete is off
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(false);

      // When the user searches by text twice
      searchByText();
      searchByText();

      // Then the user is warned once
      expect(notifySpy).toHaveBeenCalledTimes(1);
    });

    it('should not warn when autocomplete is on', () => {
      // Given settings that search with autocomplete, while autocomplete is on
      setProviderSettings(createProviderSettings(AUTOCOMPLETE_SEARCH));
      setAutocompleteEnabled(true);

      // When the user searches by text
      searchByText();

      // Then the user is not warned
      expect(notifySpy).not.toHaveBeenCalled();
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
      expect(notifySpy).not.toHaveBeenCalled();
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
      expect(notifySpy).toHaveBeenCalledTimes(2);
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
      expect(notifySpy).toHaveBeenCalledTimes(1);
    });
  });
});
