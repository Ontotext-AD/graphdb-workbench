#!/bin/bash

# This script should be run from the root directory of the project.

# Source the error handling script
. scripts/error-handling.sh

test_package() {
    local package=$1
    local description
    description=$(echo "$package" | sed 's/\// -- /g')

    echo ''
    echo "########################   Testing -- ${description} --   ###########################"
    echo ''

    npm run test --prefix "packages/${package}"

    handle_error "Testing ${description}"
}

# Test packages
#test_package "legacy-workbench"
test_package "workbench"
test_package "api"
test_package "shared-components"
test_package "root-config"

echo ''
echo '########################   Testing -- scripts --   ###########################'
echo ''

node --test 'scripts/**/*.test.js'

handle_error "Testing scripts"

echo ''
echo '########################   All packages tested successfully!   ###########################'
echo ''
