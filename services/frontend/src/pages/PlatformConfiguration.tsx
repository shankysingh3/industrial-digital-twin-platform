import React from 'react';

const PlatformConfiguration = () => {
  return React.createElement('div', { style: { padding: '20px' } }, 
    React.createElement('h1', null, 'Platform Configuration'),
    React.createElement('p', null, 'Testing basic component without any Material-UI imports'),
    React.createElement('p', null, 'If this renders without errors, the issue is with Material-UI or other imports')
  );
};

export default PlatformConfiguration;