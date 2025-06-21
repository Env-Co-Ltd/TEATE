import React from 'react';
import styled from 'styled-components';

const Marker = styled.div.attrs({
  share: ({marker}) => (marker.customers.share*100)/marker.customers.total,
  color: ({marker}) => {
    const share = (marker.customers.share*100)/marker.customers.total;
    if (share*1 >= 66)
      return '#33FF5E';
    else if (share*1 >= 33)
      return '#E8D11C';
    return '#FF712C';
  }
})`
  width: 450px;
  display: flex;
  font-family: Helvetica;
  font-weight: lighter;
  .content {
    background: rgba(255,255,255,.9);
    border-radius: 5px;
    padding: 10px;
  }
  .graph {
    margin-right: .5em;
    width: 100px;
    height: 100px;
    background: rgba(0,0,0,.1);
    border: 1px solid rgba(0,0,0,.2);
    border-radius: 100px;
    position: relative;
    &:after {
      content: '';
      border-radius: 100px;
      position: absolute;
      background: ${({color}) => color};
      display: block;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      width: ${({share}) => share}%;
      height: ${({share}) => share}%;
    }
  }
  table {
    zoom: .8;
    th {
      color: #aaa;
    }
    td {
      padding: 4px;
    }
  }
  h1 {
    margin: 0;
    text-align: right;
  }
`

export default ({marker}) => 
  <Marker
    marker={marker}
    >
    <div className="graph">
    </div>
  </Marker>;