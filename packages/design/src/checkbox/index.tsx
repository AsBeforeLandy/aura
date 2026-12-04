import React, {
  forwardRef,
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import './index.less';

/* ===== Checkbox Context（用于 Checkbox.Group） ===== */

interface CheckboxGroupContextValue {
  name?: string;
  value: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(
  null,
);

/* ===== Checkbox ===== */

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  /** 尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /** 半选状态（不确定状态） */
  indeterminate?: boolean;
}

const CheckboxBase = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      size,
      indeterminate = false,
      disabled,
      checked: controlledChecked,
      defaultChecked,
      onChange: controlledOnChange,
      className,
      style,
      children,
      value,
      name,
      ...rest
    },
    ref,
  ) => {
    const groupCtx = useContext(CheckboxGroupContext);
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);

    const isDisabled = disabled ?? groupCtx?.disabled ?? formDisabled ?? false;
    const resolvedSize = size ?? groupCtx?.size ?? configSize ?? 'md';
    const resolvedName = name ?? groupCtx?.name;

    const innerRef = useRef<HTMLInputElement | null>(null);
    const setInputRef = useCallback(
      (node: HTMLInputElement | null) => {
        innerRef.current = node;
        if (node) {
          node.indeterminate = Boolean(indeterminate);
        }
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref, indeterminate],
    );

    useEffect(() => {
      if (innerRef.current) {
        innerRef.current.indeterminate = Boolean(indeterminate);
      }
    }, [indeterminate]);

    const [innerChecked, setInnerChecked] = useState(Boolean(defaultChecked));

    // 受控：group > 单独 controlled > 非受控
    let isChecked: boolean;
    let handleChange:
      ((e: React.ChangeEvent<HTMLInputElement>) => void) | undefined;

    if (groupCtx) {
      const val = value as string | number;
      isChecked = groupCtx.value.includes(val);
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled) return;
        const next = isChecked
          ? groupCtx.value.filter((v) => v !== val)
          : [...groupCtx.value, val];
        groupCtx.onChange(next);
        controlledOnChange?.(e);
      };
    } else {
      const isControlled = controlledChecked !== undefined;
      isChecked = isControlled ? !!controlledChecked : innerChecked;
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled) return;
        if (!isControlled) setInnerChecked(e.target.checked);
        controlledOnChange?.(e);
      };
    }

    const cls = classNames(
      prefixCls('checkbox'),
      prefixCls(`checkbox-${resolvedSize}`),
      isChecked && prefixCls('checkbox-checked'),
      indeterminate && prefixCls('checkbox-indeterminate'),
      isDisabled && prefixCls('checkbox-disabled'),
      className,
    );

    return (
      <label className={cls} style={style}>
        <span className={prefixCls('checkbox-input-wrapper')}>
          <input
            ref={setInputRef}
            type="checkbox"
            className={prefixCls('checkbox-input')}
            checked={isChecked}
            aria-checked={indeterminate ? 'mixed' : undefined}
            disabled={isDisabled}
            name={resolvedName}
            onChange={handleChange}
            value={value}
            {...rest}
          />
          <span className={prefixCls('checkbox-inner')} />
        </span>
        {children !== undefined && (
          <span className={prefixCls('checkbox-label')}>{children}</span>
        )}
      </label>
    );
  },
);

CheckboxBase.displayName = 'Checkbox';

/* ===== Checkbox.Group ===== */

export interface CheckboxOptionType {
  label: React.ReactNode;
  value: string | number;
  disabled?: boolean;
}

export interface CheckboxGroupProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue'
> {
  /** 当前值（受控） */
  value?: (string | number)[];
  /** 默认值（非受控） */
  defaultValue?: (string | number)[];
  /** 选项列表（可选，也可通过 children 自由排版） */
  options?: CheckboxOptionType[];
  /** 值变化回调 */
  onChange?: (value: (string | number)[]) => void;
  /** 排列方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 是否禁用整组 */
  disabled?: boolean;
  /** 尺寸 */
  size?: 'sm' | 'md' | 'lg';
  /** 原生 input[name] 属性，透传给组内所有 Checkbox */
  name?: string;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 自定义子元素 */
  children?: React.ReactNode;
}

export const CheckboxGroup: React.FC<CheckboxGroupProps> = ({
  value: controlledValue,
  defaultValue = [],
  options,
  onChange,
  direction = 'horizontal',
  disabled,
  size,
  name,
  className,
  style,
  children,
  ...rest
}) => {
  const formDisabled = useContext(FormDisabledContext);
  const configSize = useComponentSize();
  const mergedDisabled = disabled ?? formDisabled ?? false;
  const resolvedSize = size ?? configSize;

  const [internalValue, setInternalValue] =
    useState<(string | number)[]>(defaultValue);
  const rawValue =
    controlledValue !== undefined ? controlledValue : internalValue;
  const currentValue = Array.isArray(rawValue) ? rawValue : [];

  const handleChange = (nextValue: (string | number)[]) => {
    if (controlledValue === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const ctx: CheckboxGroupContextValue = {
    name,
    value: currentValue,
    onChange: handleChange,
    disabled: mergedDisabled,
    size: resolvedSize,
  };

  const cls = classNames(
    prefixCls('checkbox-group'),
    prefixCls(`checkbox-group-${direction}`),
    className,
  );

  return (
    <CheckboxGroupContext.Provider value={ctx}>
      <div role="group" className={cls} style={style} {...rest}>
        {options?.map((opt) => (
          <Checkbox key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </Checkbox>
        ))}
        {children}
      </div>
    </CheckboxGroupContext.Provider>
  );
};

CheckboxGroup.displayName = 'CheckboxGroup';

/* ===== 复合组件导出 ===== */

interface CheckboxComponent extends React.ForwardRefExoticComponent<
  CheckboxProps & React.RefAttributes<HTMLInputElement>
> {
  Group: typeof CheckboxGroup;
}

export const Checkbox = CheckboxBase as unknown as CheckboxComponent;
Checkbox.Group = CheckboxGroup;
