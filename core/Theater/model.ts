type ImageViewObject = {
  url: string; // string, optional),
  type: string; //string, optional) = ['PosterPortrait', 'PosterHorizontal', 'Logo']stringEnum:"PosterPortrait", "PosterHorizontal", "Logo"
}

type TheaterProperties = {
  hasBomboniere: boolean; //boolean, optional)
}

type GeolocationViewObject = {
  lat: number; // number, optional),
  lng: number; //number, optional)
}

type TheaterRoomViewObject = {
  id: string; // string, optional),
  name: string; // string, optional),
  fullName: string; // string, optional),
  capacity: number; // integer, optional),
  documents: TheaterRoomDocumentViewObject[]; //Array[TheaterRoomDocumentViewObject], optional)
}

type TheaterRoomDocumentViewObject = {
  name: string; // string, optional),
  number: string; // string, optional),
  expiration: string; //string, optional)
}

type TheaterData = {
  id: string;
  images: ImageViewObject[];
  urlKey: string;
  name: string;
  siteURL: string;
  cnpj: string;
  districtAuthorization: string;
  address: string;
  addressComplement: string;
  number: string;
  cityId: string;
  cityName: string;
  state: string;
  uf: string;
  neighborhood: string;
  properties: TheaterProperties;
  telephones: string[];
  geolocation: GeolocationViewObject;
  deliveryType: string[];
  corporation: string;
  corporationId: string;
  corporationPriority: string;
  corporationAvatarBackground: string;
  rooms: TheaterRoomViewObject[];
  totalRooms: number;
};

export default class Theater {

  id!: string; // string, optional),
  images!: ImageViewObject[]; // Array[ImageViewObject], optional),
  urlKey!: string; // string, optional),
  name!: string; // string, optional),
  siteURL!: string; // string, optional, read only),
  cnpj!: string; // string, optional),
  districtAuthorization!: string; // string, optional),
  address!: string; // string, optional),
  addressComplement!: string; // string, optional),
  number!: string; // string, optional),
  cityId!: string; // string, optional),
  cityName!: string; // string, optional),
  state!: string; // string, optional),
  uf!: string; // string, optional),
  neighborhood!: string; // string, optional),
  properties!: TheaterProperties; // TheaterProperties, optional),
  telephones!: string[]; // Array[string], optional),
  geolocation!: GeolocationViewObject; // GeolocationViewObject, optional),
  deliveryType!: string[]; // Array[string], optional),
  corporation!: string; // string, optional),
  corporationId!: string; // string, optional),
  corporationPriority!: string; // integer, optional),
  corporationAvatarBackground!: string; // string, optional),
  rooms!: TheaterRoomViewObject[]; // Array[TheaterRoomViewObject], optional),
  totalRooms!: number; // integer, optional, read only)

  constructor(theater: TheaterData) {
    Object.assign(this, theater);
  }

}
