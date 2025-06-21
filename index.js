import React, { Component } from 'react';
import { render } from 'react-dom';

import ShareOpportunities,{item} from './ShareOpportunities';
import './style.css';

class App extends Component {
  constructor() {
    super();
  }

  render() {
    return (
      <div>
        <ShareOpportunities />
      </div>
    );
  }
}

render(<App />, document.getElementById('root'));
