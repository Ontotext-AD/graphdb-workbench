/* eslint-disable no-unused-vars */
const TRANSLATIONS = {
  notifications: {
    repositories: {
      'test-message': 'This is a notification message',
      'test-markup': '<b>Repository</b> {{repositoryId}} failed.<br>Try again.',
      'test-link': 'Autocomplete is off. Go to Setup -> Autocomplete.'
    }
  }
};

const raiseNotification = (notification) => {
  addTranslations('en', TRANSLATIONS).then(() => addNotification(notification));
};

const addNotificationMessage = (type) => {
  raiseNotification({type, topic: 'repositories', code: 'test-message'});
};

const addMarkupNotification = () => {
  raiseNotification({
    type: 'error',
    topic: 'repositories',
    code: 'test-markup',
    parameters: {repositoryId: '<img src="x" onerror="window.injected = true">'},
    details: {error: 'Server error text'}
  });
};

const addMissingTextNotification = () => {
  raiseNotification({type: 'error', topic: 'repositories', code: 'missing-text'});
};

const addLinkNotification = () => {
  raiseNotification({type: 'warning', topic: 'repositories', code: 'test-link', link: 'autocomplete'});
};
