import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { WeightEntry } from '../types';
import { Plus, TrendingDown, Target } from 'lucide-react';

interface WeightChartProps {
  data: WeightEntry[];
  targetWeight: number;
  onAddWeight: (weight: number) => void;
}

const WeightChart: React.FC<WeightChartProps> = ({ data, targetWeight, onAddWeight }) => {
  const [newWeight, setNewWeight] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(newWeight);
    if (!isNaN(w) && w > 0 && w < 300) {
      onAddWeight(w);
      setNewWeight('');
      setIsAdding(false);
    }
  };

  const currentWeight = data.length > 0 ? data[data.length - 1].weight : 0;
  const startWeight = data.length > 0 ? data[0].weight : 0;
  const totalLoss = startWeight - currentWeight;

  return (
    <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800">体重记录</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-3xl font-bold text-slate-900">{currentWeight}</span>
            <span className="text-sm text-slate-500 font-medium">kg</span>
            {totalLoss > 0 && (
                <span className="ml-2 text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full flex items-center gap-1">
                    <TrendingDown size={12} /> {totalLoss.toFixed(1)} kg
                </span>
            )}
          </div>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors"
        >
          <Plus size={20} />
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 flex gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
          <input
            type="number"
            step="0.1"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
            placeholder="输入体重 (kg)"
            className="flex-1 border border-slate-200 rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-200"
            autoFocus
          />
          <button type="submit" className="bg-emerald-500 text-white px-4 py-2 rounded-xl font-medium hover:bg-emerald-600">
            保存
          </button>
        </form>
      )}

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis 
                dataKey="date" 
                tick={{fontSize: 10, fill: '#94a3b8'}} 
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => val.split('-').slice(1).join('/')}
            />
            <YAxis 
                domain={['auto', 'auto']} 
                tick={{fontSize: 10, fill: '#94a3b8'}} 
                axisLine={false}
                tickLine={false}
            />
            <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                labelStyle={{ color: '#64748b', fontSize: '12px' }}
            />
            <ReferenceLine y={targetWeight} stroke="#10b981" strokeDasharray="3 3" label={{ value: '目标', fill: '#10b981', fontSize: 10, position: 'insideTopRight' }} />
            <Line 
                type="monotone" 
                dataKey="weight" 
                stroke="#0f172a" 
                strokeWidth={3} 
                dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} 
                activeDot={{ r: 6, strokeWidth: 0, fill: "#0f172a" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
        <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Target size={16} />
            <span>目标</span>
        </div>
        <span className="font-bold text-slate-800">{targetWeight} kg</span>
      </div>
    </div>
  );
};

export default WeightChart;