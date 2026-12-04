import {
  ServiceProvider,
  AuthorizationService,
  RepositoryService,
  RepositoryContextService,
  RepositoryStorageService,
  RepositoryLocationService,
  RepositoryLocationContextService
} from '@ontotext/workbench-api';
import {LoggerProvider} from '../../services/logger-provider';

const logger = LoggerProvider.logger;

const loadRepositories = (): Promise<void> => {
  return ServiceProvider.get(RepositoryService).getRepositories()
    .then((repositories) => {
      const repositoryContextService = ServiceProvider.get(RepositoryContextService);
      const authorizationService = ServiceProvider.get(AuthorizationService);
      // Initializing the repository context service only with the repositories the user can read, through base or
      // GraphQL rights.
      // TODO: Revisit, when the repository interface is refactored, whether RepositoryService.getRepositories() should
      //  return only the readable repositories, so this filter is not needed here.
      const availableRepositories = repositories.filterAsList((repository) => authorizationService.canReadRepo(repository) || authorizationService.canReadGqlRepo(repository));
      repositoryContextService.updateRepositoryList(availableRepositories);

      // Selecting the repository saved in storage. When it is not in the list, e.g. the user cannot read it, nothing is
      // selected and the saved repository is removed from storage.
      const repositoryReference = ServiceProvider.get(RepositoryStorageService).getRepositoryReference();
      return repositoryContextService.updateSelectedRepository(repositoryContextService.findRepository(repositoryReference));
    })
    .catch((error) => {
      logger.error('Could not load repositories', error);
    });
};

const loadActiveRepositoryLocation = (): Promise<void> => {
  return ServiceProvider.get(RepositoryLocationService).fetchActiveRepositoryLocation()
    .then((repositoryLocation) => {
      if (repositoryLocation) {
        ServiceProvider.get(RepositoryLocationContextService).updateActiveRepositoryLocation(repositoryLocation);
      }
    });
};

export const repositoryBootstrap = [loadRepositories, loadActiveRepositoryLocation];
