import React, {
  forwardRef,
  createContext,
  useContext,
  useState,
  useId,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useComponentSize } from '../config-provider';
import { FormDisabledContext } from '../form/disabledContext';
import './index.less';

/* ===== Radio Context（用于 Radio.Group） ===== */

interface RadioGroupContextValue {
  name: string;
  value?: string | number;
  onChange: (value: string | number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  optionType?: 'default' | 'button';
  buttonStyle?: 'outline' | 'solid';
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

/* ===== Radio ===== */

export interface RadioProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  /** 尺寸
   *  @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
}

const RadioBase = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      size,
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
    const groupCtx = useContext(RadioGroupContext);
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);

    const isDisabled = disabled ?? groupCtx?.disabled ?? formDisabled ?? false;
    const resolvedSize = size ?? groupCtx?.size ?? configSize ?? 'md';
    const resolvedName = name ?? groupCtx?.name;

    const [innerChecked, setInnerChecked] = useState(Boolean(defaultChecked));

    // 受控：group > 单独 controlled > 非受控
    let isChecked: boolean;
    let handleChange:
      ((e: React.ChangeEvent<HTMLInputElement>) => void) | undefined;

    if (groupCtx) {
      const val = value as string | number;
      isChecked = groupCtx.value === val;
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled || isChecked) return;
        groupCtx.onChange(val);
        controlledOnChange?.(e);
      };
    } else {
      const isControlled = controlledChecked !== undefined;
      isChecked = isControlled ? !!controlledChecked : innerChecked;
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled || isChecked) return;
        if (!isControlled) setInnerChecked(e.target.checked);
        controlledOnChange?.(e);
      };
    }

    const cls = classNames(
      prefixCls('radio'),
      prefixCls(`radio-${resolvedSize}`),
      isChecked && prefixCls('radio-checked'),
      isDisabled && prefixCls('radio-disabled'),
      className,
    );

    return (
      <label className={cls} style={style}>
        <span className={prefixCls('radio-input-wrapper')}>
          <input
            ref={ref}
            type="radio"
            className={prefixCls('radio-input')}
            checked={isChecked}
            disabled={isDisabled}
            name={resolvedName}
            onChange={handleChange}
            value={value}
            {...rest}
          />
          <span className={prefixCls('radio-inner')} />
        </span>
        {children !== undefined && (
          <span className={prefixCls('radio-label')}>{children}</span>
        )}
      </label>
    );
  },
);

RadioBase.displayName = 'Radio';

/* ===== Radio.Button ===== */

export type RadioButtonProps = RadioProps;

export const RadioButton = forwardRef<HTMLInputElement, RadioButtonProps>(
  (
    {
      size,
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
    const groupCtx = useContext(RadioGroupContext);
    const configSize = useComponentSize();
    const formDisabled = useContext(FormDisabledContext);

    const isDisabled = disabled ?? groupCtx?.disabled ?? formDisabled ?? false;
    const resolvedSize = size ?? groupCtx?.size ?? configSize ?? 'md';
    const resolvedName = name ?? groupCtx?.name;
    const buttonStyle = groupCtx?.buttonStyle ?? 'outline';

    const [innerChecked, setInnerChecked] = useState(Boolean(defaultChecked));

    let isChecked: boolean;
    let handleChange:
      ((e: React.ChangeEvent<HTMLInputElement>) => void) | undefined;

    if (groupCtx) {
      const val = value as string | number;
      isChecked = groupCtx.value === val;
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled || isChecked) return;
        groupCtx.onChange(val);
        controlledOnChange?.(e);
      };
    } else {
      const isControlled = controlledChecked !== undefined;
      isChecked = isControlled ? !!controlledChecked : innerChecked;
      handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isDisabled || isChecked) return;
        if (!isControlled) setInnerChecked(e.target.checked);
        controlledOnChange?.(e);
      };
    }

