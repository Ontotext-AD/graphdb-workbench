import {ProductInfo} from '../../../../models/product-info';
import {TestUtil} from '../../../utils/test/test-util';
import {ResponseMock} from '../../../http/test/response-mock';
import {ProductInfoService} from '../product-info.service';
import {ProductInfoResponse} from '../response/product-info-response';

const EXTERNAL_URL_ENDPOINT = 'rest/info/external-url';

describe('ProductInfoService', () => {
  let productInfoService: ProductInfoService;

  beforeEach(() => {
    productInfoService = new ProductInfoService();
  });

  test('should retrieve the local version information of the product', async () => {
    // Given, I have a mocked local version information
    // Note: the Workbench property in the response has an uppercase 'W'
    const mockProductInfo: ProductInfoResponse = {
      Workbench: '2.8.0',
      productVersion: '1.0.0',
      Ontop: '5.3.0',
    } as ProductInfoResponse;
    TestUtil.mockResponse(new ResponseMock('rest/info/version?local=1').setResponse(mockProductInfo));

    // When I call the getVersionLocal method
    const result = await productInfoService.getProductInfoLocal();

    const expectedProductInfo = {
      workbench: '2.8.0',
      productType: '',
      productVersion: '1.0.0',
      shortVersion: '1.0',
      sesame: '',
      connectors: '',
      ontop: '5.3.0',
    };

    // Then, I should get a ProductInfo object, with default property values
    expect(result).toEqual(expectedProductInfo);
  });

  it('should calculate the shortVersion with the first attribute only', async () => {
    const data = {
      Workbench: '1.0.0',
      productType: 'GraphDB',
      productVersion: '9.10.1-M3-RC1'
    } as ProductInfoResponse;
    TestUtil.mockResponse(new ResponseMock('rest/info/version?local=1').setResponse(data));

    // When I call the getVersionLocal method
    const result = await productInfoService.getProductInfoLocal();

    expect(result.shortVersion).toEqual('9.10-M3');
  });

  it('should handle missing optional fields', async () => {
    const data = {
      Workbench: '1.0.0',
      productType: 'GraphDB',
      productVersion: '9.10.1'
    } as ProductInfoResponse;
    TestUtil.mockResponse(new ResponseMock('rest/info/version?local=1').setResponse(data));
    const result = await productInfoService.getProductInfoLocal();

    expect(result).toBeInstanceOf(ProductInfo);
    expect(result.workbench).toEqual('1.0.0');
    expect(result.productType).toEqual('GraphDB');
    expect(result.productVersion).toEqual('9.10.1');
    expect(result.shortVersion).toEqual('9.10');
    expect(result.sesame).toEqual('');
    expect(result.connectors).toEqual('');
  });

  it('should map a complete product info object correctly', async () => {
    const data = {
      Workbench: '1.0.0',
      productType: 'GraphDB',
      productVersion: '9.10.1',
      sesame: '3.6.0',
      connectors: '5.0.0',
      Ontop: '5.3.0',
    } as ProductInfoResponse;

    TestUtil.mockResponse(new ResponseMock('rest/info/version?local=1').setResponse(data));
    const result = await productInfoService.getProductInfoLocal();

    expect(result).toBeInstanceOf(ProductInfo);
    expect(result.workbench).toBe('1.0.0');
    expect(result.productType).toBe('GraphDB');
    expect(result.productVersion).toBe('9.10.1');
    expect(result.shortVersion).toBe('9.10');
    expect(result.sesame).toBe('3.6.0');
    expect(result.connectors).toBe('5.0.0');
  });

  test('should return the external URL of the server', async () => {
    TestUtil.mockResponse(new ResponseMock(EXTERNAL_URL_ENDPOINT).setResponse('http://graphdb.example.com:7200'));

    // When the external URL is fetched
    const externalUrl = await productInfoService.fetchExternalUrl();

    // Then it is the URL the server returns
    expect(externalUrl).toBe('http://graphdb.example.com:7200');
  });

  test('should reject with the server error when the external URL can\'t be loaded', async () => {
    const serverError = {message: 'Cannot resolve the external URL'};
    TestUtil.mockResponse(new ResponseMock(EXTERNAL_URL_ENDPOINT).setStatus(500).setResponse(serverError));

    // When the external URL can't be loaded
    const externalUrl = productInfoService.fetchExternalUrl();

    // Then the promise is rejected with the server's status and message
    await expect(externalUrl).rejects.toMatchObject({status: 500, data: serverError});
  });

  test('should send the external URL request with the given abort signal', async () => {
    TestUtil.mockResponse(new ResponseMock(EXTERNAL_URL_ENDPOINT).setResponse('http://graphdb.example.com:7200'));
    const abortController = new AbortController();

    // When the external URL is fetched with an abort signal
    await productInfoService.fetchExternalUrl(abortController.signal);

    // Then the request can be aborted with that signal
    expect(TestUtil.getRequest(EXTERNAL_URL_ENDPOINT)?.signal).toBe(abortController.signal);
  });
});
