type PremiereDate = {
  localDate: string,
  isToday: boolean,
  dayOfWeek: string,
  dayAndMonth: string,
  hour: string,
  year: string,
};

type Image = {
  type: string,
  url: string,
};

type MovieData = {
  id: string;
  title: string;
  originalTitle: string;
  countryOrigin: string;
  priority: number;
  contentRating: string;
  duration: number;
  rating: number;
  synopsis: string;
  cast: string;
  director: string;
  distributor: string;
  inPreSale: boolean;
  urlKey: string;
  isPlaying: boolean;
  countIsPlaying: number;
  premiereDate: PremiereDate;
  creationDate: string;
  city: string;
  siteURL: string;
  images: Image[];
};

export default class Movie {
  id!: string;
  title!: string;
  originalTitle!: string;
  countryOrigin!: string;
  priority!: number;
  contentRating!: string;
  duration!: number;
  rating!: number;
  synopsis!: string;
  cast!: string;
  director!: string;
  distributor!: string;
  inPreSale!: boolean;
  urlKey!: string;
  isPlaying!: boolean;
  countIsPlaying!: number;
  premiereDate!: PremiereDate;
  creationDate!: string;
  city!: string;
  siteURL!: string;
  images!: Image[];

  constructor(movie: MovieData) {
    Object.assign(this, movie);
  }

  getMovieImageByType(type: string) {
    const { images } = this;
    const image = images && images.find(img => img.type === type);
    return image && image.url;
  }

  getMoviePosterHorizontalURL() { return this.getMovieImageByType('PosterHorizontal'); }
  getMoviePosterVerticalURL() { return this.getMovieImageByType('PosterPortrait'); }

}
