import Service from './service';

const service = new Service();

const Controller = {
  list: (partnershipSlug: string) => service.getAll(partnershipSlug),
  citiesByState: (UF: string) => service.getByCitiesByUF(UF),
  cityById: (cityId: number) => service.getByCityById(cityId),
  cityByUrlKey: (urlKey: string) => service.getByCityByUrlKey(urlKey),
};

export default Controller;
