export interface Material {
  id: string;
  name: string;
  diffusionCoefficient: number;
  description: string;
}

export interface GridConfig {
  width: number;
  height: number;
  cellSize: number;
}

export interface BoundaryConditions {
  top: number;
  bottom: number;
  left: number;
  right: number;
  type: 'dirichlet' | 'neumann';
}

export interface HeatSource {
  x: number;
  y: number;
  temperature: number;
  radius: number;
}

export interface ExperimentConfig {
  id: string;
  name: string;
  createdAt: number;
  grid: GridConfig;
  materialId: string;
  boundaryConditions: BoundaryConditions;
  initialHeatSources: HeatSource[];
  totalSteps: number;
  timeStep: number;
}

export interface TemperatureSnapshot {
  id: string;
  experimentId: string;
  step: number;
  timestamp: number;
  temperatureData: number[][];
  name?: string;
}

export interface ExperimentResult {
  id: string;
  config: ExperimentConfig;
  snapshots: TemperatureSnapshot[];
  isFavorite: boolean;
  completedAt: number;
}

export type SimulationMode = 'idle' | 'running' | 'paused' | 'finished';

export interface BatchQueueItem {
  id: string;
  name: string;
  materialId: string;
  totalSteps: number;
  playbackSpeed: number;
  grid: GridConfig;
  boundaryConditions: BoundaryConditions;
  initialHeatSources: HeatSource[];
  timeStep: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  result?: BatchQueueItemResult;
}

export interface BatchQueueItemResult {
  maxTemperature: number;
  timeElapsed: number;
  success: boolean;
  error?: string;
}

export interface BatchReport {
  id: string;
  createdAt: number;
  items: BatchQueueItem[];
  totalSuccess: number;
  totalFailed: number;
  totalTime: number;
  overallMaxTemp: number;
}
