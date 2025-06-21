import React, { Component } from 'react';
import GoogleMapReact from 'google-map-react';

import data from './data';
import Marker from './marker';

import Controller from './core/Theater/controller';

class ShareOpportunities extends Component {
  state = {
    theaters: [],
  }
  static defaultProps = {
    center: { lat: -22.80389, lng: -43.37222 },
    zoom: 12
  };
  componentWillMount() {
    Controller.list('cinepolis').then(theaters => {
      this.setState({
        theaters,
      })
      console.log(theaters);
    })
  }
  render() {
    return (
      <GoogleMapReact
        style={{}}
        apiKey={'AIzaSyBOz1Fwda0mKtOjXFZ_y3IYRNHy3s_ijSE'}
        defaultCenter={this.props.center}
        defaultZoom={this.props.zoom}
        >
        {
          this.state.theaters.filter(theater => theater.geolocation).map((theater, idx) => 
            <Marker
              key={idx}
              lat={theater.geolocation.lat}
              lng={theater.geolocation.lng}
              marker={{
                ...theater,
                ...data[idx]
              }}
            />
          )
        }
        </GoogleMapReact>
    );
  }
}

export default ShareOpportunities;