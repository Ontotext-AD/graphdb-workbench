import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {GraphNavigatorPageComponent} from './graph-navigator-page.component';
import {provideTranslocoForTesting} from '../../../testing-utils/transloco-utils';
import {mockResizeObserverForTesting} from '../../../testing-utils/resize-observer-testing-utils';
import {
  AuthenticatedUser,
  AuthorizationService,
  EventService,
  GraphExploreLink,
  GraphExploreService,
  GraphNavigatorContextService,
  GraphNavigatorService,
  GraphNavigatorSettings,
  GraphNavigatorSettingsError,
  GraphNavigatorSettingsUploadError,
  LanguageContextService,
  Logout,
  NavigationStart,
  OntoToastrService,
  Repository,
  RepositoryContextService,
  RepositoryList,
  SecurityContextService,
  ServiceProvider,
  SparqlDataProviderSettings
} from '@ontotext/workbench-api';
import {ActivatedRoute, Router} from '@angular/router';
import {By} from '@angular/platform-browser';
import {ConfirmationService} from 'primeng/api';
import {ConfirmationProviderService} from '../../services/dialog/confirmation-provider.service';
import {ConfirmationConfig} from '../../services/dialog/model/confirmation-config';
import {
  GraphwiseReactodiaFacadeComponent
} from '../../components/graphwise-reactodia-facade/graphwise-reactodia-facade.component';
import {GraphNavigatorSettingsComponent} from './graph-navigator-settings/graph-navigator-settings.component';

jest.mock('graphwise-reactodia/loader', () => ({
  defineCustomElements: jest.fn()
}));

