import { useEffect, useState } from 'react';
import ConfigPanel from '@/components/ConfigPanel';
import HeatCanvas from '@/components/HeatCanvas';
import ControlBar from '@/components/ControlBar';
import Timeline from '@/components/Timeline';
import ExperimentPanel from '@/components/ExperimentPanel';
import BatchQueuePanel from '@/components/BatchQueuePanel';
import useSimulationStore from '@/store/useSimulationStore';
import api from '@/services/api';
import { Flame, FileText, ListOrdered } from 'lucide-react';

export default function Home() {
  const {
    setMaterials,
    setExperiments,
    setFavorites,
    setSnapshots,
    currentExperimentId,
  } = useSimulationStore();

  const [rightPanel, setRightPanel] = useState<'experiments' | 'batch'>('experiments');

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [materials, experiments, favorites] = await Promise.all([
          api.materials.getAll(),
          api.experiments.getAll(),
          api.favorites.getAll(),
        ]);
        
        setMaterials(materials);
        setExperiments(experiments);
        setFavorites(favorites);
      } catch (error) {
        console.error('加载初始数据失败:', error);
      }
    };

    loadInitialData();
  }, [setMaterials, setExperiments, setFavorites]);

  useEffect(() => {
    if (currentExperimentId) {
      const loadSnapshots = async () => {
        try {
          const snapshots = await api.snapshots.getByExperiment(currentExperimentId);
          setSnapshots(snapshots);
        } catch (error) {
          console.error('加载快照失败:', error);
        }
      };
      loadSnapshots();
    }
  }, [currentExperimentId, setSnapshots]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 overflow-hidden">
      <header className="h-14 bg-slate-900/95 backdrop-blur-sm border-b border-slate-700 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">热扩散实验室</h1>
            <p className="text-xs text-slate-400">Heat Diffusion Simulator</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <div className="flex gap-1 bg-slate-800 rounded-lg p-1">
            <button
              onClick={() => setRightPanel('experiments')}
              className={`flex items-center gap-1.5 py-1 px-2.5 rounded-md text-xs font-medium transition-all ${
                rightPanel === 'experiments'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              实验管理
            </button>
            <button
              onClick={() => setRightPanel('batch')}
              className={`flex items-center gap-1.5 py-1 px-2.5 rounded-md text-xs font-medium transition-all ${
                rightPanel === 'batch'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              批量队列
            </button>
          </div>
          <span className="px-2 py-1 bg-slate-800 rounded-md">v1.0.0</span>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <ConfigPanel />

        <div className="flex-1 flex flex-col overflow-hidden">
          <HeatCanvas />
          <Timeline />
          <ControlBar />
        </div>

        {rightPanel === 'experiments' ? <ExperimentPanel /> : <BatchQueuePanel />}
      </div>
    </div>
  );
}
