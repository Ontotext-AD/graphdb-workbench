import {RepositoryContextService} from '../repository-context.service';
import {Repository, RepositoryList} from '../../../../models/repositories';

describe('RepositoryContextService', () => {
  let repositoryContextService: RepositoryContextService;

  beforeEach(() => {
    repositoryContextService = new RepositoryContextService();
  });

  test('Should call the "onSelectedRepositoryChangedCallBackFunction" when the selected repository changes.', async () => {
    const newRepositories = new RepositoryList([createRepositoryInstance('repo-one-id', 'under the rainbow')]);
    repositoryContextService.updateRepositoryList(newRepositories);
    const onSelectedRepositoryChangedCallBackFunction = jest.fn();
    const newRepository = createRepositoryInstance('repo-one-id', 'under the rainbow');

    // When I register a callback function for selected repository changes,
    repositoryContextService.onSelectedRepositoryChanged(onSelectedRepositoryChangedCallBackFunction);
    // and the selected repository is changed,
    await repositoryContextService.updateSelectedRepository(newRepository);

    // Then I expect the callback function to be called with the passed repository,
    expect(onSelectedRepositoryChangedCallBackFunction).toHaveBeenLastCalledWith(expect.objectContaining(newRepository));
    // but the repository should be a different instance.
    expect(onSelectedRepositoryChangedCallBackFunction.mock.lastCall[0]).not.toBe(newRepository);
  });

  test('Should stop calling the "onSelectedRepositoryChangedCallbackFunction" when unsubscribed from the event.', () => {
    const onSelectedRepositoryChangedCallbackFunction = jest.fn();
    // Given:
    // I have registered the onSelectedRepositoryChangedCallbackFunction as a callback.
    const unsubscribeFunction = repositoryContextService.onSelectedRepositoryChanged(onSelectedRepositoryChangedCallbackFunction);
    // Clear the first callback call when the callback function is registered.
    onSelectedRepositoryChangedCallbackFunction.mockClear();

    // When I unsubscribe the function from the selected repository event,
    unsubscribeFunction();
    // and the selected repository is updated,
    repositoryContextService.updateSelectedRepository(createRepositoryInstance('repo-one'));

    // Then I expect the callback function to not be called.
    expect(onSelectedRepositoryChangedCallbackFunction).toHaveBeenCalledTimes(0);
  });

  test('Should call the "onRepositoriesChangedCallbackFunction" when the repositories change.', () => {
    const onRepositoriesChangedCallbackFunction = jest.fn();
    const newRepositories = new RepositoryList([createRepositoryInstance('repo-one')]);

    // When I register a callback function for repository changes,
    repositoryContextService.onRepositoryListChanged(onRepositoriesChangedCallbackFunction);
    // and the repositories are updated,
    repositoryContextService.updateRepositoryList(newRepositories);

    // Then I expect the callback function to be called with the passed repositories,
    expect(onRepositoriesChangedCallbackFunction).toHaveBeenLastCalledWith(newRepositories);
    // but the repositories should be a different instance.
    expect(onRepositoriesChangedCallbackFunction.mock.lastCall[0]).not.toBe(newRepositories);
  });

  test('Should call the callback function when the selected repository.', async () => {
    const newRepositories = new RepositoryList([createRepositoryInstance('repo-one-id', 'under the rainbow')]);
    repositoryContextService.updateRepositoryList(newRepositories);

    const onSelectedRepositoryIdChangedCallbackFunction = jest.fn();
    const newRepository = createRepositoryInstance('repo-one-id', 'under the rainbow');

    repositoryContextService.onSelectedRepositoryChanged(onSelectedRepositoryIdChangedCallbackFunction);
    await repositoryContextService.updateSelectedRepository(newRepository);

    // First time is on the subscription
    expect(onSelectedRepositoryIdChangedCallbackFunction).toHaveBeenCalledTimes(2);
    expect(onSelectedRepositoryIdChangedCallbackFunction).toHaveBeenLastCalledWith(expect.objectContaining(newRepository));
  });

  test('Should update the selected repository if provided.', async () => {
    const updateContextPropertySpy = jest.spyOn(repositoryContextService, 'updateContextProperty');
    const newRepositories = new RepositoryList([createRepositoryInstance('repo-one-id', 'under the rainbow')]);
    repositoryContextService.updateRepositoryList(newRepositories);
    const updatedRepository = createRepositoryInstance('repo-one-id', 'under the rainbow');

    await repositoryContextService.updateSelectedRepository(updatedRepository);

    expect(updateContextPropertySpy).toHaveBeenCalledWith(repositoryContextService.SELECTED_REPOSITORY, expect.objectContaining(updatedRepository));
  });

  test('Should update the selected repository, by clearing it from storage if undefined is provided.', async () => {
    const updateContextPropertySpy = jest.spyOn(repositoryContextService, 'updateContextProperty');

    await repositoryContextService.updateSelectedRepository();

    expect(updateContextPropertySpy).toHaveBeenCalledWith(repositoryContextService.SELECTED_REPOSITORY, undefined);
  });

  describe('updateSelectedRepository with before-change validators', () => {
    test('Should not validate, but update, when the same repository is selected again.', async () => {
      // Given a selected repository and a registered before-change validator
      const repository = createRepositoryInstance('repo-one');
      repositoryContextService.updateRepositoryList(new RepositoryList([repository]));
      await repositoryContextService.updateSelectedRepository(repository);
      const validator = jest.fn().mockResolvedValue(false);
      const callback = jest.fn();
      repositoryContextService.onSelectedRepositoryChanged(callback, validator);
      callback.mockClear();

      // When the same repository is selected again with a changed state, as after a sign in
      const reloadedRepository = new Repository({id: 'repo-one', location: 'http://example.com:7300', writable: false} as Repository);
      repositoryContextService.updateRepositoryList(new RepositoryList([reloadedRepository]));
      await repositoryContextService.updateSelectedRepository(reloadedRepository);

      // Then the validator is not called, and the subscribers get the updated repository
      expect(validator).not.toHaveBeenCalled();
      expect(callback).toHaveBeenLastCalledWith(expect.objectContaining({id: 'repo-one', writable: false}));
    });

    test('Should validate when a repository with the same ID at another location is selected.', async () => {
      // Given a selected repository and a repository with the same ID at another location
      const repository = createRepositoryInstance('repo-one');
      const remoteRepository = createRepositoryInstance('repo-one', 'http://remote.com:7300');
      repositoryContextService.updateRepositoryList(new RepositoryList([repository, remoteRepository]));
      await repositoryContextService.updateSelectedRepository(repository);
      const validator = jest.fn().mockResolvedValue(false);
      repositoryContextService.onSelectedRepositoryChanged(jest.fn(), validator);

      // When the repository at the other location is selected
      await repositoryContextService.updateSelectedRepository(remoteRepository);

      // Then the validator is called, and its rejection keeps the selected repository
      expect(validator).toHaveBeenCalledTimes(1);
      expect(repositoryContextService.getSelectedRepository()?.location).toBe('http://example.com:7300');
    });
  });

  describe('repositoryExists', () => {
    test('Should return true when repository exists in the repository list.', () => {
      // Given a repository list with a specific repository
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if the repository exists
      const exists = repositoryContextService.repositoryExists(repository.toRepositoryReference());

      // Then it should return true
      expect(exists).toBe(true);
    });

    test('Should return false when repository does not exist in the repository list.', () => {
      // Given a repository list with one repository
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a different repository exists
      const nonExistentRepo = createRepositoryInstance('repo-two', 'http://example.com:7300');
      const exists = repositoryContextService.repositoryExists(nonExistentRepo.toRepositoryReference());

      // Then it should return false
      expect(exists).toBe(false);
    });

    test('Should return false when repository list is empty.', () => {
      // Given an empty repository list
      const repositories = new RepositoryList([]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository exists
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const exists = repositoryContextService.repositoryExists(repository.toRepositoryReference());

      // Then it should return false
      expect(exists).toBe(false);
    });

    test('Should return false when repository has different location.', () => {
      // Given a repository list with a repository at a specific location
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if the same repository ID exists at a different location
      const sameIdDifferentLocation = createRepositoryInstance('repo-one', 'http://different.com:7300');
      const exists = repositoryContextService.repositoryExists(sameIdDifferentLocation.toRepositoryReference());

      // Then it should return false
      expect(exists).toBe(false);
    });

    test('Should return true when repository exists among multiple repositories.', () => {
      // Given a repository list with multiple repositories
      const repo1 = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repo2 = createRepositoryInstance('repo-two', 'http://example.com:7300');
      const repo3 = createRepositoryInstance('repo-three', 'http://example.com:7300');
      const repositories = new RepositoryList([repo1, repo2, repo3]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if the second repository exists
      const exists = repositoryContextService.repositoryExists(repo2.toRepositoryReference());

      // Then it should return true
      expect(exists).toBe(true);
    });

    test('Should return true when checking repository with matching id and location.', () => {
      // Given a repository list
      const repository = createRepositoryInstance('my-repo', 'http://localhost:7200');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking with a reference that has the same id and location
      const repositoryReference = repository.toRepositoryReference();
      const exists = repositoryContextService.repositoryExists(repositoryReference);

      // Then it should return true
      expect(exists).toBe(true);
    });

    test('Should return true when ignoringLocation is true and repository ID matches but location differs.', () => {
      // Given a repository list with a repository at a specific location
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository with the same ID but different location exists with ignoringLocation = true
      const sameIdDifferentLocation = createRepositoryInstance('repo-one', 'http://different.com:7300');
      const exists = repositoryContextService.repositoryExists(sameIdDifferentLocation.toRepositoryReference(), true);

      // Then it should return true
      expect(exists).toBe(true);
    });

    test('Should return false when ignoringLocation is false and repository ID matches but location differs.', () => {
      // Given a repository list with a repository at a specific location
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository with the same ID but different location exists with ignoringLocation = false
      const sameIdDifferentLocation = createRepositoryInstance('repo-one', 'http://different.com:7300');
      const exists = repositoryContextService.repositoryExists(sameIdDifferentLocation.toRepositoryReference(), false);

      // Then it should return false
      expect(exists).toBe(false);
    });

    test('Should return true when ignoringLocation is true and repository exists among multiple repositories at different locations.', () => {
      // Given a repository list with repositories at different locations
      const repo1 = createRepositoryInstance('repo-one', 'http://location-a.com:7300');
      const repo2 = createRepositoryInstance('repo-two', 'http://location-b.com:7300');
      const repo3 = createRepositoryInstance('repo-three', 'http://location-c.com:7300');
      const repositories = new RepositoryList([repo1, repo2, repo3]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository with matching ID but different location exists with ignoringLocation = true
      const sameIdDifferentLocation = createRepositoryInstance('repo-two', 'http://different-location.com:7300');
      const exists = repositoryContextService.repositoryExists(sameIdDifferentLocation.toRepositoryReference(), true);

      // Then it should return true
      expect(exists).toBe(true);
    });

    test('Should return false when ignoringLocation is true but repository ID does not exist.', () => {
      // Given a repository list with repositories
      const repo1 = createRepositoryInstance('repo-one', 'http://location-a.com:7300');
      const repo2 = createRepositoryInstance('repo-two', 'http://location-b.com:7300');
      const repositories = new RepositoryList([repo1, repo2]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository with non-existent ID exists with ignoringLocation = true
      const nonExistentRepo = createRepositoryInstance('repo-three', 'http://location-a.com:7300');
      const exists = repositoryContextService.repositoryExists(nonExistentRepo.toRepositoryReference(), true);

      // Then it should return false
      expect(exists).toBe(false);
    });

    test('Should use ignoringLocation = false as default when parameter is not provided.', () => {
      // Given a repository list with a repository at a specific location
      const repository = createRepositoryInstance('repo-one', 'http://example.com:7300');
      const repositories = new RepositoryList([repository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When checking if a repository with same ID but different location exists without providing ignoringLocation parameter
      const sameIdDifferentLocation = createRepositoryInstance('repo-one', 'http://different.com:7300');
      const exists = repositoryContextService.repositoryExists(sameIdDifferentLocation.toRepositoryReference());

      // Then it should return false (default behavior is to consider location)
      expect(exists).toBe(false);
    });
  });

  describe('isActiveRepoOntopType', () => {
    test('Should return false when no repository is selected.', () => {
      // Given no selected repository
      // When checking if the active repository is of Ontop type
      const result = repositoryContextService.isActiveRepoOntopType();

      // Then it should return false
      expect(result).toBe(false);
    });

    test('Should return true when the selected repository is of Ontop type.', async () => {
      // Given a repository list containing an Ontop repository
      const ontopRepository = new Repository({id: 'ontop-repo', location: 'http://example.com:7300', sesameType: 'graphdb:OntopRepository'});
      const repositories = new RepositoryList([ontopRepository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When the Ontop repository is selected
      await repositoryContextService.updateSelectedRepository(ontopRepository);

      // Then isActiveRepoOntopType should return true
      expect(repositoryContextService.isActiveRepoOntopType()).toBe(true);
    });

    test('Should return false when the selected repository is not of Ontop type.', async () => {
      // Given a repository list containing a non-Ontop repository
      const regularRepository = new Repository({id: 'regular-repo', location: 'http://example.com:7300', sesameType: 'graphdb:FreeSailRepository'});
      const repositories = new RepositoryList([regularRepository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When the non-Ontop repository is selected
      await repositoryContextService.updateSelectedRepository(regularRepository);

      // Then isActiveRepoOntopType should return false
      expect(repositoryContextService.isActiveRepoOntopType()).toBe(false);
    });

    test('Should return false when the selected repository is of FedX type.', async () => {
      // Given a repository list containing a FedX repository
      const fedxRepository = new Repository({id: 'fedx-repo', location: 'http://example.com:7300', sesameType: 'graphdb:FedXRepository'});
      const repositories = new RepositoryList([fedxRepository]);
      repositoryContextService.updateRepositoryList(repositories);

      // When the FedX repository is selected
      await repositoryContextService.updateSelectedRepository(fedxRepository);

      // Then isActiveRepoOntopType should return false
      expect(repositoryContextService.isActiveRepoOntopType()).toBe(false);
    });

    test('Should return false after the selected repository is cleared.', async () => {
      // Given an Ontop repository that was previously selected
      const ontopRepository = new Repository({id: 'ontop-repo', location: 'http://example.com:7300', sesameType: 'graphdb:OntopRepository'});
      const repositories = new RepositoryList([ontopRepository]);
      repositoryContextService.updateRepositoryList(repositories);
      await repositoryContextService.updateSelectedRepository(ontopRepository);
      expect(repositoryContextService.isActiveRepoOntopType()).toBe(true);

      // When the selected repository is cleared
      await repositoryContextService.updateSelectedRepository(undefined);

      // Then isActiveRepoOntopType should return false
      expect(repositoryContextService.isActiveRepoOntopType()).toBe(false);
    });
  });

  describe('deserializeRepository', () => {
    // deserializeRepository is a private method and is tested indirectly through deserializeProperty(), which delegates to it.
    beforeEach(() => {
      const repositories = new RepositoryList([
        new Repository({id: 'remote-repo', location: 'http://example.com:7300', sesameType: 'graphdb:OntopRepository', local: false}),
        new Repository({id: 'local-repo', location: '', sesameType: 'graphdb:SailRepository', local: true})
      ]);
      repositoryContextService.updateRepositoryList(repositories);
    });

    test('should return undefined when trying to deserialize a repository from an empty string', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize an empty string
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '');
      // THEN: I expect the deserialized repository to be undefined.
      expect(deserializedRepository).toBeUndefined();
    });

    test('should return undefined when trying to deserialize a repository from an invalid JSON string', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize an invalid JSON string
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', 'wrongJsonString');
      // THEN: I expect the deserialized repository to be undefined.
      expect(deserializedRepository).toBeUndefined();
    });

    test('should return undefined when trying to deserialize a repository with a non-existent repository id', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize a non-existent repository
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '{"id": "non-existent-repo", "location": ""}');
      // THEN: I expect the deserialized repository to be undefined.
      expect(deserializedRepository).toBeUndefined();
    });

    test('should return undefined when trying to deserialize a remote repository without a location', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize a remote repository without a location
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '{"id": "remote-repo", "location": ""}');
      // THEN: I expect the deserialized repository to be undefined.
      expect(deserializedRepository).toBeUndefined();
    });

    test('should return undefined when trying to deserialize a local repository with a location', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize a local repository with a location
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '{"id": "local-repo", "location": "http://example.com:7300"}');
      // THEN: I expect the deserialized repository to be undefined.
      expect(deserializedRepository).toBeUndefined();
    });

    test('should return a repository when trying to deserialize a remote repository', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize a remote repository
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '{"id": "remote-repo", "location": "http://example.com:7300"}') as Repository;
      // THEN: I expect the deserialized repository to be a populated repository instance.
      expect(deserializedRepository).toBeInstanceOf(Repository);
      expect(deserializedRepository.local).toBe(false);
      expect(deserializedRepository.sesameType).toBe('graphdb:OntopRepository');
    });

    test('should return a repository when trying to deserialize a local repository', () => {
      // GIVEN: A repository context service containing available repositories

      // WHEN: I try to deserialize a local repository
      const deserializedRepository = repositoryContextService.deserializeProperty('selectedRepository', '{"id": "local-repo", "location": ""}') as Repository;
      // THEN: I expect the deserialized repository to be a populated repository instance.
      expect(deserializedRepository).toBeInstanceOf(Repository);
      expect(deserializedRepository.local).toBe(true);
      expect(deserializedRepository.sesameType).toBe('graphdb:SailRepository');
    });
  });
});

function createRepositoryInstance(id: string, location = 'http://example.com:7300') {
  return new Repository({id, location} as Repository);
}
