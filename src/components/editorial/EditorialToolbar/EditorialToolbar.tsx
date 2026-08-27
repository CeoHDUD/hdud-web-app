import React from 'react';
import './EditorialToolbar.css';

export interface EditorialToolbarProps {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  sticky?: boolean;
  className?: string;
}

export function EditorialToolbar({ left, center, right, sticky = false, className = '' }: EditorialToolbarProps) {
  return (
    <div className={`hdud-editorial-toolbar ${sticky ? 'hdud-editorial-toolbar--sticky' : ''} ${className}`.trim()}>
      <div className="hdud-editorial-toolbar__left">{left}</div>
      <div className="hdud-editorial-toolbar__center">{center}</div>
      <div className="hdud-editorial-toolbar__right">{right}</div>
    </div>
  );
}

export default EditorialToolbar;
