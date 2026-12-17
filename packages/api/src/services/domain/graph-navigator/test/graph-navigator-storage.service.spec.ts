import {GraphNavigatorStorageService} from '../graph-navigator-storage.service';

const DIAGRAM_KEY = 'ontotext.gdb.graphNavigator.diagram';
const DIAGRAM_REPOSITORY_ID_KEY = 'ontotext.gdb.graphNavigator.diagramRepositoryId';
const DIAGRAM_REPOSITORY_LOCATION_KEY = 'ontotext.gdb.graphNavigator.diagramRepositoryLocation';
const DIAGRAM_USERNAME_KEY = 'ontotext.gdb.graphNavigator.diagramUsername';

describe('GraphNavigatorStorageService', () => {
  let service: GraphNavigatorStorageService;

  beforeEach(() => {
    service = new GraphNavigatorStorageService();
  });

  afterEach(() => {
    localStorage.clear();
  });

  test('should give the diagram key in the workbench namespace', () => {
    // When the diagram key is read
    // Then it is in the Graph Navigator namespace
    expect(service.getDiagramStorageKey()).toEqual(DIAGRAM_KEY);
  });

  test('should tell whether a diagram is stored', () => {
    // Given no stored diagram
    // Then there is no diagram
    expect(service.hasDiagram()).toBe(false);

    // When the web component stores a diagram
    localStorage.setItem(DIAGRAM_KEY, '{}');

    // Then there is a diagram
    expect(service.hasDiagram()).toBe(true);
  });

  test('should remove the stored diagram', () => {
    // Given a stored diagram
    localStorage.setItem(DIAGRAM_KEY, '{}');

    // When it is removed
    service.removeDiagram();

    // Then nothing is stored
    expect(localStorage.getItem(DIAGRAM_KEY)).toBeNull();
  });

  test('should store the repository of the diagram with its location', () => {
    // Given no stored repository
    // Then none is returned
    expect(service.getDiagramRepository()).toBeNull();

    // When a repository at a remote location is recorded
    service.setDiagramRepository({id: 'repo-a', location: 'http://remote:7200'});

    // Then its ID and location are stored in the Graph Navigator namespace
    expect(localStorage.getItem(DIAGRAM_REPOSITORY_ID_KEY)).toEqual('repo-a');
    expect(localStorage.getItem(DIAGRAM_REPOSITORY_LOCATION_KEY)).toEqual('http://remote:7200');
    // AND: the same repository is returned
    expect(service.getDiagramRepository()).toEqual({id: 'repo-a', location: 'http://remote:7200'});
  });

  test('should treat a stored repository without a location as a local one', () => {
    // Given a local repository is recorded
    service.setDiagramRepository({id: 'repo-a', location: ''});

    // Then it is returned with an empty location
    expect(service.getDiagramRepository()).toEqual({id: 'repo-a', location: ''});

    // When only the ID is stored, as by an earlier version of the workbench
    localStorage.removeItem(DIAGRAM_REPOSITORY_LOCATION_KEY);

    // Then the repository is still local
    expect(service.getDiagramRepository()).toEqual({id: 'repo-a', location: ''});
  });

  test('should store the username of the diagram', () => {
    // Given no stored username
    // Then none is returned
    expect(service.getDiagramUsername()).toBeNull();

    // When the username is recorded
    service.setDiagramUsername('alice');

    // Then it is stored in the Graph Navigator namespace
    expect(localStorage.getItem(DIAGRAM_USERNAME_KEY)).toEqual('alice');
    expect(service.getDiagramUsername()).toEqual('alice');
  });
});
