import {Service} from '../../../providers/service/service';
import {service} from '../../../providers';
import {ProductInfo} from '../../../models/product-info';
import {ProductInfoRestService} from './product-info-rest.service';
import {mapProductInfoResponseToModel} from './mappers/product-info.mapper';

/**
 * Service responsible for retrieving and managing product information.
 */
export class ProductInfoService implements Service {
  private readonly productInfoRestService: ProductInfoRestService = service(ProductInfoRestService);

  /**
   * Retrieves the local version information of the product.
   *
   * This function fetches the local version data from the license REST service
   * and maps the response to a ProductInfo model object.
   *
   * @returns {Promise<ProductInfo>} A Promise that resolves to a ProductInfo object
   * containing the local version information of the product.
   */
  async getProductInfoLocal(): Promise<ProductInfo> {
    const response = await this.productInfoRestService.getProductInfoLocal();
    return mapProductInfoResponseToModel(response);
  }

  /**
   * Fetches the external URL of the server: its `graphdb.external-url` setting, or its own address when not set.
   *
   * @param signal - (Optional) Aborts the request.
   * @returns A promise resolving to the external URL, such as `http://graphdb.example.com:7200`, or rejected with the
   * server error.
   */
  fetchExternalUrl(signal?: AbortSignal): Promise<string> {
    return this.productInfoRestService.getExternalUrl(signal);
  }
}
