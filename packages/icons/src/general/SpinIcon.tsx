import React from 'react';
import { createIcon } from '../types';

export const SpinIcon = /*#__PURE__*/ createIcon('SpinIcon', {
  mode: 'raw',
  content: (color) => (
    <circle
      cx="12"
      cy="12"
      r="10"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeDasharray="31.4 31.4"
      strokeLinecap="round"
    />
  ),
});
