import React, { useState } from 'react';
import { ArtifactPanel } from '@aura-react-comp/x';

const HTML_DOC = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: system-ui, sans-serif; padding: 24px; margin: 0; }
      .card { padding: 16px; border: 1px solid #e5e7eb; border-radius: 10px; }
      button { margin-top: 12px; padding: 6px 14px; border-radius: 6px; border: 1px solid #7c3aed; background: #7c3aed; color: #fff; cursor: pointer; }
    </style>
  </head>
  <body>
    <div class="card">
      <h3>HTML 沙箱交互示例</h3>
      <p>当前计数：<strong id="count">0</strong></p>
      <button id="btn" type="button">点我加一</button>
    </div>
    <script>
      let n = 0;
      document.getElementById('btn').addEventListener('click', () => {
        n += 1;
        document.getElementById('count').textContent = String(n);
      });
    </script>
  </body>
</html>`;

/** HTML 沙箱预览：支持预览/源码切换、下载、全屏与关闭重开 */
export default () => {
  const [visible, setVisible] = useState(true);

  if (!visible) {
    return (
      <button type="button" onClick={() => setVisible(true)}>
        重新打开 HTML 预览面板
      </button>
    );
  }

  return (
    <ArtifactPanel
      title="交互式计数器原型"
      subtitle="sandbox=allow-scripts · index.html"
      type="html"
      content={HTML_DOC}
      downloadable
      filename="counter.html"
      onClose={() => setVisible(false)}
    />
  );
};
