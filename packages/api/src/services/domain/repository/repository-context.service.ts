import {ContextService} from '../../context';
import {isSameRepository, Repository, RepositoryList, RepositoryReference} from '../../../models/repositories';
import {ValueChangeCallback} from '../../../models/context/value-change-callback';
import {DeriveContextServiceContract} from '../../../models/context/update-context-method';
import {service} from '../../../providers';
import {RepositoryStorageService} from './repository-storage.service';
import {BeforeChangeValidationPromise} from '../../../models/context/before-change-validation-promise';
import {LifecycleHooks} from '../../../providers/service/lifecycle-hooks';
import {LoggerProvider} from '../../logging/logger-provider';

type RepositoryContextFields = {
  readonly REPOSITORY_LIST: string;
  readonly SELECTED_REPOSITORY: string;
}

type RepositoryContextFieldParams = {
  readonly REPOSITORY_LIST: RepositoryList;
  readonly SELECTED_REPOSITORY: RepositoryReference;
};

/**
 * The RepositoryContextService class manages the application's repository context.
 */
export class RepositoryContextService extends ContextService<RepositoryContextFields> implements DeriveContextServiceContract<RepositoryContextFields, RepositoryContextFieldParams>, LifecycleHooks {
  readonly SELECTED_REPOSITORY = 'selectedRepository';
  readonly REPOSITORY_LIST = 'repositoryList';
  private readonly logger = LoggerProvider.logger;

  /**
   * Updates the selected repository and notifies subscribers about the change.
   *
   * When the same repository (same ID and location) is selected again, e.g. when the repositories are loaded again
   * after a sign in, the before-change validators are skipped, since the selection does not change. The repository is
   * still updated, so subscribers get its new state, e.g. the rights of the signed in user.
   *
   * @param [repositoryReference] - The new repository to set as selected. Optional.
   */
  updateSelectedRepository(repositoryReference?: RepositoryReference): Promise<void> {
    const storageService = service(RepositoryStorageService);
    const selectedRepository = this.findRepository(repositoryReference);
    const canChangePromise = this.isSelectedAgain(selectedRepository)
      ? Promise.resolve(true)
      : this.validatePropertyChange(this.SELECTED_REPOSITORY, selectedRepository);
    return canChangePromise
      .then((canChange) => {
        if (canChange) {
          if (selectedRepository) {
            storageService.setRepositoryReference(selectedRepository.toRepositoryReference());
          } else if (!repositoryReference) {
            storageService.removeRepositoryReference();
          }
          this.updateContextProperty(this.SELECTED_REPOSITORY, selectedRepository);
        }
      });
  }

  /**
   * Retrieves the currently selected repository.
   */
  getSelectedRepository(): Repository | undefined {
    return this.getContextPropertyValue(this.SELECTED_REPOSITORY);
  }

  /**
   * Registers the <code>callbackFunction</code> to be called whenever the selected repository changes.
   *
   * @param callbackFunction - The function to call when the selected repository changes.
   * @param beforeChangeValidationPromise - Optional. A promise that will be resolved before
   *        the repository change is applied. This can be used to validate or prepare for the
   *        repository change. If the promise is resolved with false or rejects, the repository change will be canceled.
   * @returns A function to unsubscribe from updates.
   */
  onSelectedRepositoryChanged(callbackFunction: ValueChangeCallback<Repository | undefined>, beforeChangeValidationPromise?: BeforeChangeValidationPromise<Repository | undefined>): () => void {
    return this.subscribe(this.SELECTED_REPOSITORY, callbackFunction, beforeChangeValidationPromise);
  }

  /**
   * Updates the list with repositories and notifies subscribers about the change.
   *
   * @param repositories - The new list with repositories.
   */
  updateRepositoryList(repositories: RepositoryList): void {
    return this.updateContextProperty(this.REPOSITORY_LIST, repositories);
  }

  /**
   * Retrieves the list of repositories from the current context.
   *
   * @returns {RepositoryList} The list of repositories. Returns an empty RepositoryList if none is found.
   */
  getRepositoryList(): RepositoryList {
    return this.getContextPropertyValue(this.REPOSITORY_LIST) || new RepositoryList([]);
  }

  /**
   *
   * Registers the <code>callbackFunction</code> to be called whenever the repository list changes.
   *
   * @param callbackFunction - The function to call when the repository list changes.
   * @returns A function to unsubscribe from updates.
   */
  onRepositoryListChanged(callbackFunction: ValueChangeCallback<RepositoryList | undefined>): () => void {
    return this.subscribe(this.REPOSITORY_LIST, callbackFunction);
  }

  protected override getDeserializedContext() {
    return {
      [this.SELECTED_REPOSITORY]: this.deserializeRepository
    };
  }

  /**
   * Whether the repository is the selected one: the same ID and location.
   *
   * @param [repository] - The repository to check.
   * @returns `true` when the repository is already selected.
   */
  private isSelectedAgain(repository?: Repository): boolean {
    return !!repository && isSameRepository(repository.toRepositoryReference(), this.getSelectedRepository()?.toRepositoryReference());
  }

  /**
   * Deserializes a repository from the given string value. The value is expected to be a JSON string representing a RepositoryReference.
   *
   * This method is used to deserialize objects stored in localStorage.
   *
   * @param repository - The value retrieved from localStorage.
   * @returns The repository from the repository list if found, otherwise `undefined`.
   */
  private readonly deserializeRepository = (repository: string): Repository | undefined => {
    try {
      return this.findRepository(JSON.parse(repository));
    } catch (error) {
      this.logger.error(`Failed to deserialize repository from: "${repository}"`, error);
      return undefined;
    }
  };

  /**
   * Finds and returns a repository matching the given repository reference.
   *
   * @param {RepositoryReference} repositoryReference - The reference containing `id` and `location` to identify the repository.
   * @param ignoringLocation - If true, the location will be ignored when searching for the repository. Defaults to false.
   * @returns {Repository | undefined} The matching repository if found; otherwise, undefined.
   */
  findRepository(repositoryReference?: RepositoryReference, ignoringLocation = false): Repository | undefined {
    if (!repositoryReference) {
      return undefined;
    }
    return this.getRepositoryList().findRepository(repositoryReference.id, repositoryReference.location, ignoringLocation);
  }

  /**
   * Checks if a repository exists in the current repository list based on the provided reference.
   * @param repositoryReference - The reference of the repository to check.
   * @param ignoringLocation - If true, the location will be ignored when checking for repository existence. Defaults to false.
   * @returns True if the repository exists; otherwise, false.
   */
  repositoryExists(repositoryReference: RepositoryReference, ignoringLocation = false): boolean {
    return this.findRepository(repositoryReference, ignoringLocation) !== undefined;
  }

  /**
   * Checks if the currently active repository is of type Ontop.
   * @returns True if the active repository is of type Ontop, false otherwise.
   */
  isActiveRepoOntopType() {
    return this.getSelectedRepository()?.isOntop() ?? false;
  }
}
