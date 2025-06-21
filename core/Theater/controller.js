import Service from './service';

const service = new Service();

const Controller = {
  list: (partnershipSlug) => service.getAll(partnershipSlug),
  listByCity: (cityId, partnershipSlug) => service.getByCity(cityId, partnershipSlug),
  find: (id, partnershipSlug) => service.getById(id, partnershipSlug),
  getByUrlKey: (urlKey) => service.getByUrlKey(urlKey).then(response => response.json()),
};

export default Controller;
