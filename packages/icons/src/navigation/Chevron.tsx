import React from 'react';
import { createIcon } from '../types';

export const ChevronLeft = /*#__PURE__*/ createIcon('ChevronLeft', {
  content: <polyline points="15 18 9 12 15 6" />,
});

export const ChevronRight = /*#__PURE__*/ createIcon('ChevronRight', {
  content: <polyline points="9 18 15 12 9 6" />,
});

export const ChevronDown = /*#__PURE__*/ createIcon('ChevronDown', {
  content: <polyline points="6 9 12 15 18 9" />,
});

export const ChevronUp = /*#__PURE__*/ createIcon('ChevronUp', {
  content: <polyline points="18 15 12 9 6 15" />,
});

export const ArrowLeft = /*#__PURE__*/ createIcon('ArrowLeft', {
  content: (
    <>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </>
  ),
});

export const ArrowRight = /*#__PURE__*/ createIcon('ArrowRight', {
  content: (
    <>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </>
  ),
});

export const ArrowUp = /*#__PURE__*/ createIcon('ArrowUp', {
  content: (
    <>
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </>
  ),
});

export const ArrowDown = /*#__PURE__*/ createIcon('ArrowDown', {
  content: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </>
  ),
});

export const DoubleLeft = /*#__PURE__*/ createIcon('DoubleLeft', {
  content: (
    <>
      <polyline points="11 17 6 12 11 7" />
      <polyline points="18 17 13 12 18 7" />
    </>
  ),
});

export const DoubleRight = /*#__PURE__*/ createIcon('DoubleRight', {
  content: (
    <>
      <polyline points="13 17 18 12 13 7" />
      <polyline points="6 17 11 12 6 7" />
    </>
  ),
});
