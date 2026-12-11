import 'angular/rest/plugins.rest.service';
import {service, LicenseContextService} from '@ontotext/workbench-api';

const modules = [
    'graphdb.framework.rest.plugins.service',
];

angular
    .module('graphdb.framework.plugins.controllers', modules)
    .controller('PluginsCtrl', PluginsCtrl);

PluginsCtrl.$inject = ['$scope', '$interval', 'toastr', '$repositories', '$timeout', 'PluginsRestService', '$translate'];

function PluginsCtrl($scope, $interval, toastr, $repositories, $timeout, PluginsRestService, $translate) {
    // =========================
    // Private variables
    // =========================
    const licenseContextService = service(LicenseContextService);
    let timer;

    // Whether a repository is selected. It is updated when the repository changes, not checked on every digest.
    $scope.hasActiveRepository = false;

    const init = function() {
        $scope.clear();
        $scope.hasActiveRepository = !!$repositories.getActiveRepository();
        if (!licenseContextService.getLicenseSnapshot().valid ||
            !$repositories.getActiveRepository() ||
            $repositories.isActiveRepoOntopType() ||
            $repositories.isActiveRepoFedXType()) {
            return;
        }
        getPlugins();
    };

    $scope.clear = function() {
        // An object, so that the ng-model in the child scope of the ng-if in the template changes it here.
        $scope.pluginsFilter = {query: ''};
        $scope.plugins = [];
        $scope.displayedPlugins = [];
        $scope.noPluginsMatch = false;
    };

    const getPlugins = function() {
        initPlugins();
        timer = $interval(function() {
            initPlugins();
        }, 5000);
    };

    const initPlugins = function() {
        PluginsRestService.getPlugins($scope.getActiveRepository())
            .success(function(data) {
                $scope.plugins = $scope.buildPluginsArray(data.results.bindings);
            }).error(function(data) {
            toastr.error(getError(data));
        }).finally(function() {
            $scope.filterResults();
            $scope.setLoader(false);
        });
    };

    $scope.buildPluginsArray = function(plugins) {
        return plugins.map((plugin) => {
            const enabled = plugin.o.value === 'true';
            return {
                name: plugin.s.value,
                enabled: enabled,
                statusLabel: enabled ? 'common.on.btn' : 'common.off.btn',
                statusClass: enabled ? 'tag-primary' : 'tag-default',
                toggleAction: enabled ? 'deactivate' : 'activate',
            };
        }).filter(function(plugin) {
            return plugin.name !== 'plugincontrol' && plugin.name !== 'literals-index';
        }).sort(function(a, b) {
            const textA = a.name.toLowerCase();
            const textB = b.name.toLowerCase();
            return (textA < textB) ? -1 : (textA > textB) ? 1 : 0;
        });
    };

    $scope.filterResults = function() {
        const query = $scope.pluginsFilter.query.toLowerCase();
        const matchedPlugins = $scope.plugins.filter((plugin) => plugin.name.toLowerCase().includes(query));
        $scope.noPluginsMatch = matchedPlugins.length === 0;
        if (displayedPluginsChanged(matchedPlugins)) {
            $scope.displayedPlugins = matchedPlugins;
        }
    };

    /**
     * Checks if displayed plugins in the view are different than <code>plugins</code>.
     * @param {*} plugins - plugins to be checked.
     * @return {boolean} returns true if <code>plugins</code> are different from those which are shown in the view.
     */
    const displayedPluginsChanged = function(plugins) {
        if (!$scope.displayedPlugins || $scope.displayedPlugins.length !== plugins.length) {
            return true;
        }

        for (const plugin in plugins) {
            if (!$scope.displayedPlugins.find((element) => angular.equals(element, plugins[plugin]))) {
                return true;
            }
        }

        return false;
    };

    $scope.setLoader = function(loader, message) {
        $timeout.cancel($scope.loaderTimeout);
        if (loader) {
            $scope.loaderTimeout = $timeout(function() {
                $scope.loader = loader;
                $scope.loaderMessage = message;
            }, 300);
        } else {
            $scope.loader = false;
        }
    };

    // this is used when repository is changed from the upper menu to refresh the plugins for it.
    $scope.$on('repositoryIsSet', function() {
        cancelTimer();
        init();
    });

    $scope.$on('$destroy', function() {
        cancelTimer();
    });

    function cancelTimer() {
        if (timer) {
            $interval.cancel(timer);
        }
    }

    $scope.togglePlugin = function(pluginName, enabled) {
        const repoId = $scope.getActiveRepository();
        const message = enabled ? $translate.instant('deactivating.plugin', {pluginName: pluginName}) : $translate.instant('activating.plugin', {pluginName: pluginName});
        $scope.setLoader(true, message);
        PluginsRestService.togglePlugin(repoId, enabled, pluginName)
            .error(function(data) {
            toastr.error(getError(data));
        }).finally(function() {
            initPlugins();
            $scope.setLoader(false);
        });
    };

    $scope.getLoaderMessage = function() {
        return $scope.loaderMessage || $translate.instant('common.loading');
    };

    $scope.onSearchTermChanged = function() {
        $scope.filterResults();
    };

    init();
}
