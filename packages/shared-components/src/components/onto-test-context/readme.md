# onto-test-context



<!-- Auto Generated Below -->


## Overview

A component for managing test context in the application. Used only for testing

## Methods

### `addNotification(data: TestNotification) => Promise<void>`

Raises a notification.

#### Parameters

| Name   | Type               | Description                                                                    |
| ------ | ------------------ | ------------------------------------------------------------------------------ |
| `data` | `TestNotification` | - The severity, topic, code, parameters, details and link of the notification. |

#### Returns

Type: `Promise<void>`



### `addToastr(toast: ToastMessage) => Promise<void>`

Opens a toast

#### Parameters

| Name    | Type           | Description       |
| ------- | -------------- | ----------------- |
| `toast` | `ToastMessage` | the toast to open |

#### Returns

Type: `Promise<void>`



### `addTranslations(language: string, translations: TranslationBundle) => Promise<void>`

Adds translations to the bundle of a language and applies the bundle.

#### Parameters

| Name           | Type                                                                | Description                                 |
| -------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| `language`     | `string`                                                            | - The language code, such as `en`.          |
| `translations` | `{ [key: string]: string \| TranslationBundle; language: string; }` | - The translations, merged into the bundle. |

#### Returns

Type: `Promise<void>`



### `changeLanguage(language: string) => Promise<void>`

Changes the application's language by updating the language bundle.

This method uses the LanguageContextService to update the language bundle
based on the provided language code. It retrieves the corresponding bundle
from the predefined bundles object and updates the context.

#### Parameters

| Name       | Type     | Description                                                                                                     |
| ---------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| `language` | `string` | - The language code (e.g., 'en' for English, 'fr' for French)   representing the desired language to switch to. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the language update is complete.

### `emitNavigateEndEvent(oldUrl: string, newUrl: string) => Promise<void>`

Emits {@see NavigationEnd} event with <code>oldUrl</code> and <code>newUrl</code>.

#### Parameters

| Name     | Type     | Description                                               |
| -------- | -------- | --------------------------------------------------------- |
| `oldUrl` | `string` | - the value will be used as old url in the event payload. |
| `newUrl` | `string` | - the value will be used as new url in the event payload. |

#### Returns

Type: `Promise<void>`



### `initConfigurationContext(configuration: Configuration) => Promise<void>`

Initializes the application configuration context.

This method uses the ConfigurationContextService to update the application
configuration and returns a resolved Promise once the operation is complete.

#### Parameters

| Name            | Type            | Description                               |
| --------------- | --------------- | ----------------------------------------- |
| `configuration` | `Configuration` | - The new Configuration object to be set. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the configuration update is complete.

### `loadRepositories() => Promise<void>`

Loads the repositories in the application.

#### Returns

Type: `Promise<void>`



### `login(username: string, password: string) => Promise<void>`

Logs in a user with the provided username and password.

This method uses the AuthenticationService to perform the login operation.
It returns a Promise that resolves when the login process is complete.

#### Parameters

| Name       | Type     | Description |
| ---------- | -------- | ----------- |
| `username` | `string` |             |
| `password` | `string` |             |

#### Returns

Type: `Promise<void>`



### `openConfirmCancel(hasDontShowAgain: boolean) => Promise<void>`

Opens the confirm cancel dialog.

#### Parameters

| Name               | Type      | Description                                                    |
| ------------------ | --------- | -------------------------------------------------------------- |
| `hasDontShowAgain` | `boolean` | - Whether to show the "Don't show again" button in the dialog. |

#### Returns

Type: `Promise<void>`



### `setAuthenticatedUser(user: User) => Promise<void>`

Sets the authenticated user in the application context.

#### Parameters

| Name   | Type   | Description                                                                      |
| ------ | ------ | -------------------------------------------------------------------------------- |
| `user` | `User` | - The AuthenticatedUser object containing the user's authentication information. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the authenticated user has been successfully updated

### `setAutocomplete(enabled: boolean) => Promise<void>`

Sets the autocomplete status in the context.

#### Parameters

| Name      | Type      | Description                                  |
| --------- | --------- | -------------------------------------------- |
| `enabled` | `boolean` | whether autocomplete is enabled or disabled. |

#### Returns

Type: `Promise<void>`



### `setSecurityConfig(securityConfig: SecurityConfig) => Promise<void>`

Sets the security configuration in the application context.

#### Parameters

| Name             | Type             | Description                                                                     |
| ---------------- | ---------------- | ------------------------------------------------------------------------------- |
| `securityConfig` | `SecurityConfig` | - The SecurityConfig object containing the new security settings to be applied. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the security configuration has been successfully updated.

### `updateIsLoadingActiveRepositoryLocation(isLoading: boolean) => Promise<void>`

Updates whether the active repository request is in a loading state.

#### Parameters

| Name        | Type      | Description                                                                                                                                                       |
| ----------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isLoading` | `boolean` | - A boolean value indicating whether the repository location is in a loading state.   True indicates request is in progress, false indicates loading is complete. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the loading state update is complete.

### `updateLicense(license: License) => Promise<void>`

Updates the license information in the context.

This method uses the LicenseContextService to update the license
and returns a resolved Promise once the operation is complete.

#### Parameters

| Name      | Type      | Description                         |
| --------- | --------- | ----------------------------------- |
| `license` | `License` | - The new License object to be set. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the license update is complete.

### `updateNamespaces(rawNamespaces: Record<string, string>) => Promise<void>`

Sets the namespace map in the application context.

#### Parameters

| Name            | Type                       | Description                                                                                 |
| --------------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| `rawNamespaces` | `{ [x: string]: string; }` | - The namespace map containing prefix-to-URI mappings to be used throughout the application |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the namespace map has been successfully updated

### `updateProductInfo(productInfo: ProductInfo) => Promise<void>`

Updates the product information in the context.

This method uses the ProductInfoContextService to update the product information
and returns a resolved Promise once the operation is complete.

#### Parameters

| Name          | Type          | Description                             |
| ------------- | ------------- | --------------------------------------- |
| `productInfo` | `ProductInfo` | - The new ProductInfo object to be set. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the product information update is complete.

### `updateSelectedRepository(repositoryReference: RepositoryReference) => Promise<void>`

Updates the selected repository in the application context.

#### Parameters

| Name                  | Type                  | Description                                                             |
| --------------------- | --------------------- | ----------------------------------------------------------------------- |
| `repositoryReference` | `RepositoryReference` | - The RepositoryReference object representing the repository to select. |

#### Returns

Type: `Promise<void>`

A Promise that resolves when the selected repository has been updated.


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
