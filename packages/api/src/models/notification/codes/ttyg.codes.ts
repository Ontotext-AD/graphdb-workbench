import {NotificationTopic} from '../notification-topic';
import {notificationCode, registerNotificationCodes} from '../notification-code';

/**
 * Notification codes of the ttyg topic.
 */
export const TtygCodes = registerNotificationCodes({
  AGENT_SAVED: notificationCode(NotificationTopic.TTYG, 'agent-saved'),
  AGENT_SAVE_FAILED: notificationCode(NotificationTopic.TTYG, 'agent-save-failed'),
  AGENT_DELETE_FAILED: notificationCode(NotificationTopic.TTYG, 'agent-delete-failed'),
  AGENTS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'agents-load-failed'),
  LLM_API_KEY_MISSING: notificationCode(NotificationTopic.TTYG, 'llm-api-key-missing'),
  AGENT_DEFAULTS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'agent-defaults-load-failed'),
  AGENT_SETTINGS_EXPLAIN_FAILED: notificationCode(NotificationTopic.TTYG, 'agent-settings-explain-failed'),
  AUTOCOMPLETE_STATUS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'autocomplete-status-load-failed'),
  SUGGESTIONS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'suggestions-load-failed'),
  REPOSITORY_CONFIG_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'repository-config-load-failed'),
  RETRIEVAL_CONNECTORS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'retrieval-connectors-load-failed'),
  SIMILARITY_INDEXES_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'similarity-indexes-load-failed'),
  CHATS_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'chats-load-failed'),
  CHAT_CREATE_FAILED: notificationCode(NotificationTopic.TTYG, 'chat-create-failed'),
  CHAT_RENAME_FAILED: notificationCode(NotificationTopic.TTYG, 'chat-rename-failed'),
  CHAT_DELETE_FAILED: notificationCode(NotificationTopic.TTYG, 'chat-delete-failed'),
  CHAT_EXPORT_FAILED: notificationCode(NotificationTopic.TTYG, 'chat-export-failed'),
  QUESTION_FAILED: notificationCode(NotificationTopic.TTYG, 'question-failed'),
  ANSWER_EXPLAIN_FAILED: notificationCode(NotificationTopic.TTYG, 'answer-explain-failed'),
  EXTERNAL_URL_LOAD_FAILED: notificationCode(NotificationTopic.TTYG, 'external-url-load-failed'),
});