describe('GraphNavigatorPageComponent', () => {
  mockResizeObserverForTesting();

  const QUERY = 'CONSTRUCT WHERE { ?s ?p ?o }';
  let component: GraphNavigatorPageComponent;
  let fixture: ComponentFixture<GraphNavigatorPageComponent>;
  let loadGraphForQuerySpy: jest.SpyInstance;
  let getSettingsSpy: jest.SpyInstance;
  let canMaintainRepoSpy: jest.SpyInstance;
  let confirmSpy: jest.SpyInstance;
  let navigateSpy: jest.SpyInstance;
  let repositoryContextService: RepositoryContextService;
  const REPOSITORY_A = new Repository({id: 'repo-a', location: '', uri: 'http://repo-a'});
  const REPOSITORY_B = new Repository({id: 'repo-b', location: '', uri: 'http://repo-b'});
  const createProviderSettings = (dataLabelProperty: string): SparqlDataProviderSettings => ({
    defaultPrefix: '',
    schemaLabelProperty: 'rdfs:label',
    dataLabelProperty,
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
    fullTextSearch: {prefix: '', queryPattern: ''},
    linkConfigurations: [],
    propertyConfigurations: []
  });
  const SETTINGS_A = new GraphNavigatorSettings({uploaded: false, providerSettings: createProviderSettings('rdfs:label')});
  const SETTINGS_B = new GraphNavigatorSettings({uploaded: true, providerSettings: createProviderSettings('skos:prefLabel')});
  const activatedRouteStub = {snapshot: {queryParams: {} as Record<string, string>, data: {}}};

  beforeEach(async () => {
    activatedRouteStub.snapshot.queryParams = {};
    localStorage.clear();

    jest.spyOn(ServiceProvider.get(LanguageContextService), 'getSelectedLanguage')
      .mockReturnValue('en');
    jest.spyOn(ServiceProvider.get(LanguageContextService), 'onSelectedLanguageChanged')
      .mockImplementation(() => () => {
        // No-op subscription that doesn't call the callback immediately.
      });
    loadGraphForQuerySpy = jest.spyOn(ServiceProvider.get(GraphExploreService), 'loadGraphForQuery')
      .mockResolvedValue([]);
    getSettingsSpy = jest.spyOn(ServiceProvider.get(GraphNavigatorService), 'getSettings')
      .mockResolvedValue(SETTINGS_A);
    canMaintainRepoSpy = jest.spyOn(ServiceProvider.get(AuthorizationService), 'canMaintainRepo')
      .mockReturnValue(true);
    repositoryContextService = ServiceProvider.get(RepositoryContextService);
    repositoryContextService.updateRepositoryList(new RepositoryList([REPOSITORY_A, REPOSITORY_B]));

    await TestBed.configureTestingModule({
      imports: [
        GraphNavigatorPageComponent,
        provideTranslocoForTesting()
      ],
      providers: [
        {provide: ActivatedRoute, useValue: activatedRouteStub},
        ConfirmationService
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
      .compileComponents();

    // Confirm the repository switch by default.
    confirmSpy = jest.spyOn(TestBed.inject(ConfirmationProviderService), 'confirm')
      .mockImplementation((config: ConfirmationConfig) => config.acceptHandler?.());
    navigateSpy = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(GraphNavigatorPageComponent);
    component = fixture.componentInstance;
  });

  afterEach(async () => {
    // a signed in user would otherwise stay for the next test
    ServiceProvider.get(SecurityContextService).updateAuthenticatedUser(undefined as unknown as AuthenticatedUser);
    await repositoryContextService.updateSelectedRepository(undefined);
    repositoryContextService.updateRepositoryList(undefined as unknown as RepositoryList);
    jest.restoreAllMocks();
  });

  const selectRepository = async (repository: Repository) => {
    await repositoryContextService.updateSelectedRepository(repository);
    fixture.detectChanges();
  };

  /**
   * Loads the repositories again, as after a sign in or a sign out: the selected repository comes with the rights of the
   * new user, so it differs from the one selected before.
   */
  const reloadRepositories = () => {
    repositoryContextService.updateRepositoryList(new RepositoryList([new Repository({...REPOSITORY_A, writable: false}), REPOSITORY_B]));
  };

  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  /** Opens the page in the first repository. */
  const openInRepository = async () => {
    fixture.detectChanges();
    await selectRepository(REPOSITORY_A);
    await settle();
  };

  const getFacade = () => fixture.debugElement.query(By.directive(GraphwiseReactodiaFacadeComponent));

  const deferred = <T>() => {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return {promise, resolve, reject};
  };

  describe('graph-navigator settings', () => {
    it('should wait for the settings before rendering the diagram', async () => {
      // GIVEN: the settings are still loading.
      const settingsRequest = deferred<GraphNavigatorSettings>();
      getSettingsSpy.mockReturnValue(settingsRequest.promise);

      // WHEN: a repository is selected.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);

      // THEN: the diagram is not rendered until the settings arrive.
      expect(getSettingsSpy).toHaveBeenCalledWith(REPOSITORY_A.id);
      expect(getFacade()).toBeNull();

      settingsRequest.resolve(SETTINGS_A);
      await settle();

      // AND: then it is rendered with them.
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.currentRepository()).toBe(REPOSITORY_A.id);
      expect(facade.providerSettings()).toEqual(SETTINGS_A.getProviderSettings());
    });

    it('should clear the shared settings when the repository changes', async () => {
      // GIVEN: the context holds the settings of the first repository.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      const graphNavigatorContextService = ServiceProvider.get(GraphNavigatorContextService);
      graphNavigatorContextService.updateSettings(SETTINGS_A);

      // WHEN: the repository changes.
      await selectRepository(REPOSITORY_B);

      // THEN: the context no longer holds the old settings.
      expect(graphNavigatorContextService.getSettings()).toBeUndefined();
    });

    it('should reset the autocomplete warning when the repository changes', async () => {
      // GIVEN: the autocomplete warning was shown for the first repository.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      const graphNavigatorContextService = ServiceProvider.get(GraphNavigatorContextService);
      graphNavigatorContextService.updateAutocompleteWarned(true);

      // WHEN: the repository changes.
      await selectRepository(REPOSITORY_B);

      // THEN: the warning can be shown again.
      expect(graphNavigatorContextService.isAutocompleteWarned()).toBe(false);
    });

    it('should reload the settings and mount the diagram once with the new repository when the repository changes', async () => {
      // GIVEN: the diagram is rendered for the first repository.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      expect(getFacade()).not.toBeNull();

      // WHEN: the repository changes while its settings are loading.
      const settingsRequest = deferred<GraphNavigatorSettings>();
      getSettingsSpy.mockReturnValue(settingsRequest.promise);
      await selectRepository(REPOSITORY_B);

      // THEN: the diagram is removed instead of being shown with the old settings.
      expect(getSettingsSpy).toHaveBeenLastCalledWith(REPOSITORY_B.id);
      expect(getFacade()).toBeNull();

      // AND: it is mounted with the new repository and its settings together.
      settingsRequest.resolve(SETTINGS_B);
      await settle();
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.currentRepository()).toBe(REPOSITORY_B.id);
      expect(facade.providerSettings()).toEqual(SETTINGS_B.getProviderSettings());
    });

    it('should ignore settings that arrive for a repository that is no longer selected', async () => {
      // GIVEN: the settings of the first repository are slow.
      const slowRequest = deferred<GraphNavigatorSettings>();
      getSettingsSpy.mockReturnValueOnce(slowRequest.promise).mockResolvedValueOnce(SETTINGS_B);
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);

      // WHEN: another repository is selected and the first request resolves afterwards.
      await selectRepository(REPOSITORY_B);
      await settle();
      slowRequest.resolve(SETTINGS_A);
      await settle();

      // THEN: the diagram keeps the settings of the selected repository.
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.currentRepository()).toBe(REPOSITORY_B.id);
      expect(facade.providerSettings()).toEqual(SETTINGS_B.getProviderSettings());
    });

    it('should not render the diagram and should notify when the settings cannot be loaded', async () => {
      // GIVEN: loading the settings fails.
      const toastrErrorSpy = jest.spyOn(ServiceProvider.get(OntoToastrService), 'error');
      getSettingsSpy.mockRejectedValue(new Error('Server error'));

      // WHEN: a repository is selected.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the diagram is not rendered and the failure is reported.
      expect(getFacade()).toBeNull();
      expect(toastrErrorSpy).toHaveBeenCalled();
    });

    it('should upload a settings file and apply the settings the backend returns', async () => {
      // GIVEN: the page shows the settings of the selected repository.
      const uploadSpy = jest.spyOn(ServiceProvider.get(GraphNavigatorService), 'uploadSettings')
        .mockResolvedValue(SETTINGS_B);
      const toastrSuccessSpy = jest.spyOn(ServiceProvider.get(OntoToastrService), 'success');
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: the settings controls ask for a file to be uploaded.
      const file = new File(['@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .'], 'settings.ttl');
      component.onUploadSettings(file, REPOSITORY_A.id);
      await settle();

      // THEN: the file is uploaded for the repository and the diagram uses the new settings.
      expect(uploadSpy).toHaveBeenCalledWith(REPOSITORY_A.id, file);
      expect(toastrSuccessSpy).toHaveBeenCalled();
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.providerSettings()).toEqual(SETTINGS_B.getProviderSettings());
    });

    it('should report the failure and keep the settings when the upload is rejected', async () => {
      // GIVEN: the backend rejects the file with a validation message.
      jest.spyOn(ServiceProvider.get(GraphNavigatorService), 'uploadSettings')
        .mockRejectedValue(new Error('Invalid settings file'));
      const toastrErrorSpy = jest.spyOn(ServiceProvider.get(OntoToastrService), 'error');
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: a file is uploaded.
      component.onUploadSettings(new File([''], 'settings.ttl'), REPOSITORY_A.id);
      await settle();

      // THEN: the failure is reported and the diagram keeps the settings it had.
      expect(toastrErrorSpy).toHaveBeenCalled();
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.providerSettings()).toEqual(SETTINGS_A.getProviderSettings());
    });

    it('should show the validation errors the backend returns for a rejected upload', async () => {
      // GIVEN: the backend rejects the file with validation errors.
      const error = new GraphNavigatorSettingsError({
        code: 'wrong_type',
        property: 'gn:acceptBlankNodes',
        message: 'acceptBlankNodes has a value of the wrong type',
        params: {actual: 'string', expected: 'boolean'},
        predicate: 'http://www.ontotext.com/graph-navigator#acceptBlankNodes'
      });
      const graphNavigatorService = ServiceProvider.get(GraphNavigatorService);
      jest.spyOn(graphNavigatorService, 'uploadSettings').mockRejectedValue(new GraphNavigatorSettingsUploadError([error]));
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: a file is uploaded.
      component.onUploadSettings(new File([''], 'settings.ttl'), REPOSITORY_A.id);
      await settle();

      // THEN: the errors are passed to the settings controls.
      const settings = fixture.debugElement.query(By.directive(GraphNavigatorSettingsComponent)).componentInstance as GraphNavigatorSettingsComponent;
      expect(settings.uploadErrors()).toStrictEqual([error]);
    });

    it('should reset the settings by deleting them and loading the defaults', async () => {
      // GIVEN: the page shows uploaded settings.
      const deleteSpy = jest.spyOn(ServiceProvider.get(GraphNavigatorService), 'deleteSettings').mockResolvedValue();
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: the settings controls ask for a reset.
      getSettingsSpy.mockResolvedValue(SETTINGS_B);
      component.onResetSettings(REPOSITORY_A.id);
      await settle();

      // THEN: the settings are deleted and the ones the backend falls back to are applied.
      expect(deleteSpy).toHaveBeenCalledWith(REPOSITORY_A.id);
      expect(getSettingsSpy).toHaveBeenLastCalledWith(REPOSITORY_A.id);
      const facade = getFacade().componentInstance as GraphwiseReactodiaFacadeComponent;
      expect(facade.providerSettings()).toEqual(SETTINGS_B.getProviderSettings());
    });

    it('should show the settings controls when the user can maintain the repository', async () => {
      // GIVEN: the user can maintain the repository.
      canMaintainRepoSpy.mockReturnValue(true);

      // WHEN: the settings of the selected repository are loaded.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the settings controls are shown.
      expect(fixture.nativeElement.querySelector('app-graph-navigator-settings')).not.toBeNull();
    });

    it('should hide the settings controls when the user cannot maintain the repository', async () => {
      // GIVEN: the user cannot maintain the repository.
      canMaintainRepoSpy.mockReturnValue(false);

      // WHEN: the settings of the selected repository are loaded.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the settings controls are not shown, but the diagram is.
      expect(fixture.nativeElement.querySelector('app-graph-navigator-settings')).toBeNull();
      expect(getFacade()).not.toBeNull();
    });
  });

  const DIAGRAM_KEY = 'ontotext.gdb.graphNavigator.diagram';
  const DIAGRAM_REPOSITORY_ID_KEY = 'ontotext.gdb.graphNavigator.diagramRepositoryId';
  const DIAGRAM_REPOSITORY_LOCATION_KEY = 'ontotext.gdb.graphNavigator.diagramRepositoryLocation';
  const DIAGRAM_USERNAME_KEY = 'ontotext.gdb.graphNavigator.diagramUsername';

  /**
   * Stores a diagram the way the page and the `graphwise-reactodia` web component persist it: the web component writes
   * the diagram, the page the repository and the user it was drawn by.
   *
   * @param repositoryId The repository the diagram was drawn in.
   * @param username The user who drew the diagram. Empty when nobody is signed in.
   * @param location The location of the repository the diagram was drawn in. Empty for a local repository.
   */
  const storeDiagram = (repositoryId: string, username = '', location = '') => {
    localStorage.setItem(DIAGRAM_KEY, '{}');
    localStorage.setItem(DIAGRAM_REPOSITORY_ID_KEY, repositoryId);
    localStorage.setItem(DIAGRAM_REPOSITORY_LOCATION_KEY, location);
    localStorage.setItem(DIAGRAM_USERNAME_KEY, username);
  };

  /**
   * Signs the user in.
   *
   * @param username The username.
   */
  const signIn = (username: string) => {
    jest.spyOn(ServiceProvider.get(SecurityContextService), 'getAuthenticatedUser')
      .mockReturnValue(new AuthenticatedUser({username}));
  };

  const getStoredDiagram = () => localStorage.getItem(DIAGRAM_KEY);
  const getStoredDiagramRepositoryId = () => localStorage.getItem(DIAGRAM_REPOSITORY_ID_KEY);
  const getStoredDiagramUsername = () => localStorage.getItem(DIAGRAM_USERNAME_KEY);

  describe('diagram of another user', () => {
    it('should remove the diagram of another user without asking', async () => {
      // GIVEN: another user drew the persisted diagram, in another repository.
      storeDiagram(REPOSITORY_B.id, 'alice');
      signIn('bob');

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked about the repository, and the diagram is removed.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getStoredDiagram()).toBeNull();
      // AND: what is drawn from now on belongs to the signed in user.
      expect(getStoredDiagramUsername()).toBe('bob');
      expect(getFacade()).not.toBeNull();
    });

    it('should keep the diagram of the signed in user', async () => {
      // GIVEN: the signed in user drew the persisted diagram, in the selected repository.
      storeDiagram(REPOSITORY_A.id, 'alice');
      signIn('alice');

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the diagram is kept and rendered.
      expect(getStoredDiagram()).not.toBeNull();
      expect(getFacade()).not.toBeNull();
    });
  });

  describe('diagram of another repository', () => {
    it('should ask whether to keep a diagram of another repository before rendering it', async () => {
      // GIVEN: the persisted diagram was drawn in another repository, and the question is not answered yet.
      storeDiagram(REPOSITORY_B.id);
      confirmSpy.mockImplementation(() => undefined);

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is asked, naming the other repository.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect((confirmSpy.mock.calls[0][0] as ConfirmationConfig).message).toContain(REPOSITORY_B.id);
      // AND: the diagram is not rendered until the user answers.
      expect(getFacade()).toBeNull();

      // Confirm again, so the repository reset after the test is not left waiting for an answer.
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.acceptHandler?.());
    });

    it('should keep the diagram for the selected repository when the user keeps it', async () => {
      // GIVEN: the persisted diagram was drawn in another repository, and the user keeps it.
      storeDiagram(REPOSITORY_B.id);
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.rejectHandler?.());

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the diagram is kept and belongs to the selected repository.
      expect(getStoredDiagram()).not.toBeNull();
      expect(getStoredDiagramRepositoryId()).toBe(REPOSITORY_A.id);
      // AND: the diagram is rendered.
      expect(getFacade()).not.toBeNull();
    });

    it('should remove the diagram when the user discards it', async () => {
      // GIVEN: the persisted diagram was drawn in another repository, and the user discards it.
      storeDiagram(REPOSITORY_B.id);
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.acceptHandler?.());

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the diagram is removed.
      expect(getStoredDiagram()).toBeNull();
      // AND: the diagram is rendered.
      expect(getFacade()).not.toBeNull();
    });

    it('should not ask when the diagram belongs to the selected repository', async () => {
      // GIVEN: the persisted diagram was drawn in the selected repository.
      storeDiagram(REPOSITORY_A.id);

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked and the diagram is rendered.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getFacade()).not.toBeNull();
    });

    it('should ask when the diagram was drawn in a repository with the same ID at another location', async () => {
      // GIVEN: the persisted diagram was drawn in the local repository, and a remote one has the same ID.
      const remoteRepositoryA = new Repository({...REPOSITORY_A, location: 'http://remote:7200'});
      repositoryContextService.updateRepositoryList(new RepositoryList([REPOSITORY_A, remoteRepositoryA, REPOSITORY_B]));
      storeDiagram(REPOSITORY_A.id);
      confirmSpy.mockImplementation(() => undefined);

      // WHEN: the remote repository is selected, as after a reload.
      fixture.detectChanges();
      await selectRepository(remoteRepositoryA);
      await settle();

      // THEN: the user is asked, and the diagram of the local repository is not rendered silently.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(getFacade()).toBeNull();

      // Confirm again, so the repository reset after the test is not left waiting for an answer.
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.acceptHandler?.());
    });

    it('should not ask when the diagram was drawn in the local repository and it is selected again', async () => {
      // GIVEN: the persisted diagram was drawn in the local repository, and the same repository is selected.
      const remoteRepositoryA = new Repository({...REPOSITORY_A, location: 'http://remote:7200'});
      repositoryContextService.updateRepositoryList(new RepositoryList([REPOSITORY_A, remoteRepositoryA, REPOSITORY_B]));
      storeDiagram(REPOSITORY_A.id);

      // WHEN: the page opens with the local repository selected.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked and the diagram is rendered.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getFacade()).not.toBeNull();
    });

    it('should not ask when the diagram was drawn in the remote repository and it is selected again', async () => {
      // GIVEN: the persisted diagram was drawn in a remote repository.
      const remoteRepositoryA = new Repository({...REPOSITORY_A, location: 'http://remote:7200'});
      repositoryContextService.updateRepositoryList(new RepositoryList([REPOSITORY_A, remoteRepositoryA, REPOSITORY_B]));
      storeDiagram(REPOSITORY_A.id, '', 'http://remote:7200');

      // WHEN: the page opens with the same remote repository selected.
      fixture.detectChanges();
      await selectRepository(remoteRepositoryA);
      await settle();

      // THEN: the user is not asked and the diagram is rendered.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getFacade()).not.toBeNull();
    });

    it('should not ask when no diagram is stored', async () => {
      // GIVEN: the last diagram was drawn in another repository, and the canvas was emptied since.
      localStorage.setItem(DIAGRAM_REPOSITORY_ID_KEY, REPOSITORY_B.id);

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked and the diagram is rendered for the selected repository.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getFacade()).not.toBeNull();
      expect(getStoredDiagramRepositoryId()).toBe(REPOSITORY_A.id);
    });

    it('should remove the diagram without asking when the page is opened with a seed', async () => {
      // GIVEN: the persisted diagram was drawn in another repository, and the page is opened with a start resource.
      storeDiagram(REPOSITORY_B.id);
      activatedRouteStub.snapshot.queryParams = {uri: 'http://example.com/alice'};

      // WHEN: the page opens.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked, because the seed replaces the diagram.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getFacade()).not.toBeNull();
      // AND: the diagram is removed, so it is not restored when the seed is empty or not saved yet.
      expect(getStoredDiagram()).toBeNull();
      expect(getStoredDiagramRepositoryId()).toBe(REPOSITORY_A.id);
    });
  });

  describe('repository switch', () => {
    it('should not ask for confirmation when the first repository is selected', async () => {
      // WHEN: a repository is selected for the first time.
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);

      // THEN: the repository is applied without a confirmation.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(component.currentRepository()).toBe(REPOSITORY_A.id);
    });

    it('should remove the seed query params and clear the seed when the switch is confirmed', async () => {
      // GIVEN: the diagram is seeded from the URL for the first repository.
      activatedRouteStub.snapshot.queryParams = {uri: 'urn:a', query: QUERY, embedded: 'true', repositoryId: REPOSITORY_A.id};
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: the repository is switched and the user confirms.
      await selectRepository(REPOSITORY_B);

      // THEN: only the seed query params are removed from the URL.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(navigateSpy).toHaveBeenCalledWith([], {
        relativeTo: activatedRouteStub,
        queryParams: {embedded: 'true', repositoryId: REPOSITORY_A.id},
        replaceUrl: true
      });
      // AND: the repository is switched with an empty seed.
      expect(component.currentRepository()).toBe(REPOSITORY_B.id);
      expect(component.seedIris()).toEqual([]);
      expect(component.seedGraph()).toEqual([]);
    });

    it('should remove the diagram when the switch is confirmed before the diagram is rendered', async () => {
      // GIVEN: the diagram of the first repository is stored, and the diagram is not rendered while the settings load.
      storeDiagram(REPOSITORY_A.id);
      getSettingsSpy.mockReturnValue(deferred<GraphNavigatorSettings>().promise);
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      expect(getFacade()).toBeNull();

      // WHEN: the repository is switched and the user confirms.
      await selectRepository(REPOSITORY_B);
      await settle();

      // THEN: the diagram is removed, as the confirmation says.
      expect(getStoredDiagram()).toBeNull();
      // AND: the user is not asked about it for the new repository.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
    });

    it('should record the new repository for the diagram when the switch is confirmed', async () => {
      // GIVEN: a diagram drawn in the first repository.
      storeDiagram(REPOSITORY_A.id);
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: the repository is switched and the user confirms.
      await selectRepository(REPOSITORY_B);
      await settle();

      // THEN: the diagram of the first repository is removed.
      expect(getStoredDiagram()).toBeNull();
      // AND: what is drawn from now on belongs to the new repository, so returning to the view does not ask about it.
      expect(getStoredDiagramRepositoryId()).toBe(REPOSITORY_B.id);
    });

    it('should keep the diagram without asking when the same repository is selected again', async () => {
      // GIVEN: the signed in user drew a diagram.
      signIn('alice');
      storeDiagram(REPOSITORY_A.id, 'alice');
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      getSettingsSpy.mockClear();

      // WHEN: the same repository is selected again, as when the repositories are loaded again after a sign in.
      reloadRepositories();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked, and the diagram is kept and rendered.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getStoredDiagram()).not.toBeNull();
      expect(getFacade()).not.toBeNull();
      // AND: the settings are not loaded again.
      expect(getSettingsSpy).not.toHaveBeenCalled();
    });

    it('should ask before switching to a repository with the same ID at another location', async () => {
      // GIVEN: the signed in user drew a diagram, and a remote location has a repository with the same ID.
      const remoteRepositoryA = new Repository({...REPOSITORY_A, location: 'http://remote:7200'});
      repositoryContextService.updateRepositoryList(new RepositoryList([REPOSITORY_A, remoteRepositoryA, REPOSITORY_B]));
      signIn('alice');
      storeDiagram(REPOSITORY_A.id, 'alice');
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      getSettingsSpy.mockClear();

      // WHEN: the repository at the remote location is selected.
      await selectRepository(remoteRepositoryA);
      await settle();

      // THEN: the user is asked, and the diagram is cleared.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(getStoredDiagram()).toBeNull();
      // AND: the settings of the remote repository are loaded.
      expect(getSettingsSpy).toHaveBeenCalledWith(REPOSITORY_A.id);
    });

    it('should keep the repository, the seed and the URL when the switch is rejected', async () => {
      // GIVEN: the diagram is seeded from the URL for the first repository.
      activatedRouteStub.snapshot.queryParams = {uri: 'urn:a'};
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();

      // WHEN: the repository is switched and the user rejects.
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.rejectHandler?.());
      await selectRepository(REPOSITORY_B);

      // THEN: nothing changes.
      expect(navigateSpy).not.toHaveBeenCalled();
      expect(component.currentRepository()).toBe(REPOSITORY_A.id);
      expect(component.seedIris()).toEqual(['urn:a']);
    });
  });

  describe('sign out', () => {
    let hasFreeAccessSpy: jest.SpyInstance;

    beforeEach(() => {
      hasFreeAccessSpy = jest.spyOn(ServiceProvider.get(AuthorizationService), 'hasFreeAccess').mockReturnValue(true);
    });

    /**
     * Opens the page in the first repository, signed in as alice, with the diagram she drew there stored.
     */
    const openWithDiagram = async () => {
      signIn('alice');
      storeDiagram(REPOSITORY_A.id, 'alice');
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      confirmSpy.mockClear();
    };

    /**
     * @returns A Promise that resolves to `true` when the sign out is canceled.
     */
    const signOut = () => ServiceProvider.get(EventService).emit(new Logout());

    it('should ask before signing out with free access when a diagram is drawn', async () => {
      // GIVEN: free access is on and a diagram is drawn.
      await openWithDiagram();

      // WHEN: the user signs out.
      await signOut();

      // THEN: the user is asked first, because the page stays open for the free access user and the diagram is cleared.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect((confirmSpy.mock.calls[0][0] as ConfirmationConfig).header).toBe('Confirm sign out');
    });

    it('should cancel the sign out and keep the diagram when the user cancels', async () => {
      // GIVEN: a diagram is drawn, and the user cancels the sign out to export it first.
      await openWithDiagram();
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.rejectHandler?.());

      // WHEN: the user signs out.
      const canceled = await signOut();

      // THEN: the sign out is canceled and the diagram is kept.
      expect(canceled).toBe(true);
      expect(getStoredDiagram()).not.toBeNull();
    });

    it('should clear the diagram and sign out when the user confirms', async () => {
      // GIVEN: a diagram is drawn, and the user confirms the sign out.
      await openWithDiagram();

      // WHEN: the user signs out.
      const canceled = await signOut();

      // THEN: the user is signed out and the diagram is removed.
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).toBeNull();
    });

    it('should sign out without asking when nothing is drawn', async () => {
      // GIVEN: the canvas is empty, so no diagram is stored.
      await openWithDiagram();
      localStorage.removeItem(DIAGRAM_KEY);

      // WHEN: the user signs out.
      const canceled = await signOut();

      // THEN: the user is signed out without a question.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
    });

    it('should sign out without asking and keep the diagram when free access is off', async () => {
      // GIVEN: free access is off, so the sign out leaves the page and the diagram is restored at the next sign in.
      hasFreeAccessSpy.mockReturnValue(false);
      await openWithDiagram();

      // WHEN: the user signs out.
      const canceled = await signOut();

      // THEN: the user is signed out without a question, and the diagram is kept.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).not.toBeNull();
    });

    it('should not ask about the repository change that follows the sign out', async () => {
      // GIVEN: the user signed out, and the free access user is signed in.
      await openWithDiagram();
      await signOut();
      signIn('');
      confirmSpy.mockClear();

      // WHEN: the repository is selected again for the free access user.
      await selectRepository(REPOSITORY_B);
      await settle();

      // THEN: the user is not asked about the repository change, and the free access user gets an empty diagram.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(component.currentRepository()).toBe(REPOSITORY_B.id);
      expect(getStoredDiagram()).toBeNull();
      expect(getStoredDiagramUsername()).toBe('');
    });

    it('should not ask about the repository change that follows the sign out when nothing is drawn', async () => {
      // GIVEN: the canvas is empty, and the user signed out without a question.
      await openWithDiagram();
      localStorage.removeItem(DIAGRAM_KEY);
      await signOut();
      signIn('');

      // WHEN: the repository is selected again for the free access user.
      await selectRepository(REPOSITORY_B);
      await settle();

      // THEN: the user is not asked about the repository change either.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(component.currentRepository()).toBe(REPOSITORY_B.id);
    });

    it('should clear the diagram when the same repository is selected again after the sign out', async () => {
      // GIVEN: the user signed out, and the free access user is signed in.
      await openWithDiagram();
      await signOut();
      signIn('');
      confirmSpy.mockClear();

      // WHEN: the same repository is selected again for the free access user, loaded with the rights of that user.
      reloadRepositories();
      await selectRepository(REPOSITORY_A);
      await settle();

      // THEN: the user is not asked, and the free access user gets an empty diagram.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(getStoredDiagram()).toBeNull();
      expect(getStoredDiagramUsername()).toBe('');
    });

    it('should still ask about a repository change of the signed in user', async () => {
      // GIVEN: free access is on, and the signed in user drew a diagram.
      await openWithDiagram();

      // WHEN: the user switches the repository.
      await selectRepository(REPOSITORY_B);

      // THEN: the user is asked, because the diagram is cleared.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect((confirmSpy.mock.calls[0][0] as ConfirmationConfig).header).toBe('Confirm selected repository change');
    });
  });

  describe('sign in', () => {
    const PAGE_URL = 'http://localhost:9000/graph-navigator';
    const LOGIN_URL = `http://localhost:9000/login?returnUrl=${encodeURIComponent('/graph-navigator')}`;
    let hasFreeAccessSpy: jest.SpyInstance;

    beforeEach(() => {
      hasFreeAccessSpy = jest.spyOn(ServiceProvider.get(AuthorizationService), 'hasFreeAccess').mockReturnValue(true);
    });

    /**
     * Opens the page in the first repository as the given user, with the diagram they drew there stored.
     *
     * @param username The user. Empty for the free access user.
     */
    const openWithDiagram = async (username = '') => {
      signIn(username);
      storeDiagram(REPOSITORY_A.id, username);
      fixture.detectChanges();
      await selectRepository(REPOSITORY_A);
      await settle();
      confirmSpy.mockClear();
    };

    /**
     * Starts a navigation from the page to the URL, as a click on a link or on the Login button does.
     *
     * @param newUrl The URL to open.
     * @returns A Promise that resolves to `true` when the navigation is canceled.
     */
    const navigateTo = (newUrl: string) => ServiceProvider.get(EventService).emit(new NavigationStart(PAGE_URL, newUrl));

    it('should ask before opening the login page when the free access user has drawn a diagram', async () => {
      // GIVEN: the free access user has drawn a diagram.
      await openWithDiagram();

      // WHEN: the user opens the login page.
      await navigateTo(LOGIN_URL);

      // THEN: the user is asked first, because the diagram is cleared once another user signs in.
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      const config = confirmSpy.mock.calls[0][0] as ConfirmationConfig;
      expect(config.header).toBe('Confirm sign in');
      expect(config.acceptButton?.label).toBe('Clear and sign in');
    });

    it('should stay on the page and keep the diagram when the user cancels', async () => {
      // GIVEN: a diagram is drawn, and the user cancels to export it first.
      await openWithDiagram();
      confirmSpy.mockImplementation((config: ConfirmationConfig) => config.rejectHandler?.());

      // WHEN: the user opens the login page.
      const canceled = await navigateTo(LOGIN_URL);

      // THEN: the login page is not opened and the diagram is kept.
      expect(canceled).toBe(true);
      expect(getStoredDiagram()).not.toBeNull();
    });

    it('should clear the diagram and open the login page when the user confirms', async () => {
      // GIVEN: a diagram is drawn, and the user confirms.
      await openWithDiagram();

      // WHEN: the user opens the login page.
      const canceled = await navigateTo(LOGIN_URL);

      // THEN: the login page is opened and the diagram is removed.
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).toBeNull();
    });

    it('should open the login page without asking when nothing is drawn', async () => {
      // GIVEN: the canvas is empty.
      await openWithDiagram();
      localStorage.removeItem(DIAGRAM_KEY);

      // WHEN: the user opens the login page.
      const canceled = await navigateTo(LOGIN_URL);

      // THEN: the login page is opened without a question.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
    });

    it('should open the login page without asking when free access is off', async () => {
      // GIVEN: free access is off.
      hasFreeAccessSpy.mockReturnValue(false);
      await openWithDiagram();

      // WHEN: the login page is opened.
      const canceled = await navigateTo(LOGIN_URL);

      // THEN: nothing is asked and the diagram is kept.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).not.toBeNull();
    });

    it('should open the login page without asking when a user is signed in', async () => {
      // GIVEN: free access is on, and a signed in user drew the diagram.
      await openWithDiagram('alice');

      // WHEN: the login page is opened, e.g. after the session expired.
      const canceled = await navigateTo(LOGIN_URL);

      // THEN: nothing is asked and the diagram is kept, so it is restored when the user signs in again.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).not.toBeNull();
    });

    it('should not ask when another page is opened', async () => {
      // GIVEN: the free access user has drawn a diagram.
      await openWithDiagram();

      // WHEN: the user opens another page.
      const canceled = await navigateTo('http://localhost:9000/sparql');

      // THEN: nothing is asked and the diagram is kept.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(canceled).toBe(false);
      expect(getStoredDiagram()).not.toBeNull();
    });
  });

  describe('read access', () => {
    let canReadRepoSpy: jest.SpyInstance;

    beforeEach(() => {
      canReadRepoSpy = jest.spyOn(ServiceProvider.get(AuthorizationService), 'canReadRepo').mockReturnValue(false);
    });

    /**
     * Changes the signed in user while the page is open, as a sign in or a sign out does.
     *
     * @param username The new user.
     */
    const changeUser = async (username: string) => {
      ServiceProvider.get(SecurityContextService).updateAuthenticatedUser(new AuthenticatedUser({username}));
      await settle();
    };

    it('should not request the settings of a repository the user cannot read', async () => {
      // GIVEN: the user cannot read the repository.

      // WHEN: the repository is selected.
      await openInRepository();

      // THEN: nothing is requested from the repository, and the diagram is not rendered.
      expect(getSettingsSpy).not.toHaveBeenCalled();
      expect(getFacade()).toBeNull();
    });

    it('should not build the graph of the query of a repository the user cannot read', async () => {
      // GIVEN: the page is opened with a query, and the user cannot read the repository.
      activatedRouteStub.snapshot.queryParams = {query: QUERY};

      // WHEN: the repository is selected.
      await openInRepository();

      // THEN: the graph of the query is not requested.
      expect(loadGraphForQuerySpy).not.toHaveBeenCalled();
    });

    it('should build the graph of the query once when the user can read the repository', async () => {
      // GIVEN: the page is opened with a query, and the user can read the repository.
      activatedRouteStub.snapshot.queryParams = {query: QUERY};
      canReadRepoSpy.mockReturnValue(true);

      // WHEN: the repository is selected.
      await openInRepository();

      // THEN: the graph of the query is requested once, and the diagram is rendered.
      expect(loadGraphForQuerySpy).toHaveBeenCalledTimes(1);
      expect(getFacade()).not.toBeNull();
    });

    it('should not seed the next repository with the seed of a repository the user cannot read', async () => {
      // GIVEN: the page is opened with a seed in a repository the user cannot read.
      activatedRouteStub.snapshot.queryParams = {uri: 'urn:a', query: QUERY, repositoryId: REPOSITORY_A.id};
      canReadRepoSpy.mockImplementation((repository: Repository) => repository.id === REPOSITORY_B.id);
      await openInRepository();

      // WHEN: a repository the user can read is selected.
      await selectRepository(REPOSITORY_B);
      await settle();

      // THEN: the seed query params are removed from the URL without a question, and the repository opens without the seed.
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(navigateSpy).toHaveBeenCalledWith([], {
        relativeTo: activatedRouteStub,
        queryParams: {repositoryId: REPOSITORY_A.id},
        replaceUrl: true
      });
      expect(component.seedIris()).toEqual([]);
      expect(component.currentRepository()).toBe(REPOSITORY_B.id);
    });

    it('should ignore the graph of the query that arrives after the user changed', async () => {
      // GIVEN: the page is opened with a query in a repository the user can read, and its graph is still loading.
      activatedRouteStub.snapshot.queryParams = {query: QUERY};
      canReadRepoSpy.mockReturnValue(true);
      const firstGraph = deferred<GraphExploreLink[]>();
      const secondGraph = deferred<GraphExploreLink[]>();
      loadGraphForQuerySpy.mockReturnValueOnce(firstGraph.promise).mockReturnValueOnce(secondGraph.promise);
      await openInRepository();

      // WHEN: another user signs in, and the graph requested for the first user arrives first.
      await changeUser('admin');
      firstGraph.resolve([new GraphExploreLink({source: 'urn:old', target: 'urn:b', predicates: ['urn:p'], rawPredicates: ['p']})]);
      await settle();

      // THEN: the diagram still waits for the graph of the new user.
      expect(component.seedGraph()).toEqual([]);
      expect(getFacade()).toBeNull();

      // AND WHEN: the graph of the new user arrives.
      const links = [new GraphExploreLink({source: 'urn:new', target: 'urn:b', predicates: ['urn:p'], rawPredicates: ['p']})];
      secondGraph.resolve(links);
      await settle();

      // THEN: the diagram is seeded with it.
      expect(component.seedGraph()).toEqual(links);
      expect(getFacade()).not.toBeNull();
    });

    it('should load the settings when a user who can read the selected repository signs in', async () => {
      // GIVEN: the selected repository is shown to a user who cannot read it.
      await openInRepository();

      // WHEN: a user who can read it signs in, and the same repository stays selected.
      canReadRepoSpy.mockReturnValue(true);
      await changeUser('admin');

      // THEN: the settings of the repository are loaded once, and the diagram is rendered.
      expect(getSettingsSpy).toHaveBeenCalledTimes(1);
      expect(getSettingsSpy).toHaveBeenCalledWith(REPOSITORY_A.id);
      expect(getFacade()).not.toBeNull();
    });

    it('should resolve the diagram again for another user who can read the selected repository', async () => {
      // GIVEN: the free access user drew the diagram of the selected repository.
      canReadRepoSpy.mockReturnValue(true);
      storeDiagram(REPOSITORY_A.id, '');
      await openInRepository();

      // WHEN: another user who can read it signs in, and the same repository stays selected.
      await changeUser('admin');

      // THEN: the diagram of the free access user is removed, and the diagram is shown for the new user.
      expect(getStoredDiagram()).toBeNull();
      expect(getStoredDiagramUsername()).toBe('admin');
      expect(getFacade()).not.toBeNull();
    });

    it('should remove the diagram when a user who cannot read the selected repository signs in', async () => {
      // GIVEN: the diagram of the selected repository is shown.
      canReadRepoSpy.mockReturnValue(true);
      await openInRepository();
      expect(getFacade()).not.toBeNull();

      // WHEN: a user who cannot read it signs in, and the same repository stays selected.
      canReadRepoSpy.mockReturnValue(false);
      await changeUser('user1');

      // THEN: the diagram is removed, and nothing more is requested from the repository.
      expect(getFacade()).toBeNull();
      expect(getSettingsSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  describe('seeding the graph from query params', () => {
    beforeEach(() => {
      jest.spyOn(ServiceProvider.get(AuthorizationService), 'canReadRepo').mockReturnValue(true);
    });

    it('should not load a graph when no query param is present', async () => {
      // GIVEN: no query param.
      activatedRouteStub.snapshot.queryParams = {};

      // WHEN: the page is opened in a repository the user can read.
      await openInRepository();

      // THEN: no graph is requested.
      expect(loadGraphForQuerySpy).not.toHaveBeenCalled();
    });

    it('should pass undefined for a missing flag so the service applies its defaults', async () => {
      // GIVEN: a query without inference/sameAs params.
      activatedRouteStub.snapshot.queryParams = {query: QUERY};

      // WHEN: the page is opened in a repository the user can read.
      await openInRepository();

      // THEN: the flags are undefined, letting the service fall back to its defaults.
      expect(loadGraphForQuerySpy).toHaveBeenCalledWith(QUERY, undefined, undefined);
    });

    it('should treat an empty flag as undefined rather than forcing it off', async () => {
      // GIVEN: bare inference/sameAs params (present in the URL but without a value).
      activatedRouteStub.snapshot.queryParams = {query: QUERY, inference: '', sameAs: ''};

      // WHEN: the page is opened in a repository the user can read.
      await openInRepository();

      // THEN: the empty flags resolve to undefined, not false.
      expect(loadGraphForQuerySpy).toHaveBeenCalledWith(QUERY, undefined, undefined);
    });

    it('should pass false when a flag is explicitly "false"', async () => {
      // GIVEN: inference/sameAs explicitly set to false.
      activatedRouteStub.snapshot.queryParams = {query: QUERY, inference: 'false', sameAs: 'false'};

      // WHEN: the page is opened in a repository the user can read.
      await openInRepository();

      // THEN: the explicit false is forwarded.
      expect(loadGraphForQuerySpy).toHaveBeenCalledWith(QUERY, false, false);
    });

    it('should pass true when a flag is explicitly "true"', async () => {
      // GIVEN: inference/sameAs explicitly set to true.
      activatedRouteStub.snapshot.queryParams = {query: QUERY, inference: 'true', sameAs: 'true'};

      // WHEN: the page is opened in a repository the user can read.
      await openInRepository();

      // THEN: the explicit true is forwarded.
      expect(loadGraphForQuerySpy).toHaveBeenCalledWith(QUERY, true, true);
    });

    it('should set the seed graph from the loaded links', async () => {
      // GIVEN: the service resolves with links.
      const links = [new GraphExploreLink({source: 'urn:a', target: 'urn:b', predicates: ['urn:p'], rawPredicates: ['p']})];
      loadGraphForQuerySpy.mockResolvedValue(links);
      activatedRouteStub.snapshot.queryParams = {query: QUERY};

      // WHEN: the page is opened in a repository the user can read, and the request settles.
      await openInRepository();

      // THEN: the resolved links seed the diagram and loading is cleared.
      expect(component.seedGraph()).toEqual(links);
      expect(component.loading()).toBe(false);
    });
  });
});
