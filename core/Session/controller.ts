import Service from './service';
import Session from './model';
import Theater from '../Theater/model';

const service = new Service();

const Controller = {

  listSessionsByTheaterId: ({ cityId, id }: Theater, partnershipSlug: string, date: string):Promise<Session[]> => service.getSessionsByCityIdAndTheaterId(cityId, id, partnershipSlug, date),
  listSessionsByTheaterSlug: ({ cityId, id }: Theater, partnershipSlug: string, date: string):Promise<Session[]> => service.getSessionsByCityIdAndTheaterSlug(cityId, id, partnershipSlug, date),

  listSessionsByCityAndMovieId: (cityId: string, movieId: string, partnershipSlug: string, date: string):Promise<Session[]> => service.getSessionsByCityIdAndEventId(cityId, movieId, partnershipSlug, date),

  listDatesByTheaterId: ({ cityId, id }: Theater, partnershipSlug: string):Promise<Session[]> => service.getDatesByTheaterId(cityId, id, partnershipSlug),
  listDatesByMovieId: (cityId: string, eventId: string, partnershipSlug: string):Promise<Session[]> => service.getDatesByEventId(cityId, eventId, partnershipSlug),
  // getSessionById = (sessionId: string, partnershipSlug: string = 'home') => this
  // getSessionsByCityIdAndTheaterId = (cityId: string, theaterId: string, partnershipSlug: string = 'home') => this
  // getSessionsByCityIdAndTheaterSlug = (cityId: string, theaterUrlKey: string, partnershipSlug: string = 'home') => this
  // getSessionsByCityIdAndEventId = (cityId: string, eventId: string, partnershipSlug: string = 'home') => this
  // getSessionsByCityIdAndEventSlug = (cityId: string, eventUrlKey: string, partnershipSlug: string = 'home') => this
  // getDatesByTheaterId = (cityId: string, theaterId: string, partnershipSlug: string = 'home') => this
  // getDatesByEventId = (cityId: string, eventId: string, partnershipSlug: string = 'home') => this

};

export default Controller;
