import { useCallback, useRef } from 'react';
import useSimulationStore from '../store/useSimulationStore';
import { HeatDiffusionEngine } from '../engine/HeatDiffusion';
import api from '../services/api';
import type { BatchQueueItem, BatchReport, BatchQueueItemResult } from '@shared/types';

function getMaxTemperature(data: number[][]): number {
  let max = -Infinity;
  for (const row of data) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

export function useBatchQueue() {
  const cancelRef = useRef(false);
  const runningRef = useRef(false);

  const {
    batchQueue,
    batchRunning,
    batchReports,
    currentBatchItemId,
    materials,
    setBatchQueue,
    updateBatchQueueItem,
    setBatchRunning,
    addBatchReport,
    setCurrentBatchItemId,
    setBatchReports,
    setGrid,
    setBoundaryConditions,
    setMaterialId,
    setInitialHeatSources,
    setTotalSteps,
    setPlaybackSpeed,
    setCurrentTemperature,
    setCurrentStep,
    setMode,
    addBatchQueueItem,
    removeBatchQueueItem,
    clearBatchQueue,
  } = useSimulationStore();

  const runSingleItem = useCallback(
    (item: BatchQueueItem): Promise<BatchQueueItemResult> => {
      return new Promise((resolve) => {
        const material = materials.find((m) => m.id === item.materialId);
        const diffusionCoefficient = material?.diffusionCoefficient ?? 14e-6;

        const engine = new HeatDiffusionEngine(
          item.grid,
          diffusionCoefficient,
          item.boundaryConditions,
          item.initialHeatSources,
          item.timeStep
        );

        setGrid(item.grid);
        setBoundaryConditions(item.boundaryConditions);
        setMaterialId(item.materialId);
        setInitialHeatSources(item.initialHeatSources);
        setTotalSteps(item.totalSteps);
        setPlaybackSpeed(item.playbackSpeed);
        setMode('running');

        const initialTemp = engine.getTemperatureData();
        setCurrentTemperature(initialTemp);
        setCurrentStep(0);

        const startTime = performance.now();
        let maxTemp = getMaxTemperature(initialTemp);
        let currentStep = 0;
        let stopped = false;

        const stepsPerFrame = Math.max(1, Math.floor(item.playbackSpeed / 60));

        const tick = () => {
          if (cancelRef.current || stopped) {
            if (!stopped) {
              setMode('idle');
            }
            resolve({
              maxTemperature: maxTemp,
              timeElapsed: (performance.now() - startTime) / 1000,
              success: false,
              error: '已取消',
            });
            return;
          }

          for (let i = 0; i < stepsPerFrame; i++) {
            if (currentStep >= item.totalSteps) break;
            const tempData = engine.step();
            currentStep++;
            const frameMax = getMaxTemperature(tempData);
            if (frameMax > maxTemp) maxTemp = frameMax;

            if (i === stepsPerFrame - 1 || currentStep >= item.totalSteps) {
              setCurrentTemperature(tempData);
              setCurrentStep(currentStep);
            }
          }

          if (currentStep >= item.totalSteps) {
            stopped = true;
            setMode('finished');
            resolve({
              maxTemperature: maxTemp,
              timeElapsed: (performance.now() - startTime) / 1000,
              success: true,
            });
            return;
          }

          requestAnimationFrame(tick);
        };

        requestAnimationFrame(tick);
      });
    },
    [
      materials,
      setGrid,
      setBoundaryConditions,
      setMaterialId,
      setInitialHeatSources,
      setTotalSteps,
      setPlaybackSpeed,
      setCurrentTemperature,
      setCurrentStep,
      setMode,
    ]
  );

  const startBatch = useCallback(async () => {
    if (runningRef.current) return;
    const items = useSimulationStore.getState().batchQueue;
    if (items.length === 0) return;

    cancelRef.current = false;
    runningRef.current = true;
    setBatchRunning(true);

    const batchStartTime = performance.now();
    const pendingItemIds = items
      .filter((i) => i.status === 'pending')
      .map((i) => i.id);

    for (const item of items) {
      if (cancelRef.current) break;

      if (item.status === 'completed' || item.status === 'failed') continue;

      setCurrentBatchItemId(item.id);
      updateBatchQueueItem(item.id, { status: 'running' });

      try {
        const result = await runSingleItem(item);
        updateBatchQueueItem(item.id, {
          status: result.success ? 'completed' : 'failed',
          result,
        });
      } catch (error) {
        updateBatchQueueItem(item.id, {
          status: 'failed',
          result: {
            maxTemperature: 0,
            timeElapsed: 0,
            success: false,
            error: error instanceof Error ? error.message : '未知错误',
          },
        });
      }
    }

    setCurrentBatchItemId(null);
    runningRef.current = false;
    setBatchRunning(false);
    setMode('idle');

    const finalItems = useSimulationStore.getState().batchQueue;
    const executedItems = finalItems.filter((i) =>
      pendingItemIds.includes(i.id)
    );
    const totalSuccess = executedItems.filter(
      (i) => i.status === 'completed'
    ).length;
    const totalFailed = executedItems.filter(
      (i) => i.status === 'failed'
    ).length;
    const totalTime = (performance.now() - batchStartTime) / 1000;
    const overallMaxTemp = executedItems.reduce((max, i) => {
      const itemMax = i.result?.maxTemperature ?? 0;
      return itemMax > max ? itemMax : max;
    }, 0);

    const report: BatchReport = {
      id: `batch_${Date.now()}`,
      createdAt: Date.now(),
      items: executedItems,
      totalSuccess,
      totalFailed,
      totalTime,
      overallMaxTemp,
    };

    try {
      await api.batchReports.create(report);
    } catch (e) {
      console.error('保存报告失败:', e);
    }

    addBatchReport(report);
  }, [
    runSingleItem,
    setBatchRunning,
    setCurrentBatchItemId,
    updateBatchQueueItem,
    setMode,
    addBatchReport,
  ]);

  const cancelBatch = useCallback(() => {
    cancelRef.current = true;
    runningRef.current = false;
    setBatchRunning(false);
    setCurrentBatchItemId(null);
    setMode('idle');
  }, [setBatchRunning, setCurrentBatchItemId, setMode]);

  const safeAddBatchQueueItem = useCallback(
    (item: BatchQueueItem) => {
      if (runningRef.current) return;
      addBatchQueueItem(item);
    },
    [addBatchQueueItem]
  );

  const safeRemoveBatchQueueItem = useCallback(
    (id: string) => {
      if (runningRef.current) return;
      removeBatchQueueItem(id);
    },
    [removeBatchQueueItem]
  );

  const safeClearBatchQueue = useCallback(() => {
    if (runningRef.current) return;
    clearBatchQueue();
  }, [clearBatchQueue]);

  const loadReports = useCallback(async () => {
    try {
      const reports = await api.batchReports.getAll();
      setBatchReports(reports);
    } catch (e) {
      console.error('加载报告失败:', e);
    }
  }, [setBatchReports]);

  return {
    batchQueue,
    batchRunning,
    batchReports,
    currentBatchItemId,
    startBatch,
    cancelBatch,
    loadReports,
    addBatchQueueItem: safeAddBatchQueueItem,
    removeBatchQueueItem: safeRemoveBatchQueueItem,
    clearBatchQueue: safeClearBatchQueue,
  };
}

export default useBatchQueue;
