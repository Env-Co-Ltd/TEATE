type Image = {
  type: string,
  url: string,
};

type TheaterViewObject = {
  id: string; // string, optional),
  images: ImageViewObject[]; // Array[ImageViewObject], optional),
  urlKey: string; // string, optional),
  name: string; // string, optional),
  siteURL: string; // string, optional, read only),
  cnpj: string; // string, optional),
  districtAuthorization: string; // string, optional),
  address: string; // string, optional),
  addressComplement: string; // string, optional),
  number: string; // string, optional),
  cityId: string; // string, optional),
  cityName: string; // string, optional),
  state: string; // string, optional),
  uf: string; // string, optional),
  neighborhood: string; // string, optional),
  properties: TheaterProperties; // TheaterProperties, optional),
  telephones: string[]; // Array[string], optional),
  geolocation: GeolocationViewObject; // GeolocationViewObject, optional),
  deliveryType: string[]; // Array[string], optional),
  corporation: string; // string, optional),
  corporationId: string; // string, optional),
  corporationPriority: number; // integer, optional),
  corporationAvatarBackground: string; // string, optional),
  rooms: TheaterRoomViewObject[]; // Array[TheaterRoomViewObject], optional),
  totalRooms: number; // integer, optional, read only)
};

type EventViewObject = {
  id: string; // string, optional),
  title: string; // string, optional),
  originalTitle: string; // string, optional),
  countryOrigin: string; // string, optional),
  priority: number; // integer, optional),
  contentRating: string; // string, optional),
  duration: string; // string, optional),
  rating: number; // number, optional),
  synopsis: string; // string, optional),
  cast: string; // string, optional),
  director: string; // string, optional),
  distributor: string; // string, optional),
  inPreSale: boolean; // boolean, optional),
  type: string; // string, optional),
  urlKey: string; // string, optional),
  isPlaying: boolean; // boolean, optional),
  countIsPlaying: number; // integer, optional),
  premiereDate: DummyDate; // DummyDate, optional),
  creationDate: string; // string, optional),
  city: string; // string, optional),
  siteURL: string; // string, optional, read only),
  images: ImageViewObject[]; // Array[ImageViewObject], optional),
  genres: string[]; // Array[string], optional),
  completeTags: GenericTag[]; // Array[GenericTag], optional),
  tags: string[]; // Array[string], optional),
  trailers: Trailer[]; //Array[Trailer], optional)
}

type SessionTypes = {
  id: number; // integer, optional),
  name: string; // string, optional),
  alias: string; // string, optional),
  display: boolean; //boolean, optional)
}


// premiere
type DummyDate = {
  localDate: string; // string, optional, read only),
  isToday: boolean; // boolean, optional, read only),
  dayOfWeek: string; // string, optional, read only),
  dayAndMonth: string; // string, optional, read only),
  hour: string; // string, optional, read only),
  year: string; //string, optional, read only)
}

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

type GenericTag = {
  name: string; // string, optional),
  background: string; // string, optional),
  color: string; //string, optional)
}

type Trailer = {
  type: string; // string, optional),
  url: string; // string, optional),
  embeddedUrl: string; //string, optional)
}

type TheaterRoomDocumentViewObject = {
  name: string; // string, optional),
  number: string; // string, optional),
  expiration: string; //string, optional)
}

type SessionData = {
  siteURL: string;
  room: string;
  theater: TheaterViewObject;
  event: EventViewObject;
  id: string;
  price: number;
  type: string[];
  types: SessionTypes[];
  date: DummyDate;
  realDate: DummyDate;
  time: string;
  defaultSector: string;
  midnightMessage: string;
  hasSeatSelection: boolean;
};

export default class Session {

  siteURL!: string; // (string, optional, read only),
  room!: string; // (string, optional),
  theater!: TheaterViewObject; // , optional),
  event!: EventViewObject; // , optional),
  id!: string; // , optional),
  price!: number; // , optional),
  type!: string[]; // (Array[string], optional),
  types!: SessionTypes[]; // (Array[SessionTypes], optional),
  date!: DummyDate; // (DummyDate, optional),
  realDate!: DummyDate; // (DummyDate, optional),
  time!: string; // (string, optional),
  defaultSector!: string; // (string, optional),
  midnightMessage!: string; // (string, optional),
  hasSeatSelection!: boolean; // (boolean, optional)

  constructor(session: SessionData) {
    Object.assign(this, session);
  }

}
