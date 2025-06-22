import HttpRequest from '../shared/services/httpService';

// TODO:
const parseSession = session => session;

export default class Service extends HttpRequest {

  constructor() {
    super('/sessions');
  }

  // /sessions/{id}/partnership/{partnership}
  // Get a single session
  getSessionById = (sessionId: string, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/${sessionId}/partnership/${partnershipSlug}`)
    .then(response => parseSession(response.data));

  // /sessions/city/{cityId}/theater/{theaterId}/partnership/{partnership}
  // Get a list of sessions by city and theater
  getSessionsByCityIdAndTheaterId = (cityId: string, theaterId: string, partnershipSlug: string = 'home', date: string) => this
    .request
    .get(`${this.url}/city/${cityId}/theater/${theaterId}/partnership/${partnershipSlug}${date ? `?date=${date}` : ''}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

  // sessions/city/{cityId}/theater/url-key/{theaterUrlKey}/partnership/{partnership}
  // Get a list of sessions by city and theater's slug
  getSessionsByCityIdAndTheaterSlug = (cityId: string, theaterUrlKey: string, partnershipSlug: string = 'home', date: string) => this
    .request
    .get(`${this.url}/city/${cityId}/theater/url-key/${theaterUrlKey}/partnership/${partnershipSlug}${date ? `?date=${date}` : ''}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

  // sessions/city/{cityId}/event/{eventId}/partnership/{partnership}
  // Get a list of sessions by city and event
  getSessionsByCityIdAndEventId = (cityId: string, eventId: string, partnershipSlug: string = 'home', date: string) => this
    .request
    .get(`${this.url}/city/${cityId}/event/${eventId}/partnership/${partnershipSlug}${date ? `?date=${date}` : ''}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

  // sessions/city/{cityId}/event/url-key/{eventUrlKey}/partnership/{partnership}
  // Get a list of sessions by city and event's slug
  getSessionsByCityIdAndEventSlug = (cityId: string, eventUrlKey: string, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/city/${cityId}/event/${eventUrlKey}/partnership/${partnershipSlug}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

    // sessions/city/{cityId}/theater/{theaterId}/dates/partnership/{partnership}
  // Get the dates that have sessions in the informed theater
  getDatesByTheaterId = (cityId: string, theaterId: string, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/city/${cityId}/theater/${theaterId}/dates/partnership/${partnershipSlug}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

  // sessions/city/{cityId}/event/{eventId}/dates/partnership/{partnership}
  // Get the available dates for the informed movie
  getDatesByEventId = (cityId: string, eventId: string, partnershipSlug: string = 'home') => this
    .request
    .get(`${this.url}/city/${cityId}/event/${eventId}/dates/partnership/${partnershipSlug}`)
    .then(response => {
      const sessions = response.data || response || [];
      return Array.isArray(sessions) ? sessions.map(parseSession) : [];
    })

}