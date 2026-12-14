// PROTOTYPE (GDB-15995), throwaway: the separate restrictions view. Do not merge.
import {Component, computed, DestroyRef, inject, signal} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {toSignal} from '@angular/core/rxjs-interop';
import {map} from 'rxjs';
import {TranslocoPipe} from '@jsverse/transloco';
import {Button} from 'primeng/button';
import {RestrictionContextService, service} from '@ontotext/workbench-api';
import {PageRestrictionsComponent} from '../../components/page-restrictions/page-restrictions.component';
import {FROM_QUERY_PARAM, getRouteDataForUrl} from './restriction-view-prototype';

@Component({
  selector: 'app-restriction-view-prototype-page',
  imports: [TranslocoPipe, Button, PageRestrictionsComponent],
  template: `
    <div class="restriction-view">
      <p class="prototype-note">PROTOTYPE (GDB-15995): separate restrictions view, URL: /page-restricted</p>
      @if (title(); as title) {
        <h1>{{ title | transloco }}</h1>
      }
      @if (isViewRestricted()) {
        <app-page-restrictions [title]="title()"></app-page-restrictions>
      } @else {
        <p>The page is available now.</p>
        <p-button [label]="'Open ' + ((title() ?? '') | transloco)" (onClick)="openPage()"></p-button>
      }
    </div>
  `,
  styles: `
    .restriction-view {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .prototype-note {
      color: var(--gw-color-text-secondary, gray);
      font-style: italic;
    }
  `
})
export class RestrictionViewPrototypePageComponent {
  private readonly router = inject(Router);
  private readonly restrictionContextService = service(RestrictionContextService);

  /** The URL of the restricted page this view is for. */
  readonly from = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get(FROM_QUERY_PARAM))));
  readonly title = computed(() => getRouteDataForUrl(this.router, this.from())?.title);
  readonly isViewRestricted = signal(this.restrictionContextService.isViewRestricted());

  constructor() {
    const unsubscribe = this.restrictionContextService.onIsViewRestrictedChanged((isViewRestricted) => this.isViewRestricted.set(isViewRestricted));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  openPage(): void {
    const from = this.from();
    if (from) {
      void this.router.navigateByUrl(from);
    }
  }
}
