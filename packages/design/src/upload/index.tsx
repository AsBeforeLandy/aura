import React, {
  forwardRef,
  useState,
  useRef,
  useCallback,
  useEffect,
  useContext,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import {
  Uploading,
  CheckCircleFilled,
  CloseCircleFilled,
  Close,
  Upload as UploadIcon,
  CloudUpload,
  PicturePlaceholder,
} from '@aura-react-comp/icons';
import { requestUpload } from './request';
import { formatLocaleMessage, useLocale } from '../locale';
import { FormDisabledContext } from '../form/disabledContext';
import './index.less';

/* ===== 类型定义 ===== */

export interface UploadFile {
  uid: string;
  name: string;
  status: 'uploading' | 'done' | 'error';
  /** 上传进度百分比（0 - 100） */
  percent?: number;
  url?: string;
  file?: File;
}

/** 自定义上传的参数：通过 onProgress / onSuccess / onError 回报上传进度与结果 */
export interface CustomRequestOptions {
  file: File;
  action?: string;
  headers?: Record<string, string>;
  name?: string;
  data?: Record<string, string | Blob>;
  withCredentials?: boolean;
  onProgress?: (event: { percent: number }) => void;
  onSuccess: (body?: unknown) => void;
  onError: (error: Error) => void;
}

export interface UploadProps {
  /** 接受的文件类型 */
  accept?: string;
  /** 是否支持多选 */
  multiple?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
  /** 文件大小上限（bytes） */
  maxSize?: number;
  /** 最多可上传的文件数量；为 1 时新选择的文件直接替换 */
  maxCount?: number;
  /** 文件列表展示风格
   *  @default 'text'
   */
  listType?: 'text' | 'picture' | 'picture-card';
  /** 受控文件列表（编辑页回显）；传入后组件不自改状态，更新请以 onChange 返回的列表为准 */
  fileList?: UploadFile[];
  /** 默认文件列表（非受控） */
  defaultFileList?: UploadFile[];
  /**
   * 上传接口地址。
   * 配置后选择文件即发起真实 POST（multipart/form-data），
   * 成功置为 `done`、失败置为 `error`；不配置则保持本地模拟流程。
   */
  action?: string;
  /** 随上传请求附加的请求头（仅在配置了 `action` 时生效） */
  headers?: Record<string, string>;
  /** 发往后台的文件参数名
   *  @default 'file'
   */
  name?: string;
  /** 上传所需额外参数 */
  data?: Record<string, string | Blob>;
  /** 上传请求时是否携带 cookie
   *  @default false
   */
  withCredentials?: boolean;
  /** 文件列表变化回调 */
  onChange?: (fileList: UploadFile[]) => void;
  /** 上传前钩子，返回 false 阻止上传，返回新 File 将替换待上传文件 */
  beforeUpload?: (
    file: File,
  ) => boolean | void | File | Promise<boolean | void | File>;
  /** 点击移除前的钩子，返回 false 阻止移除 */
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  /** 点击文件名（预览）回调 */
  onPreview?: (file: UploadFile) => void;
  /** 自定义上传实现；配置后忽略 action 的内置请求，通过 onProgress / onSuccess / onError 回报状态 */
  customRequest?: (options: CustomRequestOptions) => void;
  /** 自定义触发器元素 */
  children?: React.ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/* ===== 工具函数 ===== */

let uidCounter = 0;
function generateUid(): string {
  return `aura-upload-${Date.now()}-${++uidCounter}`;
}

/** 状态图标 */
const StatusIcon: React.FC<{ status: UploadFile['status'] }> = ({ status }) => {
  if (status === 'uploading') {
    return <Uploading size={16} className={prefixCls('upload-status-icon')} />;
  }
  if (status === 'done') {
    return (
      <CheckCircleFilled
        size={16}
        className={classNames(
          prefixCls('upload-status-icon'),
          prefixCls('upload-status-done'),
        )}
      />
    );
  }
  return (
    <CloseCircleFilled
      size={16}
      className={classNames(
        prefixCls('upload-status-icon'),
        prefixCls('upload-status-error'),
      )}
    />
  );
};

/* ===== 内部共享逻辑（Upload 与 Dragger 共用） ===== */

interface UseUploadCoreOptions {
  disabled?: boolean;
  fileList?: UploadFile[];
  defaultFileList?: UploadFile[];
  maxCount?: number;
  maxSize?: number;
  action?: string;
  headers?: Record<string, string>;
  name?: string;
  data?: Record<string, string | Blob>;
  withCredentials?: boolean;
  onChange?: (fileList: UploadFile[]) => void;
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  beforeUpload?: (
    file: File,
  ) => boolean | void | File | Promise<boolean | void | File>;
  customRequest?: (options: CustomRequestOptions) => void;
}

/**
 * 文件上传核心流：列表受控/非受控、maxCount 收敛、上传编排（customRequest / action / 模拟）。
 * 使用 fileListRef 跟踪最新列表，避免受控并发多文件上传时闭包互相覆写；
 * 同时跟踪并自动释放组件内部创建的 ObjectURL，避免内存泄漏。
 */
function useUploadCore(options: UseUploadCoreOptions) {
  const {
    disabled = false,
    fileList: controlledList,
    defaultFileList,
    maxCount,
    maxSize,
    action,
    headers,
    name,
    data,
    withCredentials,
    onChange,
    onRemove,
    beforeUpload,
    customRequest,
  } = options;

  const isControlled = controlledList !== undefined;
  // 状态值本身不直接读取（渲染读 fileListRef 即时快照），仅用于触发重渲染
  const [, setInternalList] = useState<UploadFile[]>(defaultFileList ?? []);
  // 统一即时快照：受控与非受控模式下的异步 patchFile 均读此引用，解决并发多文件互相覆写问题
  const fileListRef = useRef<UploadFile[]>(
    isControlled ? (controlledList as UploadFile[]) : (defaultFileList ?? []),
  );
  const prevControlledRef = useRef<UploadFile[] | undefined>(controlledList);

  if (isControlled && controlledList !== prevControlledRef.current) {
    fileListRef.current = controlledList as UploadFile[];
    prevControlledRef.current = controlledList;
  }

  // 记录组件内部创建的 objectURL，删除与卸载时精确回收
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrlIfOwned = useCallback((url?: string) => {
    if (url && createdUrlsRef.current.has(url)) {
      if (
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        URL.revokeObjectURL(url);
      }
      createdUrlsRef.current.delete(url);
    }
  }, []);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => {
        if (
          typeof URL !== 'undefined' &&
          typeof URL.revokeObjectURL === 'function'
        ) {
          URL.revokeObjectURL(url);
        }
      });
      urls.clear();
    };
  }, []);

  const currentList = isControlled
    ? (controlledList as UploadFile[])
    : fileListRef.current;

  /** 唯一的列表写入口 */
  const commit = useCallback(
    (next: UploadFile[]) => {
      fileListRef.current = next;
      if (!isControlled) setInternalList(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  /** 按 uid 局部更新单个文件（始终基于 fileListRef 最新快照） */
  const patchFile = useCallback(
    (uid: string, patch: Partial<UploadFile>) => {
      const base = fileListRef.current;
      commit(base.map((f) => (f.uid === uid ? { ...f, ...patch } : f)));
    },
    [commit],
  );

  /** 模拟上传过程（未配置 action / customRequest 时保持原行为，便于演示与测试） */
  const simulateUpload = useCallback(
    (uploadFile: UploadFile) => {
      setTimeout(() => {
        patchFile(uploadFile.uid, { status: 'done' as const, percent: 100 });
      }, 1500);
    },
    [patchFile],
  );

  /** 发起上传：customRequest 优先，其次 action 真实请求，否则定时模拟 */
  const startUpload = useCallback(
    (uploadFile: UploadFile) => {
      if (customRequest && uploadFile.file) {
        customRequest({
          file: uploadFile.file,
          action,
          headers,
          name,
          data,
          withCredentials,
          onProgress: ({ percent }) =>
            patchFile(uploadFile.uid, {
              status: 'uploading' as const,
              percent,
            }),
          onSuccess: () =>
            patchFile(uploadFile.uid, {
              status: 'done' as const,
              percent: 100,
            }),
          onError: () =>
            patchFile(uploadFile.uid, { status: 'error' as const }),
        });
        return;
      }
      if (!action || !uploadFile.file) {
        simulateUpload(uploadFile);
        return;
      }
      requestUpload({
        file: uploadFile.file,
        action,
        headers,
        name,
        data,
        withCredentials,
        onProgress: ({ percent }) =>
          patchFile(uploadFile.uid, { status: 'uploading' as const, percent }),
      })
        .then(() =>
          patchFile(uploadFile.uid, { status: 'done' as const, percent: 100 }),
        )
        .catch(() => patchFile(uploadFile.uid, { status: 'error' as const }));
    },
    [
      customRequest,
      action,
      headers,
      name,
      data,
      withCredentials,
      patchFile,
      simulateUpload,
    ],
  );

  /** 处理选择的文件：maxSize / beforeUpload 过滤与替换 → maxCount 收敛 → 追加并上传 */
  const processFiles = useCallback(
    async (files: FileList | null) => {
      if (disabled || !files || files.length === 0) return;

      const incoming: UploadFile[] = [];
      for (let i = 0; i < files.length; i++) {
        let targetFile = files[i];

        if (maxSize && targetFile.size > maxSize) continue;

        if (beforeUpload) {
          try {
            const result = await beforeUpload(targetFile);
            if (result === false) continue;
            if (result instanceof File) {
              targetFile = result;
            }
          } catch {
            continue;
          }
        }

        const objectUrl = URL.createObjectURL(targetFile);
        createdUrlsRef.current.add(objectUrl);

        incoming.push({
          uid: generateUid(),
          name: targetFile.name,
          status: 'uploading',
          percent: 0,
          file: targetFile,
          url: objectUrl,
        });
      }

      if (incoming.length === 0) return;

      const latestList = fileListRef.current;

      // maxCount 收敛：为 1 时新选择直接替换；否则只保留剩余名额
      let accepted = incoming;
      if (maxCount === 1) {
        accepted = [incoming[0]];
        incoming.slice(1).forEach((f) => revokeUrlIfOwned(f.url));
        latestList.forEach((f) => revokeUrlIfOwned(f.url));
      } else if (maxCount !== undefined) {
        const room = maxCount - latestList.length;
        if (room <= 0) {
          incoming.forEach((f) => revokeUrlIfOwned(f.url));
          return;
        }
        accepted = incoming.slice(0, room);
        incoming.slice(room).forEach((f) => revokeUrlIfOwned(f.url));
      }

      const nextList = maxCount === 1 ? accepted : [...latestList, ...accepted];
      commit(nextList);
      accepted.forEach((f) => startUpload(f));
    },
    [
      disabled,
      maxSize,
      beforeUpload,
      maxCount,
      commit,
      startUpload,
      revokeUrlIfOwned,
    ],
  );

  /** 删除文件；disabled 时禁止删除，onRemove 返回 false 时阻止 */
  const handleRemove = useCallback(
    async (uid: string) => {
      if (disabled) return;
      const latestList = fileListRef.current;
      const file = latestList.find((f) => f.uid === uid);
      if (!file) return;
      if (onRemove) {
        const result = await onRemove(file);
        if (result === false) return;
      }
      revokeUrlIfOwned(file.url);
      commit(fileListRef.current.filter((f) => f.uid !== uid));
    },
    [disabled, onRemove, commit, revokeUrlIfOwned],
  );

  return { fileList: currentList, processFiles, handleRemove };
}

/* ===== Upload 主组件 ===== */

const UploadBase = forwardRef<HTMLDivElement, UploadProps>(
  (
    {
      accept,
      multiple = false,
      disabled,
      maxSize,
      maxCount,
      listType = 'text',
      fileList,
      defaultFileList,
      action,
      headers,
      name,
      data,
      withCredentials,
      onChange,
      beforeUpload,
      onRemove,
      onPreview,
      customRequest,
      children,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const formDisabled = useContext(FormDisabledContext);
    const mergedDisabled = disabled ?? formDisabled ?? false;
    const inputRef = useRef<HTMLInputElement>(null);

    const {
      fileList: currentList,
      processFiles,
      handleRemove,
    } = useUploadCore({
      disabled: mergedDisabled,
      fileList,
      defaultFileList,
      maxCount,
      maxSize,
      action,
      headers,
      name,
      data,
      withCredentials,
      onChange,
      onRemove,
      beforeUpload,
      customRequest,
    });

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        processFiles(e.target.files);
        // 重置 input 以便再次选择相同文件
        if (inputRef.current) inputRef.current.value = '';
      },
      [processFiles],
    );

    /** 点击触发文件选择 */
    const handleClick = useCallback(() => {
      if (mergedDisabled) return;
      inputRef.current?.click();
    }, [mergedDisabled]);

    /* --- className --- */
    const wrapperCls = classNames(
      prefixCls('upload'),
      prefixCls(`upload-${listType}`),
      mergedDisabled && prefixCls('upload-disabled'),
      className,
    );

    /* --- 渲染文件列表项 --- */
    const renderFileItem = (file: UploadFile) => {
      const itemCls = classNames(
        prefixCls('upload-file'),
        prefixCls(`upload-file-${file.status}`),
      );
      const percent =
        typeof file.percent === 'number'
          ? Math.min(100, Math.max(0, file.percent))
          : undefined;

      const nameNode = onPreview ? (
        <span
          className={classNames(
            prefixCls('upload-file-name'),
            prefixCls('upload-file-name-link'),
          )}
          title={file.name}
          onClick={() => onPreview(file)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPreview(file);
            }
          }}
        >
          {file.name}
        </span>
      ) : (
        <span className={prefixCls('upload-file-name')} title={file.name}>
          {file.name}
        </span>
      );

      return (
        <div key={file.uid} className={itemCls}>
          {(listType === 'picture' || listType === 'picture-card') && (
            <div className={prefixCls('upload-file-thumbnail')}>
              {file.url ? (
                <img src={file.url} alt={file.name} />
              ) : (
                <PicturePlaceholder size={24} />
              )}
            </div>
          )}
          <div className={prefixCls('upload-file-main')}>
            <div className={prefixCls('upload-file-info')}>
              {nameNode}
              <StatusIcon status={file.status} />
            </div>
            {file.status === 'uploading' && percent !== undefined && (
              <div
                className={prefixCls('upload-file-progress')}
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={prefixCls('upload-file-progress-bar')}
                  style={{ width: `${percent}%` }}
                />
              </div>
            )}
          </div>
          <button
            type="button"
            className={prefixCls('upload-file-remove')}
            disabled={mergedDisabled}
            onClick={() => {
              if (!mergedDisabled) void handleRemove(file.uid);
            }}
            aria-label={formatLocaleMessage(locale.upload.removeAriaLabel, {
              name: file.name,
            })}
            title={locale.upload.removeTitle}
          >
            <Close size={14} />
          </button>
        </div>
      );
    };

    return (
      <div ref={ref} className={wrapperCls} style={style}>
        <input
          ref={inputRef}
          type="file"
          className={prefixCls('upload-input')}
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          disabled={mergedDisabled}
          aria-hidden="true"
          tabIndex={-1}
        />
        {children !== undefined ? (
          <span
            className={prefixCls('upload-trigger-custom')}
            onClick={handleClick}
          >
            {children}
          </span>
        ) : (
          <button
            type="button"
            className={prefixCls('upload-trigger')}
            onClick={handleClick}
            disabled={mergedDisabled}
            aria-label={locale.upload.triggerAriaLabel}
          >
            <UploadIcon size={16} />
            <span>{locale.upload.triggerText}</span>
          </button>
        )}
        {currentList.length > 0 && (
          <div className={prefixCls('upload-list')} role="list">
            {currentList.map(renderFileItem)}
          </div>
        )}
      </div>
    );
  },
);

