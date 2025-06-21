import Service from './service';

const service = new Service();

const Controller = {
  list: (partnershipSlug: string) => service.getAll(partnershipSlug),
  listByCity: (cityId: number, partnershipSlug: string) => service.getEventsByCity(cityId, partnershipSlug),
  find: (id: number, partnershipSlug: string) => service.getEventById(id, partnershipSlug),
  listOnScreens: (partnershipSlug: string) => service.getAll(partnershipSlug),
  listCommingSoon: (partnershipSlug: string) => service.getEventsComingSoon(partnershipSlug),
};

export default Controller;
