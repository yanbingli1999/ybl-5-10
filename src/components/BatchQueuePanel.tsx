import React, { useState, useEffect } from 'react';
import {
  ListOrdered,
  Plus,
  Trash2,
  Play,
  X,
  FileBarChart,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';
import useBatchQueue from '../hooks/useBatchQueue';
import type { BatchQueueItem, BatchReport } from '@shared/types';

const BatchQueuePanel: React.FC = () => {
  const {
    batchQueue,
    batchRunning,
    batchReports,
    currentBatchItemId,
    startBatch,
    cancelBatch,
    loadReports,
    addBatchQueueItem,
    removeBatchQueueItem,
    clearBatchQueue,
  } = useBatchQueue();

  const { materials, grid, boundaryConditions, initialHeatSources, timeStep } =
    useSimulationStore();

  const [activeTab, setActiveTab] = useState<'queue' | 'add' | 'reports'>(
    'queue'
  );
  const [newItem, setNewItem] = useState({
    name: '',
    materialId: 'copper',
    totalSteps: 500,
    playbackSpeed: 60,
  });
  const [expandedReport, setExpandedReport] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleAddItem = () => {
    if (!newItem.name.trim()) return;
    const material = materials.find((m) => m.id === newItem.materialId);
    const item: BatchQueueItem = {
      id: `bq_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: newItem.name.trim(),
      materialId: newItem.materialId,
      totalSteps: newItem.totalSteps,
      playbackSpeed: newItem.playbackSpeed,
      grid: { ...grid },
      boundaryConditions: { ...boundaryConditions },
      initialHeatSources: initialHeatSources.map((s) => ({ ...s })),
      timeStep,
      status: 'pending',
    };
    addBatchQueueItem(item);
    setNewItem((prev) => ({
      ...prev,
      name: '',
    }));
    setActiveTab('queue');
  };

  const handleQuickAdd = (materialId: string) => {
    const material = materials.find((m) => m.id === materialId);
    const item: BatchQueueItem = {
      id: `bq_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: `${material?.name ?? materialId}实验`,
      materialId,
      totalSteps: newItem.totalSteps,
      playbackSpeed: newItem.playbackSpeed,
      grid: { ...grid },
      boundaryConditions: { ...boundaryConditions },
      initialHeatSources: initialHeatSources.map((s) => ({ ...s })),
      timeStep,
      status: 'pending',
    };
    addBatchQueueItem(item);
  };

  const pendingCount = batchQueue.filter((i) => i.status === 'pending').length;
  const completedCount = batchQueue.filter(
    (i) => i.status === 'completed'
  ).length;
  const failedCount = batchQueue.filter((i) => i.status === 'failed').length;

  const getStatusIcon = (status: BatchQueueItem['status']) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-3.5 h-3.5 text-slate-400" />;
      case 'running':
        return <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />;
      case 'completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />;
      case 'failed':
        return <XCircle className="w-3.5 h-3.5 text-red-400" />;
    }
  };

  const getStatusLabel = (status: BatchQueueItem['status']) => {
    switch (status) {
      case 'pending':
        return '等待中';
      case 'running':
        return '运行中';
      case 'completed':
        return '已完成';
      case 'failed':
        return '失败';
    }
  };

  const renderReport = (report: BatchReport) => {
    const isExpanded = expandedReport === report.id;
    return (
      <div
        key={report.id}
        className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden"
      >
        <div
          className="p-3 cursor-pointer flex items-center justify-between hover:bg-slate-800/80 transition-colors"
          onClick={() => setExpandedReport(isExpanded ? null : report.id)}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <FileBarChart className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-slate-200">
                队列报告
              </span>
              <span className="text-xs text-slate-500">
                {new Date(report.createdAt).toLocaleString('zh-CN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <div className="flex gap-3 mt-1 text-xs">
              <span className="text-green-400">
                ✓ {report.totalSuccess} 成功
              </span>
              <span className="text-red-400">
                ✗ {report.totalFailed} 失败
              </span>
              <span className="text-slate-400">
                耗时 {report.totalTime.toFixed(1)}s
              </span>
            </div>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </div>
        {isExpanded && (
          <div className="border-t border-slate-700 p-3 space-y-2">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-slate-900/60 rounded-lg p-2 text-center">
                <div className="text-slate-400">总耗时</div>
                <div className="text-lg font-bold text-cyan-400">
                  {report.totalTime.toFixed(1)}s
                </div>
              </div>
              <div className="bg-slate-900/60 rounded-lg p-2 text-center">
                <div className="text-slate-400">成功率</div>
                <div className="text-lg font-bold text-green-400">
                  {report.items.length > 0
                    ? (
                        (report.totalSuccess / report.items.length) *
                        100
                      ).toFixed(0)
                    : 0}
                  %
                </div>
              </div>
              <div className="bg-slate-900/60 rounded-lg p-2 text-center">
                <div className="text-slate-400">最高温</div>
                <div className="text-lg font-bold text-orange-400">
                  {report.overallMaxTemp.toFixed(1)}°
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              {report.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 text-xs bg-slate-900/40 rounded-lg px-2 py-1.5"
                >
                  {getStatusIcon(item.status)}
                  <span className="text-slate-300 flex-1 truncate">
                    {item.name}
                  </span>
                  {item.result && (
                    <>
                      <span className="text-slate-500">
                        {item.result.timeElapsed.toFixed(1)}s
                      </span>
                      <span className="text-orange-400">
                        {item.result.maxTemperature.toFixed(1)}°
                      </span>
                    </>
                  )}
                  {item.result?.error && (
                    <span className="text-red-400 truncate max-w-24">
                      {item.result.error}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-80 bg-slate-900/95 backdrop-blur-sm border-l border-slate-700 h-full flex flex-col">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          <ListOrdered className="w-5 h-5 text-cyan-400" />
          批量运行队列
        </h2>
        <div className="flex gap-1 mt-3 bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
              activeTab === 'queue'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            队列 ({batchQueue.length})
          </button>
          <button
            onClick={() => setActiveTab('add')}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
              activeTab === 'add'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            添加任务
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
              activeTab === 'reports'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            报告 ({batchReports.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {activeTab === 'queue' && (
          <>
            {batchQueue.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <ListOrdered className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm">队列为空</p>
                <p className="text-xs mt-1">点击"添加任务"配置实验</p>
              </div>
            ) : (
              <>
                {batchQueue.map((item, index) => (
                  <div
                    key={item.id}
                    className={`bg-slate-800/50 rounded-xl p-3 border transition-all ${
                      currentBatchItemId === item.id
                        ? 'border-blue-500/60 shadow-lg shadow-blue-500/10'
                        : item.status === 'completed'
                        ? 'border-green-500/30'
                        : item.status === 'failed'
                        ? 'border-red-500/30'
                        : 'border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5">{getStatusIcon(item.status)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-500 font-mono">
                            #{index + 1}
                          </span>
                          <h4 className="text-sm font-medium text-slate-200 truncate">
                            {item.name}
                          </h4>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          <span className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded">
                            {materials.find((m) => m.id === item.materialId)
                              ?.name ?? item.materialId}
                          </span>
                          <span className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded">
                            {item.totalSteps} 步
                          </span>
                          <span className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded">
                            ×{item.playbackSpeed}
                          </span>
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${
                              item.status === 'completed'
                                ? 'bg-green-900/50 text-green-400'
                                : item.status === 'running'
                                ? 'bg-blue-900/50 text-blue-400'
                                : item.status === 'failed'
                                ? 'bg-red-900/50 text-red-400'
                                : 'bg-slate-700 text-slate-400'
                            }`}
                          >
                            {getStatusLabel(item.status)}
                          </span>
                        </div>
                        {item.result && (
                          <div className="mt-2 text-xs text-slate-400 space-y-0.5">
                            <div className="flex justify-between">
                              <span>耗时</span>
                              <span className="font-mono text-slate-300">
                                {item.result.timeElapsed.toFixed(2)}s
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>最高温</span>
                              <span className="font-mono text-orange-400">
                                {item.result.maxTemperature.toFixed(1)}°C
                              </span>
                            </div>
                            {item.result.error && (
                              <div className="text-red-400 truncate">
                                {item.result.error}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {!batchRunning && item.status === 'pending' && (
                        <button
                          onClick={() => removeBatchQueueItem(item.id)}
                          className="p-1 hover:bg-red-500/20 rounded text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="pt-2 border-t border-slate-700">
                  <div className="flex gap-2 text-xs text-slate-400 mb-3">
                    <span>等待: {pendingCount}</span>
                    <span>完成: {completedCount}</span>
                    <span>失败: {failedCount}</span>
                  </div>
                  <div className="flex gap-2">
                    {batchRunning ? (
                      <button
                        onClick={cancelBatch}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-500/90 hover:bg-red-500 text-white rounded-xl transition-all text-sm font-medium"
                      >
                        <X className="w-4 h-4" />
                        取消队列
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={startBatch}
                          disabled={pendingCount === 0}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-cyan-500/90 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all text-sm font-medium shadow-lg shadow-cyan-500/20"
                        >
                          <Play className="w-4 h-4" />
                          开始运行
                        </button>
                        <button
                          onClick={clearBatchQueue}
                          disabled={batchQueue.length === 0}
                          className="flex items-center justify-center gap-1 py-2.5 px-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-xl transition-all text-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'add' && (
          <div className="space-y-4">
            {batchRunning && (
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                队列运行中，无法添加新任务
              </div>
            )}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">任务名称</label>
                <input
                  type="text"
                  value={newItem.name}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="输入实验名称"
                  disabled={batchRunning}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 text-sm placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-400">材料</label>
                <select
                  value={newItem.materialId}
                  onChange={(e) =>
                    setNewItem((prev) => ({
                      ...prev,
                      materialId: e.target.value,
                    }))
                  }
                  disabled={batchRunning}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>总步数</span>
                  <span className="font-mono">{newItem.totalSteps}</span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="2000"
                  step="100"
                  value={newItem.totalSteps}
                  onChange={(e) =>
                    setNewItem((prev) => ({
                      ...prev,
                      totalSteps: Number(e.target.value),
                    }))
                  }
                  disabled={batchRunning}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>播放速度 (步/秒)</span>
                  <span className="font-mono">{newItem.playbackSpeed}</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="300"
                  step="10"
                  value={newItem.playbackSpeed}
                  onChange={(e) =>
                    setNewItem((prev) => ({
                      ...prev,
                      playbackSpeed: Number(e.target.value),
                    }))
                  }
                  disabled={batchRunning}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <button
              onClick={handleAddItem}
              disabled={!newItem.name.trim() || batchRunning}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-cyan-500/90 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all text-sm font-medium shadow-lg shadow-cyan-500/20"
            >
              <Plus className="w-4 h-4" />
              加入队列
            </button>

            <div className="pt-2 border-t border-slate-700">
              <p className="text-xs text-slate-500 mb-2">快速添加（当前配置 + 不同材料）</p>
              <div className="space-y-1.5">
                {materials.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleQuickAdd(m.id)}
                    disabled={batchRunning}
                    className="w-full flex items-center gap-2 py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-slate-200">{m.name}</span>
                    <span className="text-xs text-slate-500 ml-auto">
                      {newItem.totalSteps}步 ×{newItem.playbackSpeed}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <>
            {batchReports.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <FileBarChart className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm">暂无队列报告</p>
                <p className="text-xs mt-1">运行完批量队列后自动生成</p>
              </div>
            ) : (
              batchReports.map((report) => renderReport(report))
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BatchQueuePanel;
