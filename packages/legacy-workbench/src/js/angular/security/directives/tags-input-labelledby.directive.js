angular
    .module('graphdb.framework.security.directives')
    .directive('tagsInputLabelledby', tagsInputLabelledbyDirective);

/**
 * @ngdoc directive
 * @name tagsInputLabelledby
 * @module app
 * @restrict A
 * @description
 * Names the text field of a `tags-input` with the element whose id is given.
 *
 * Sets `aria-labelledby` on the field, because `ng-tags-input` renders the field itself and has no option for its label.
 *
 * @usage
 * <span id="roles-label">Roles</span>
 * <tags-input tags-input-labelledby="roles-label"></tags-input>
 *
 * @return {Object} Directive definition object with restrict and link properties.
 */
function tagsInputLabelledbyDirective() {
    return {
        restrict: 'A',
        link: function(scope, element, attrs) {
            element.find('input').attr('aria-labelledby', attrs.tagsInputLabelledby);
        },
    };
}
