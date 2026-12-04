import React, {
  forwardRef,
  useState,
  useCallback,
  useRef,
  useContext,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { StarFilled, StarEmpty, StarHalf } from '@aura-react-comp/icons';
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import { formatLocaleMessage, useLocale } from '../locale';
import './index.less';

export interface RateProps extends React.AriaAttributes {
  /** 星星数量
   *  @default 5
   */
  count?: number;
  /** 当前值（受控） */
  value?: number;
  /** 默认值（非受控）
   *  @default 0
   */
  defaultValue?: number;
  /** 是否允许半星 */
  allowHalf?: boolean;
  /** 是否允许清除（再次点击当前值清零） */
  allowClear?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
  /** 星星大小
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 自定义每项字符（支持节点或按索引渲染的函数） */
  character?: React.ReactNode | ((index: number) => React.ReactNode);
  /** 自定义每项的提示信息列表 */
  tooltips?: string[];
  /** 值变化回调 */
  onChange?: (value: number) => void;
  /** 鼠标经过时数值变化回调（移出时回调 0） */
  onHoverChange?: (value: number) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/** 星星图标组件 */
const StarIcon: React.FC<{ filled: boolean; half?: 'left' | 'right' }> = ({
  filled,
  half,
}) => {
  if (filled && !half) return <StarFilled size={24} />;
  if (half) return <StarHalf size={24} half={half} />;
  return <StarEmpty size={24} />;
};

export const Rate = forwardRef<HTMLDivElement, RateProps>(
  (
    {
      count = 5,
      value: controlledValue,
      defaultValue = 0,
      allowHalf = false,
      allowClear = false,
      disabled,
      size,
      character,
      tooltips,
      onChange,
      onHoverChange,
      className,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
    },
    ref,
  ) => {
    const locale = useLocale();
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);
    const resolvedSize = size ?? configSize ?? 'md';
    const mergedDisabled = disabled ?? formDisabled ?? false;

    // 内部维护的值（非受控模式）
    const [internalValue, setInternalValue] = useState(defaultValue);
    // hover 预览值
    const [hoverValue, setHoverValue] = useState<number | null>(null);

    // 当前生效的值
    const currentValue = controlledValue ?? internalValue;
    // 显示值（优先 hover）
    const displayValue = hoverValue ?? currentValue;

    // 单个星星容器引用，用于判断半星区域与键盘焦点同步
    const starRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const commitValue = useCallback(
      (nextValue: number) => {
        if (controlledValue === undefined) {
          setInternalValue(nextValue);
        }
        onChange?.(nextValue);
      },
      [controlledValue, onChange],
    );

    // 根据鼠标位置计算星级值
    const getValueFromEvent = useCallback(
      (e: React.MouseEvent, index: number): number => {
        if (!allowHalf || !starRefs.current[index]) {
          return index + 1;
        }
        const rect = starRefs.current[index]!.getBoundingClientRect();
        const isLeftHalf = e.clientX - rect.left < rect.width / 2;
        return isLeftHalf ? index + 0.5 : index + 1;
      },
      [allowHalf],
    );

    // 鼠标移入
    const handleMouseMove = useCallback(
      (e: React.MouseEvent, index: number) => {
        if (mergedDisabled) return;
        const nextHover = getValueFromEvent(e, index);
        setHoverValue((prev) => {
          if (prev !== nextHover) {
            onHoverChange?.(nextHover);
          }
          return nextHover;
        });
      },
      [mergedDisabled, getValueFromEvent, onHoverChange],
    );

    // 鼠标移出
    const handleMouseLeave = useCallback(() => {
      if (mergedDisabled) return;
      setHoverValue((prev) => {
        if (prev !== null) {
          onHoverChange?.(0);
        }
        return null;
      });
    }, [mergedDisabled, onHoverChange]);

    // 点击选择
    const handleClick = useCallback(
      (e: React.MouseEvent, index: number) => {
        if (mergedDisabled) return;
        const newValue = getValueFromEvent(e, index);

        // allowClear: 再次点击当前值清零
        if (allowClear && newValue === currentValue) {
          commitValue(0);
          return;
        }

        commitValue(newValue);
      },
      [
        mergedDisabled,
        getValueFromEvent,
        allowClear,
        currentValue,
        commitValue,
      ],
    );

    // 键盘左右方向键步进（含 allowHalf 半星步进）与 Enter/Space 确认
    const handleStarKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLSpanElement>, index: number) => {
        if (mergedDisabled) return;
        const step = allowHalf ? 0.5 : 1;

        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          const next = Math.min(count, currentValue + step);
          if (next !== currentValue) {
            commitValue(next);
          }
          const focusIndex = Math.max(0, Math.ceil(next) - 1);
          starRefs.current[focusIndex]?.focus();
          return;
        }

        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = Math.max(0, currentValue - step);
          if (next !== currentValue) {
            commitValue(next);
          }
          if (next > 0) {
            const focusIndex = Math.max(0, Math.ceil(next) - 1);
            starRefs.current[focusIndex]?.focus();
          }
          return;
        }

        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const starVal = index + 1;
          if (allowClear && starVal === currentValue) {
            commitValue(0);
          } else {
            commitValue(starVal);
          }
        }
      },
      [mergedDisabled, allowHalf, count, currentValue, allowClear, commitValue],
    );

    const cls = classNames(
      prefixCls('rate'),
      prefixCls(`rate-${resolvedSize}`),
      mergedDisabled && prefixCls('rate-disabled'),
      className,
    );

    // 渲染单个星星
    const renderStar = (index: number) => {
      const starValue = index + 1;
      const isFilled = displayValue >= starValue;
      const isHalfLeft =
        allowHalf &&
        !isFilled &&
        displayValue >= starValue - 0.5 &&
        displayValue < starValue;
      const isHalfFilledLeft =
        allowHalf &&
        isFilled === false &&
        Math.ceil(displayValue) === starValue &&
        displayValue % 1 !== 0;

      let filled = isFilled;
      let half: 'left' | 'right' | undefined;

      if (isHalfFilledLeft) {
        filled = true;
        half = 'left';
      } else if (isHalfLeft) {
        filled = false;
        half = 'left';
      }

      const starCls = classNames(
        prefixCls('rate-star'),
        filled && prefixCls('rate-star-filled'),
        half && prefixCls('rate-star-half'),
      );

      const customCharacter =
        typeof character === 'function' ? character(index) : character;
      const tooltipText = tooltips?.[index];
      const showTooltip =
        Boolean(tooltipText) &&
        hoverValue !== null &&
        Math.ceil(hoverValue) - 1 === index;

      const renderContent = () => {
        if (customCharacter === undefined) {
          return <StarIcon filled={filled} half={half} />;
        }
        if (half) {
          return (
            <span className={prefixCls('rate-character-wrap')}>
              <span className={prefixCls('rate-character-first')}>
                {customCharacter}
              </span>
              <span className={prefixCls('rate-character-second')}>
                {customCharacter}
              </span>
            </span>
          );
        }
        return (
          <span className={prefixCls('rate-character')}>{customCharacter}</span>
        );
      };

      return (
        <span
          key={index}
          ref={(el) => {
            starRefs.current[index] = el;
          }}
          className={starCls}
          title={tooltipText}
          onMouseMove={(e) => handleMouseMove(e, index)}
          onClick={(e) => handleClick(e, index)}
          role="radio"
          aria-checked={filled}
          aria-label={formatLocaleMessage(locale.rate.starAriaLabel, {
            value: starValue,
          })}
          tabIndex={mergedDisabled ? -1 : 0}
          onKeyDown={(e) => handleStarKeyDown(e, index)}
        >
          {renderContent()}
          {showTooltip && (
            <span className={prefixCls('rate-tooltip')} role="tooltip">
              {tooltipText}
            </span>
          )}
        </span>
      );
    };

    return (
      <div
        ref={ref}
        className={cls}
        style={style}
        role="radiogroup"
        aria-label={ariaLabel ?? locale.rate.ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onMouseLeave={handleMouseLeave}
      >
        {Array.from({ length: count }, (_, i) => renderStar(i))}
      </div>
    );
  },
);

Rate.displayName = 'Rate';
