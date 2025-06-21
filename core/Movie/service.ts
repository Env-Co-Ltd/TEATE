

import HttpRequest from '../shared/services/httpService';

export default class Service extends HttpRequest {

  constructor() {
    super('/events');
  }

  getAll = (partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/partnership/${partnershipSlug}`)
    .then(response => response.items)

  getEventById = (id: number, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/${id}/partnership/${partnershipSlug}`)
    .then(response => response)

  getEventsByCity = (cityId: number, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/city/${cityId}/partnership/${partnershipSlug}`)
    .then(response => response.items)

  getEventsComingSoon = (partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/coming-soon/partnership/${partnershipSlug}`)
    .then(response => response.items)

  getEventByUrlKey = (urlKey: string, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/url-key/${urlKey}/partnership/${partnershipSlug}`)
    .then(response => response.items);

}
