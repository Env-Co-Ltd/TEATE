import ErrorHandler from '../helpers/errorHandler';
import AppConfig from '../../config';

const errorHandler = new ErrorHandler();

const timeout = (ms, promise) => new Promise((resolve, reject) => {
  setTimeout(() => {
    reject(new Error('timeout'));
  }, ms);
  promise.then(resolve, reject);
});

class Request {
  config;
  constructor(config) {
    this.config = config;
  }
  
  get = (path, options = {}) => {
    const uri = `${this.config.baseURL}${path}`;
    // console.log(uri);

    const fetchOptions = {
      method: 'GET',
      headers: options.headers || {},
      ...options
    };

    const timeoutMs = options.timeout || 7000;

    return timeout(timeoutMs, fetch(uri, fetchOptions))
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => ({ data })) // Wrap in data property to match expected structure
      .catch((error) => {
        // console.log(uri, error);
        throw error; // Re-throw to allow proper error handling upstream
      });
  }
}

/**
 * This is a base class to all services used on this app.
 * @property {Request} request - A instance of Request Class
 * @property {string} url - The url to consume
 */
export default class HttpRequest {
  config;
  url;
  request;

  constructor(url = '', baseUrl = AppConfig.baseUrl) {
    this.request = new Request({
      baseURL: baseUrl,
      proxy: AppConfig.proxy,
    });
    this.url = url;
  }

  /**
   * Gets a response from the url property
   */
  get() {
    return this.request
      .get(this.url)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }

  /**
   * Gets a response from the url property, passing an id
   */
  getById(id) {
    return this.request
      .get(`${this.url}/${id}`)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }

  /**
   * Sends data to the url property
   * @param {Object} data - The request body
   */
  post(data) {
    return this.request
      .post(this.url, data)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }

  /**
   * Updates data on the url property
   * @param {string|number} id
   * @param {object} data - The request body
   */
  put(id, data) {
    return this.request
      .put(`${this.url}/${id}`, data)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }

  /**
   * Deletes data on the url property
   * @param {string|number} id
   */
  delete(id) {
    return this.request
      .delete(`${this.url}/${id}`)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }

  /**
   * Does a get request, mouting the url based on received parameters
   * @param {Array<string>} params - The parameters to mount the url
   */
  getWithDynamicParams(params) {
    return this.request
      .get(`${this.url}/${params.join('/')}`)
      .then(resp => resp)
      .catch(errorHandler.generic);
  }
}