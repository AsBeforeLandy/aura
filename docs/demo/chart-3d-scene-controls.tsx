import React, { useState } from 'react';
import {
  Bar3D,
  Scene3D,
  type CameraPresetOption,
} from '@aura-react-comp/charts-3d';

const data = ['A区', 'B区', 'C区', 'D区'].flatMap((zone, zi) =>
  ['Q1', 'Q2', 'Q3', 'Q4'].map((quarter, qi) => ({
    x: quarter,
    z: zone,
    value:
      110 +
      (zi + 1) * 28 +
      qi * 22 +
      Math.round(Math.cos(zi * 1.1 + qi * 0.8) * 40),
  })),
);

/** 交互式视角预设控件：点击右下角按钮平滑切换视角，手动拖拽时立即交还控制权 */
const Demo: React.FC = () => {
  const [activePreset, setActivePreset] = useState<CameraPresetOption | null>(
    null,
  );

  return (
    <div>
      <Scene3D
        height={400}
        showCameraControls
        onCameraPresetChange={setActivePreset}
      >
        <Bar3D data={data} maxHeight={150} cellSize={24} />
      </Scene3D>
      <p
        role="status"
        style={{
          marginTop: 'var(--aura-spacing-3)',
          marginBottom: 0,
          color: 'var(--aura-text-secondary)',
          fontSize: 'var(--aura-font-size-xs)',
        }}
      >
        {activePreset
          ? `当前视角预设：${activePreset.label}（相机位置 [${activePreset.position.join(', ')}]），拖动画面可随时接管视角`
          : '点击画布右下角「复位 / 等轴测 / 正视 / 俯视」平滑切换视角，拖动画面可自由环绕'}
      </p>
    </div>
  );
};

export default Demo;
