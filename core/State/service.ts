import HttpRequest from '../shared/services/httpService';

export default class Service extends HttpRequest {

  constructor() {
    super('/states');
  }

  getAll = () => this
    .request
    .get(`${this.url}`)

  getByCitiesByUF = (UF: string) => this
    .request
    .get(`${this.url}/${UF}`)

  getByCityById = (cityId: number) => this
    .request
    .get(`${this.url}/city/${cityId}`)

  getByCityByUrlKey = (urlKey: string) => this
    .request
    .get(`${this.url}/city/name/${urlKey}`)

}
