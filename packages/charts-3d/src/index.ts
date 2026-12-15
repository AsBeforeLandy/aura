export {
  Scene3D,
  useScene,
  getScenePresetConfig,
  DEFAULT_CAMERA_PRESETS,
  resolveCameraPreset,
  resolveScenePerformance,
} from './core/Scene3D';
export type {
  Scene3DProps,
  SceneContextValue,
  ScenePreset,
  CameraPresetOption,
  Vector3Tuple,
  ScenePerformance,
  ScenePerformanceOptions,
  ResolvedScenePerformance,
} from './core/Scene3D';
export { Tooltip3D, computeTooltip3DPosition } from './core/Tooltip3D';
export type {
  Tooltip3DProps,
  Tooltip3DItem,
  Tooltip3DBounds,
  Tooltip3DOffset,
  Tooltip3DPositionOptions,
  Tooltip3DPositionResult,
} from './core/Tooltip3D';
export { useThemeVersion, readTokenColor } from './core/useThemeVersion';
export { useChart3DSync } from './core/useChart3DSync';
export type { UseChart3DSyncResult } from './core/useChart3DSync';
export { ColorBandLegend, CategoryLegend } from './core/SceneLegend';
export type {
  ColorBandLegendProps,
  CategoryLegendItem,
  CategoryLegendProps,
} from './core/SceneLegend';
export { Bar3D } from './charts/Bar3D';
export type { Bar3DProps, Bar3DDataItem } from './charts/Bar3D';
export { Scatter3D, buildScatterModel } from './charts/Scatter3D';
export type { Scatter3DProps, Scatter3DPoint } from './charts/Scatter3D';
export {
  Surface3D,
  buildSurfaceGeometryData,
  sampleGradient,
} from './charts/Surface3D';
export type { Surface3DProps, SurfaceGeometryData } from './charts/Surface3D';
export { ParticleField } from './charts/ParticleField';
export type { ParticleFieldProps } from './charts/ParticleField';
export { AuroraWave3D } from './charts/AuroraWave3D';
export type { AuroraWave3DProps } from './charts/AuroraWave3D';
export {
  resolveAuroraPalette,
  resolveAuroraQuality,
  computeAuroraWaveHeight,
} from './core/aurora-wave';
export type {
  AuroraPalette,
  AuroraQuality,
  AuroraThemeMode,
  AuroraPerformance,
} from './core/aurora-wave';
export {
  DandelionField,
  initDandelion,
  advanceDandelion,
  computeStemFlex,
  triggerWindGust,
  regatherDandelion,
  normalizeWindDirection,
  buildStemCurvePoints,
  buildStemMeshData,
  buildBractsGeometryData,
  buildPappusLinePositions,
} from './charts/DandelionField';
export type {
  DandelionFieldProps,
  DandelionBounds,
  DandelionMeshData,
  DandelionSimulation,
  DandelionWindOptions,
  StemFlexState,
} from './charts/DandelionField';
export { Voxel3D } from './charts/Voxel3D';
export type { Voxel3DProps } from './charts/Voxel3D';
export { Pie3D, buildPie3DModel } from './charts/Pie3D';
export type {
  Pie3DProps,
  Pie3DDatum,
  Pie3DModel,
  Pie3DModelOptions,
  Pie3DSlice,
} from './charts/Pie3D';
export { Ribbon3D, buildRibbon3DModel } from './charts/Ribbon3D';
export type {
  Ribbon3DProps,
  Ribbon3DSeries,
  Ribbon3DPoint,
  Ribbon3DGeometryData,
  Ribbon3DModel,
  Ribbon3DModelOptions,
  Ribbon3DModelSeries,
} from './charts/Ribbon3D';
export { Funnel3D, buildFunnel3DModel } from './charts/Funnel3D';
export type {
  Funnel3DProps,
  Funnel3DStage,
  Funnel3DVariant,
  Funnel3DShape,
  Funnel3DModel,
  Funnel3DModelOptions,
  Funnel3DModelStage,
} from './charts/Funnel3D';
export { Radar3D, buildRadar3DModel } from './charts/Radar3D';
export type {
  Radar3DProps,
  Radar3DIndicator,
  Radar3DSeries,
  Radar3DPoint,
  Radar3DModel,
  Radar3DModelIndicator,
  Radar3DModelOptions,
  Radar3DModelSeries,
} from './charts/Radar3D';
export {
  Globe3D,
  GLOBE_TEXTURE_FILES,
  buildArcTubes,
  buildGlobeModel,
  buildSphereDots,
  isSafeTextureUrl,
  latLngToVector3,
  resolveGlobeTextures,
  sampleArcPosition,
} from './charts/Globe3D';
export type {
  Globe3DProps,
  Globe3DPoint,
  Globe3DArc,
  Globe3DArcTubeData,
  Globe3DModel,
  Globe3DModelPoint,
  Globe3DModelArc,
  Globe3DTextures,
  GlobeTextureValue,
  ResolvedGlobeTextures,
} from './charts/Globe3D';
export { Network3D, buildNetworkModel } from './charts/Network3D';
export type {
  Network3DProps,
  Network3DNode,
  Network3DLink,
  Network3DLayout,
  Network3DModel,
  Network3DModelNode,
  Network3DModelLink,
  Network3DModelOptions,
} from './charts/Network3D';
export {
  buildVoxelModel,
  buildVoxelTransforms,
  type VoxelDatum,
  type VoxelModel,
  type VoxelInstance,
} from './core/voxel';
export {
  MULTIHUE_HUES,
  SERIES_ORDER,
  CONTINUOUS_ORDER,
  seriesColor,
  continuousColor,
} from './theme/multihue';
export type { MultihueHue, MultihueLevel } from './theme/multihue';
export {
  initParticles,
  advanceParticles,
  collectLinks,
  type ParticleBounds,
} from './core/particles';
export {
  projectToScreen,
  scaleBarHeights,
  normalizeRatio,
} from './core/projection';
export type { ScreenPoint } from './core/projection';
