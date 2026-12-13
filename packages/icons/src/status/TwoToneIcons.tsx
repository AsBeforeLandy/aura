import React from 'react';
import { IconBase, type TwoToneIconProps } from '../types';

/** 创建双色图标组件（支持 forwardRef、无障碍语义与原生 span 属性透传） */
function createTwoToneIcon(
  displayName: string,
  defaultColor: string,
  defaultTwoToneColor: string,
  renderBg: (bgColor: string) => React.ReactNode,
  renderFg: (fgColor: string) => React.ReactNode,
): React.ForwardRefExoticComponent<
  TwoToneIconProps & React.RefAttributes<HTMLSpanElement>
> {
  const Component = React.forwardRef<HTMLSpanElement, TwoToneIconProps>(
    (
      {
        size = 24,
        color = defaultColor,
        twoToneColor = defaultTwoToneColor,
        ...rest
      },
      ref,
    ) => (
      <IconBase
        ref={ref}
        svgProps={{ viewBox: '0 0 24 24', width: size, height: size }}
        {...rest}
      >
        {renderBg(twoToneColor)}
        {renderFg(color)}
      </IconBase>
    ),
  );
  Component.displayName = displayName;
  return Component;
}

/** 双色-成功勾选 */
export const CheckCircleTwoTone = /*#__PURE__*/ createTwoToneIcon(
  'CheckCircleTwoTone',
  '#1677ff',
  '#e6f4ff',
  (bg) => <circle cx="12" cy="12" r="10" fill={bg} />,
  (fg) => (
    <path
      d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
      fill={fg}
    />
  ),
);

/** 双色-错误叉号 */
export const CloseCircleTwoTone = /*#__PURE__*/ createTwoToneIcon(
  'CloseCircleTwoTone',
  '#ff4d4f',
  '#fff1f0',
  (bg) => <circle cx="12" cy="12" r="10" fill={bg} />,
  (fg) => (
    <path
      d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"
      fill={fg}
    />
  ),
);

/** 双色-警告三角 */
export const WarningTriangleTwoTone = /*#__PURE__*/ createTwoToneIcon(
  'WarningTriangleTwoTone',
  '#faad14',
  '#fffbe6',
  (bg) => <path d="M1 21h22L12 2 1 21z" fill={bg} />,
  (fg) => <path d="M11 15h2v2h-2zm0-4h2v4h-2z" fill={fg} />,
);

/** 双色-信息圆圈 */
export const InfoCircleTwoTone = /*#__PURE__*/ createTwoToneIcon(
  'InfoCircleTwoTone',
  '#1677ff',
  '#e6f4ff',
  (bg) => <circle cx="12" cy="12" r="10" fill={bg} />,
  (fg) => (
    <>
      <rect x="11" y="7" width="2" height="2" rx="1" fill={fg} />
      <rect x="11" y="11" width="2" height="6" rx="1" fill={fg} />
    </>
  ),
);

/** 双色-问号圆圈 */
export const QuestionCircleTwoTone = /*#__PURE__*/ createTwoToneIcon(
  'QuestionCircleTwoTone',
  '#1677ff',
  '#e6f4ff',
  (bg) => <circle cx="12" cy="12" r="10" fill={bg} />,
  (fg) => (
    <>
      <path
        d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"
        fill="none"
        stroke={fg}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="17" r="1" fill={fg} />
    </>
  ),
);
