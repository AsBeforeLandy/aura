import React from 'react';
import { ToolCallCard } from '@aura-react-comp/x';

/** 基础多状态展示：覆盖执行中、已完成、等待中与失败状态 */
export default () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      maxWidth: 640,
    }}
  >
    <ToolCallCard
      name="search_docs"
      title="检索设计令牌文档"
      status="success"
      duration={320}
      defaultExpanded
      args={{ query: 'aura tokens', topK: 5 }}
      result={{ matched: 3, topFile: 'packages/design/src/theme/tokens.css' }}
    />
    <ToolCallCard
      name="run_vitest"
      title="运行单元测试套件"
      status="running"
      args={{ target: 'packages/x' }}
    />
    <ToolCallCard
      name="build_artifacts"
      title="构建 ESM 产物"
      status="pending"
      duration={1480}
    />
    <ToolCallCard
      name="fetch_remote_schema"
      title="拉取远端接口定义"
      status="error"
      duration={2350}
      args={{ endpoint: 'https://api.example.com/openapi.json' }}
      error="请求超时（504 Gateway Timeout），请检查网络代理配置。"
    />
  </div>
);
