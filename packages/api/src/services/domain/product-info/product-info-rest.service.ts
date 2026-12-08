import {HttpService} from '../../http/http.service';
import {ProductInfoResponse} from './response/product-info-response';

/**
 * Service for product information REST calls.
 */
export class ProductInfoRestService extends HttpService {
  private readonly VERSION_URL = 'rest/info/version';
  private readonly EXTERNAL_URL_ENDPOINT = 'rest/info/external-url';

  /**
   * Retrieves the local version information of the product.
   *
   * This method sends a GET request to the 'rest/info/version' endpoint with a <code>local=1</code> query parameter
   * to fetch the local version details of the product. The value of the <code>local</code> query parameter
   * does not matter. The presence of it will result in the server returning the local version details.
   *
   * @returns A Promise that resolves to a ProductInfo object containing the local version information.
   */
  getProductInfoLocal(): Promise<ProductInfoResponse> {
    return this.get<ProductInfoResponse>(`${this.VERSION_URL}?local=1`);
  }

  /**
   * Fetches the external URL of the server: its `graphdb.external-url` setting, or its own address when not set.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the external URL, such as `http://graphdb.example.com:7200`.
   */
  getExternalUrl(signal?: AbortSignal): Promise<string> {
    return this.get<string>(this.EXTERNAL_URL_ENDPOINT, {signal});
  }
}
