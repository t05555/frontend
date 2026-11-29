import React from 'react';

export default function SiteLogo({ className = '', alt = 'BowlersX', src = '/snapshots/logo/logo-transparent.png' }) {
  return <img className={`site-logo ${className}`} src={src} alt={alt} />;
}
