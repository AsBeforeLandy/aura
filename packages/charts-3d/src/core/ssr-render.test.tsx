// @vitest-environment node
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Scene3D } from './Scene3D';
import { Tooltip3D } from './Tooltip3D';
import { ParticleField } from '../charts/ParticleField';
import { DandelionField } from '../charts/DandelionField';

/**
 * SSR 渲染回归：在无 DOM 的真实 Node 环境用 renderToString 渲染顶层 3D 容器组件。
 * 尺寸测量与 WebGL 上下文初始化全部延迟到浏览器挂载后，渲染期不触碰 window/document。
 */
describe('charts-3d SSR 渲染', () => {
  it('Scene3D 及其视角配置可在 Node 环境安全渲染且不产出 canvas', () => {
    const html = renderToString(
      <Scene3D
        height={400}
        preset="inspection"
        autoRotate
        autoRotateSpeed={0.4}
      >
        {null}
      </Scene3D>,
    );

    expect(html).toContain('height:400px');
    expect(html).not.toContain('<canvas');
    expect(html).not.toContain('aura-scene3d-camera-controls');
  });

  it('Scene3D 开启 showCameraControls 时在 Node SSR 环境安全渲染按钮条', () => {
    const html = renderToString(
      <Scene3D height={400} showCameraControls>
        {null}
      </Scene3D>,
    );

    expect(html).toContain('aura-scene3d-camera-controls');
    expect(html).toContain('复位');
    expect(html).not.toContain('<canvas');
  });

  it('Tooltip3D 可在 Node SSR 环境安全渲染毛玻璃提示框', () => {
    const html = renderToString(
      <Tooltip3D
        visible
        x={120}
        y={160}
        bounds={{ width: 640, height: 400 }}
        title="东京节点"
        items={[{ label: '流量', value: '86 Gbps', color: '#38bdf8' }]}
      />,
    );

    expect(html).toContain('aura-chart3d-tooltip');
    expect(html).toContain('东京节点');
    expect(html).toContain('86 Gbps');
    expect(html).toContain('pointer-events:none');
  });

  it('ParticleField 装饰层可在 Node 环境安全渲染', () => {
    const particleHtml = renderToString(
      <ParticleField height={280} count={80} showLinks />,
    );

    expect(particleHtml).toContain('height:280px');
    expect(particleHtml).not.toContain('<canvas');
  });

  it('DandelionField 可在 Node 环境安全渲染并保留前景内容', () => {
    const html = renderToString(
      <DandelionField height={360}>
        <span>前景文案</span>
      </DandelionField>,
    );

    expect(html).toContain('aura-dandelion-field');
    expect(html).toContain('前景文案');
    expect(html).not.toContain('<canvas');
  });
});
