import {ComponentFixture, TestBed} from '@angular/core/testing';
import {
  License,
  LicenseContextService,
  Repository,
  RepositoryContextService,
  RepositoryList,
  RepositoryType,
  SecurityContextService,
  service,
} from '@ontotext/workbench-api';

import {RepositoryPickerListComponent} from './repository-picker-list.component';
import {provideTranslocoForTesting} from '../../../testing-utils/transloco-utils';
import {createAuthenticatedUser, createSecurityConfig, resetWorkbenchContexts} from '../../../testing-utils/workbench-context-testing-utils';
import {PAGE_LAYOUT_RESTRICTIONS_SELECTORS} from '../../../testing-utils/page-restrictions/selectors';

const STATE_FILTER_SELECTOR = '.filter-state [role="combobox"]';

describe('RepositoryPickerListComponent', () => {
  let fixture: ComponentFixture<RepositoryPickerListComponent>;
  let picker: HTMLElement;
  const repositoryContextService = service(RepositoryContextService);
  const securityContextService = service(SecurityContextService);
  const licenseContextService = service(LicenseContextService);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepositoryPickerListComponent, provideTranslocoForTesting()],
    }).compileComponents();
  });

  afterEach(async () => {
    await resetWorkbenchContexts();
  });

  const render = () => {
    fixture = TestBed.createComponent(RepositoryPickerListComponent);
    fixture.detectChanges();
    picker = fixture.nativeElement;
  };

  const rerender = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const givenSecuredUser = (username: string, authorities: string[]) => {
    securityContextService.updateSecurityConfig(createSecurityConfig(true));
    securityContextService.updateAuthenticatedUser(createAuthenticatedUser(username, authorities));
  };

  const getCreateRepositoryButton = () => picker.querySelector(PAGE_LAYOUT_RESTRICTIONS_SELECTORS.createRepositoryButton);

  it('should name the state filter for assistive technologies', () => {
    // GIVEN: there is a repository to pick
    repositoryContextService.updateRepositoryList(new RepositoryList([new Repository({id: 'repo-a', title: 'repo-a'})]));

    // WHEN: rendering the picker with its default filters
    render();

    // THEN: the state filter has an accessible name
    expect(picker.querySelector(STATE_FILTER_SELECTOR)?.getAttribute('aria-label')).toBe('Filter by state');
  });

  it('should mark only FedX repositories as deprecated', () => {
    // GIVEN: there is a FedX and a GraphDB repository to pick
    repositoryContextService.updateRepositoryList(new RepositoryList([
      new Repository({id: 'fedx-repo', type: RepositoryType.FEDX, sesameType: 'graphdb:FedXRepository'}),
      new Repository({id: 'graphdb-repo', type: RepositoryType.GRAPH_DB}),
    ]));

    // WHEN: rendering the picker
    render();

    // THEN: only the FedX repository has the deprecated tag
    const deprecatedTags = Array.from(picker.querySelectorAll('[data-test="repository-picker-fedx-deprecated-tag"]'));
    expect(deprecatedTags.map((tag) => tag.closest('[data-test="repository-picker-row"]')
      ?.querySelector('[data-test="repository-picker-repository-id"]')?.textContent?.trim())).toEqual(['fedx-repo']);
  });

  describe('when the user or the license changes while the picker is shown', () => {
    it('should hide the create repository button when the user can no longer manage repositories', async () => {
      // GIVEN: a valid license and a repository manager, who is offered to create a repository
      licenseContextService.updateGraphdbLicense(new License({valid: true}));
      givenSecuredUser('manager', ['ROLE_REPO_MANAGER']);
      render();
      expect(getCreateRepositoryButton()).not.toBeNull();

      // WHEN: another user, who cannot manage repositories, takes over, e.g. after a logout with free access
      securityContextService.updateAuthenticatedUser(createAuthenticatedUser('reader', ['READ_REPO_repo-a']));
      await rerender();

      // THEN: the create repository button is no longer offered
      expect(getCreateRepositoryButton()).toBeNull();
    });

    it('should show the create repository button when the license becomes valid', async () => {
      // GIVEN: a repository manager with an invalid license, who is not offered to create a repository
      licenseContextService.updateGraphdbLicense(new License({valid: false}));
      givenSecuredUser('manager', ['ROLE_REPO_MANAGER']);
      render();
      expect(getCreateRepositoryButton()).toBeNull();

      // WHEN: the license becomes valid
      licenseContextService.updateGraphdbLicense(new License({valid: true}));
      await rerender();

      // THEN: the create repository button is offered
      expect(getCreateRepositoryButton()).not.toBeNull();
    });
  });
});