UploadBase.displayName = 'Upload';

/* ===== Dragger 子组件 ===== */

export interface DraggerProps extends UploadProps {
  children?: React.ReactNode;
}

const Dragger = forwardRef<HTMLDivElement, DraggerProps>(
  (
    {
      accept,
      multiple = false,
      disabled,
      maxSize,
      maxCount,
      fileList,
      defaultFileList,
      action,
      headers,
      name,
      data,
      withCredentials,
      onChange,
      beforeUpload,
      onRemove,
      onPreview,
      customRequest,
      className,
      style,
      children,
    },
    ref,
  ) => {
    const locale = useLocale();
    const formDisabled = useContext(FormDisabledContext);
    const mergedDisabled = disabled ?? formDisabled ?? false;
    const [isDragOver, setIsDragOver] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const {
      fileList: currentList,
      processFiles,
      handleRemove,
    } = useUploadCore({
      disabled: mergedDisabled,
      fileList,
      defaultFileList,
      maxCount,
      maxSize,
      action,
      headers,
      name,
      data,
      withCredentials,
      onChange,
      onRemove,
      beforeUpload,
      customRequest,
    });

    const handleDragOver = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        if (!mergedDisabled) setIsDragOver(true);
      },
      [mergedDisabled],
    );

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        if (mergedDisabled) return;
        processFiles(e.dataTransfer.files);
      },
      [mergedDisabled, processFiles],
    );

    const handleClick = useCallback(() => {
      if (mergedDisabled) return;
      inputRef.current?.click();
    }, [mergedDisabled]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (mergedDisabled) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      },
      [mergedDisabled],
    );

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        processFiles(e.target.files);
        if (inputRef.current) inputRef.current.value = '';
      },
      [processFiles],
    );

    const wrapperCls = classNames(
      prefixCls('upload-dragger'),
      isDragOver && prefixCls('upload-dragger-hover'),
      mergedDisabled && prefixCls('upload-dragger-disabled'),
      className,
    );

    return (
      <div ref={ref} className={wrapperCls} style={style}>
        <input
          ref={inputRef}
          type="file"
          className={prefixCls('upload-input')}
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          disabled={mergedDisabled}
          aria-hidden="true"
          tabIndex={-1}
        />
        <div
          className={prefixCls('upload-dragger-area')}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          role="button"
          aria-label={locale.upload.draggerAriaLabel}
          aria-disabled={mergedDisabled || undefined}
          tabIndex={mergedDisabled ? -1 : 0}
        >
          {children ?? (
            <>
              <CloudUpload
                size={48}
                className={prefixCls('upload-dragger-icon')}
              />
              <p className={prefixCls('upload-dragger-text')}>
                {locale.upload.draggerText}
              </p>
              <p className={prefixCls('upload-dragger-hint')}>
                {locale.upload.draggerHint}
              </p>
            </>
          )}
        </div>
        {currentList.length > 0 && (
          <div className={prefixCls('upload-list')} role="list">
            {currentList.map((file) => {
              const itemCls = classNames(
                prefixCls('upload-file'),
                prefixCls(`upload-file-${file.status}`),
              );
              const percent =
                typeof file.percent === 'number'
                  ? Math.min(100, Math.max(0, file.percent))
                  : undefined;
              return (
                <div key={file.uid} className={itemCls}>
                  <div className={prefixCls('upload-file-main')}>
                    <div className={prefixCls('upload-file-info')}>
                      <span
                        className={classNames(
                          prefixCls('upload-file-name'),
                          onPreview && prefixCls('upload-file-name-link'),
                        )}
                        title={file.name}
                        onClick={onPreview ? () => onPreview(file) : undefined}
                        role={onPreview ? 'button' : undefined}
                      >
                        {file.name}
                      </span>
                      <StatusIcon status={file.status} />
                    </div>
                    {file.status === 'uploading' && percent !== undefined && (
                      <div
                        className={prefixCls('upload-file-progress')}
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={prefixCls('upload-file-progress-bar')}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className={prefixCls('upload-file-remove')}
                    disabled={mergedDisabled}
                    onClick={() => {
                      if (!mergedDisabled) void handleRemove(file.uid);
                    }}
                    aria-label={formatLocaleMessage(
                      locale.upload.removeAriaLabel,
                      { name: file.name },
                    )}
                  >
                    <Close size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  },
);

Dragger.displayName = 'Upload.Dragger';

/* ===== 复合组件 ===== */

interface UploadCompound extends React.ForwardRefExoticComponent<
  UploadProps & React.RefAttributes<HTMLDivElement>
> {
  Dragger: typeof Dragger;
}

const Upload = UploadBase as unknown as UploadCompound;
Upload.Dragger = Dragger;

export { Upload, Dragger };
export default Upload;
