/**
 * A failed client-side check of the Ontop repository form.
 */
export class OntopRepositoryError extends Error {
    /**
     * Creates the error of a failed check.
     *
     * @param {Notification} notification the notification that reports the failed check.
     */
    constructor(notification) {
        super(notification.code.code);
        this.notification = notification;
    }
}
