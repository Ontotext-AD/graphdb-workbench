export class HttpUtils {
    /**
     * Extracts the file data and filename from an HTTP response containing a Blob.
     *
     * @param {Object} response - The HTTP response object.
     * @param {string} [filename="download"] - The default filename if none is provided in the response headers.
     * @return {{data: Blob, filename: string}} An object containing the file Blob and its extracted filename.
     */
    static extractFileFromResponse(response, filename = "download") {
        const data = response.data;
        const headers = response.headers();
        const contentDisposition = headers['content-disposition'];
        if (contentDisposition && contentDisposition.includes('filename=')) {
            filename = contentDisposition.split('filename=')[1].replace(/['"]/g, '');
        }
        return {data, filename};
    }

    /**
     * Turns a `$q` deferred, used to abort an `$http` request, into an `AbortSignal` for the services of
     * `@ontotext/workbench-api`. Resolving the deferred aborts the request.
     *
     * @param {Object} [abortRequestDeferred] - The `$q` deferred that aborts the request when resolved.
     * @return {AbortSignal|undefined} The signal, or `undefined` when no deferred is given.
     */
    static toAbortSignal(abortRequestDeferred) {
        if (!abortRequestDeferred) {
            return undefined;
        }
        const abortController = new AbortController();
        abortRequestDeferred.promise.then(() => abortController.abort());
        return abortController.signal;
    }
}