    const cls = classNames(
      prefixCls('radio-button'),
      prefixCls(`radio-button-${resolvedSize}`),
      prefixCls(`radio-button-${buttonStyle}`),
      isChecked && prefixCls('radio-button-checked'),
      isDisabled && prefixCls('radio-button-disabled'),
      className,
    );

    return (
      <label className={cls} style={style}>
        <input
          ref={ref}
          type="radio"
          className={prefixCls('radio-button-input')}
          checked={isChecked}
          disabled={isDisabled}
          name={resolvedName}
          onChange={handleChange}
          value={value}
          {...rest}
        />
        <span className={prefixCls('radio-button-label')}>{children}</span>
      </label>
    );
  },
);

RadioButton.displayName = 'Radio.Button';

/* ===== Radio.Group ===== */

export interface RadioOptionType {
  label: React.ReactNode;
  value: string | number;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'onChange' | 'defaultValue'
> {
  /** 当前值（受控） */
  value?: string | number;
  /** 默认值（非受控） */
  defaultValue?: string | number;
  /** 选项列表（可选，也可通过 children 自由组合） */
  options?: RadioOptionType[];
  /** 值变化回调 */
  onChange?: (value: string | number) => void;
  /** 排列方向
   *  @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /** 是否禁用整组 */
  disabled?: boolean;
  /** 尺寸 */
  size?: 'sm' | 'md' | 'lg';
  /** 原生 radio 组名称，未传时自动生成以支持方向键切换 */
  name?: string;
  /** 选项展示类型
   *  @default 'default'
   */
  optionType?: 'default' | 'button';
  /** 按钮型单选风格（配合 optionType="button" 或 Radio.Button）
   *  @default 'outline'
   */
  buttonStyle?: 'outline' | 'solid';
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 自定义子元素 */
  children?: React.ReactNode;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  value: controlledValue,
  defaultValue,
  options,
  onChange,
  direction = 'horizontal',
  disabled,
  size,
  name,
  optionType = 'default',
  buttonStyle = 'outline',
  className,
  style,
  children,
  ...rest
}) => {
  const autoId = useId();
  const groupName = name ?? `aura-radio-group-${autoId}`;
  const formDisabled = useContext(FormDisabledContext);
  const configSize = useComponentSize();
  const mergedDisabled = disabled ?? formDisabled ?? false;
  const resolvedSize = size ?? configSize;

  const [internalValue, setInternalValue] = useState<
    string | number | undefined
  >(defaultValue);
  const currentValue =
    controlledValue !== undefined ? controlledValue : internalValue;

  const handleChange = (nextValue: string | number) => {
    if (Object.is(nextValue, currentValue)) return;
    if (controlledValue === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const ctx: RadioGroupContextValue = {
    name: groupName,
    value: currentValue,
    onChange: handleChange,
    disabled: mergedDisabled,
    size: resolvedSize,
    optionType,
    buttonStyle,
  };

  const cls = classNames(
    prefixCls('radio-group'),
    prefixCls(`radio-group-${direction}`),
    optionType === 'button' && prefixCls('radio-group-button'),
    prefixCls(`radio-group-${buttonStyle}`),
    className,
  );

  const OptionComponent = optionType === 'button' ? RadioButton : RadioBase;

  return (
    <RadioGroupContext.Provider value={ctx}>
      <div role="radiogroup" className={cls} style={style} {...rest}>
        {options?.map((opt) => (
          <OptionComponent
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
          >
            {opt.label}
          </OptionComponent>
        ))}
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
};

RadioGroup.displayName = 'RadioGroup';

/* ===== 复合组件导出 ===== */

interface RadioComponent extends React.ForwardRefExoticComponent<
  RadioProps & React.RefAttributes<HTMLInputElement>
> {
  Group: typeof RadioGroup;
  Button: typeof RadioButton;
}

export const Radio = RadioBase as unknown as RadioComponent;
Radio.Group = RadioGroup;
Radio.Button = RadioButton;
