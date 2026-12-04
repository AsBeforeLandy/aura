import { createContext, useContext } from 'react';

/** 表单项校验状态 */
export type FormValidateStatus =
  '' | 'success' | 'warning' | 'error' | 'validating';

/** 控件支持的外部校验反馈状态 */
export type FormControlStatus = 'error' | 'warning';

export interface FormItemStatusContextValue {
  status?: FormValidateStatus;
  hasFeedback?: boolean;
  /** 是否在 Form.Item 上下文中 */
  isFormItemInput?: boolean;
}

/**
 * Form.Item 校验状态上下文：让嵌套任意层级的表单控件都能自动读取校验状态
 * （独立成文件以避免控件与 form 之间的循环依赖）。
 */
export const FormItemStatusContext = createContext<FormItemStatusContextValue>(
  {},
);

/** 读取当前所在 Form.Item 的校验状态 */
export function useFormItemStatus(): FormItemStatusContextValue {
  return useContext(FormItemStatusContext);
}

/** 合并控件显式 status 与 Form.Item 注入状态（组件显式传值优先） */
export function resolveControlStatus(
  propStatus?: 'default' | 'error' | 'warning',
  contextStatus?: FormValidateStatus,
): FormControlStatus | undefined {
  if (propStatus === 'error' || propStatus === 'warning') {
    return propStatus;
  }
  if (propStatus === 'default') {
    return undefined;
  }
  if (contextStatus === 'error' || contextStatus === 'warning') {
    return contextStatus;
  }
  return undefined;
}
