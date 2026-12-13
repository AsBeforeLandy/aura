import React from 'react';
import { createIcon } from '../types';

export const File = /*#__PURE__*/ createIcon('File', {
  content: (
    <>
      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <polyline points="13 2 13 9 20 9" />
    </>
  ),
});

export const Folder = /*#__PURE__*/ createIcon('Folder', {
  content: (
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  ),
});

export const FolderOpen = /*#__PURE__*/ createIcon('FolderOpen', {
  content: (
    <>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v1" />
      <path d="M2 11h20l-2 9H4l-2-9z" />
    </>
  ),
});

export const PicturePlaceholder = /*#__PURE__*/ createIcon(
  'PicturePlaceholder',
  {
    mode: 'fill',
    content: (
      <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
    ),
  },
);
