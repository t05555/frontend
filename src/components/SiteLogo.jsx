import React from 'react';

export default function SiteLogo({ className = '', alt = 'BowlersX', src = '/snapshots/logo/bowlersx-new-logo.png' }) {
  return <img className={`site-logo ${className}`} src={src} alt={alt} />;
}
