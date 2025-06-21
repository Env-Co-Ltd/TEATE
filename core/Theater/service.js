import HttpRequest from '../shared/services/httpService';

export default class Service extends HttpRequest {

  constructor() {
    super('/theaters');
  }

  getAll = (partnershipSlug = 'home') => this
    .request
    .get(`${this.url}/partnership/${partnershipSlug}`)
    .then(response => response.items)

  getById = (id, partnershipSlug = 'home') => this
    .request
    .get(`${this.url}/${id}/partnership/${partnershipSlug}`)
    .then(response => response)

  getByCity = (cityId, partnershipSlug = 'home') => this
    .request
    .get(`${this.url}/city/${cityId}/partnership/${partnershipSlug}`)
    .then(response => response.items)

  getByUrlKey = (urlKey, partnershipSlug = 'home') => this
    .request
    .get(`${this.url}/url-key/${urlKey}/partnership/${partnershipSlug}`)
    .then(response => response.data);

}
