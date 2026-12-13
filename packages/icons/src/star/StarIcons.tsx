import React from 'react';
import { IconBase, createIcon, type IconProps } from '../types';

const STAR_PATH =
  'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';

export const StarFilled = /*#__PURE__*/ createIcon('StarFilled', {
  mode: 'raw',
  content: (color) => <path d={STAR_PATH} fill={color} />,
});

export const StarEmpty = /*#__PURE__*/ createIcon('StarEmpty', {
  mode: 'raw',
  content: (color) => <path d={STAR_PATH} fill={color} opacity={0.25} />,
});

export const StarHalf = /*#__PURE__*/ React.forwardRef<
  HTMLSpanElement,
  IconProps & { half?: 'left' | 'right' }
>(({ size = 24, color = 'currentColor', half = 'left', ...rest }, ref) => {
  const clipId = React.useId();
  return (
    <IconBase
      ref={ref}
      svgProps={{ viewBox: '0 0 24 24', width: size, height: size }}
      {...rest}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={half === 'left' ? '0' : '12'} y="0" width="12" height="24" />
        </clipPath>
      </defs>
      <path d={STAR_PATH} fill={color} opacity={0.25} />
      <path d={STAR_PATH} fill={color} clipPath={`url(#${clipId})`} />
    </IconBase>
  );
});
StarHalf.displayName = 'StarHalf';
