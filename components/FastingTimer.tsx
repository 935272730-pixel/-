import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Square, Utensils, Moon, Flame, Edit2, X, History, Clock, Check } from 'lucide-react';
import { FastingStatus, FastingState } from '../types';

interface FastingTimerProps {
  fastingState: FastingState;
  setFastingState: React.Dispatch<React.SetStateAction<FastingState>>;
  fastingGoalHours: number;
}

const FastingTimer: React.FC<FastingTimerProps> = ({ fastingState, setFastingState, fastingGoalHours }) => {
  const [elapsed, setElapsed] = useState(0);
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState("");
  const [showAdjustments, setShowAdjustments] = useState(false);
  
  // Use ref for the input to prevent re-renders from resetting the value while typing/sliding
  const startTimeInputRef = useRef<HTMLInputElement>(null);

  const fastingDuration = fastingGoalHours;
  const eatingDuration = 24 - fastingGoalHours;

  const calculateProgress = useCallback(() => {
    if (!fastingState.startTime) {
      setElapsed(0);
      setProgress(0);
      setTimeLeft("准备开始");
      return;
    }

    const now = Date.now();
    const start = fastingState.startTime;
    const diffMs = now - start;
    const diffHours = diffMs / (1000 * 60 * 60);

    const targetHours = fastingState.status === FastingStatus.FASTING
      ? fastingDuration
      : eatingDuration;

    const percentage = Math.min((diffHours / targetHours) * 100, 100);
    
    setElapsed(diffMs);
    setProgress(percentage);

    const remainingMs = (targetHours * 60 * 60 * 1000) - diffMs;
    if (remainingMs > 0) {
      const h = Math.floor(remainingMs / (1000 * 60 * 60));
      const m = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((remainingMs % (1000 * 60)) / 1000);
      setTimeLeft(`剩余 ${h}小时 ${m}分 ${s}秒`);
    } else {
      setTimeLeft(fastingState.status === FastingStatus.FASTING ? "目标达成！可以进食了。" : "进食窗口结束。");
    }
  }, [fastingState, fastingDuration, eatingDuration]);

  useEffect(() => {
    // Pause the timer interval while the adjustment modal is open.
    if (showAdjustments) return;

    const timer = setInterval(calculateProgress, 1000);
    calculateProgress();
    return () => clearInterval(timer);
  }, [calculateProgress, showAdjustments]);

  const toggleTimer = () => {
    const now = Date.now();
    if (fastingState.startTime) {
      // Stopping current phase
      setFastingState(prev => ({
        ...prev,
        startTime: null,
        endTime: null,
        history: [...prev.history, {
          start: prev.startTime!,
          end: now,
          durationMinutes: (now - prev.startTime!) / (1000 * 60)
        }]
      }));
      setShowAdjustments(false);
    } else {
      // Starting new phase
      const targetDuration = fastingState.status === FastingStatus.FASTING 
        ? fastingDuration 
        : eatingDuration;
        
      setFastingState(prev => ({
        ...prev,
        startTime: now,
        endTime: now + (targetDuration * 60 * 60 * 1000)
      }));
    }
  };

  const switchMode = () => {
    setFastingState(prev => ({
      ...prev,
      startTime: null,
      endTime: null,
      status: prev.status === FastingStatus.FASTING ? FastingStatus.EATING : FastingStatus.FASTING
    }));
    setShowAdjustments(false);
  };

  const getFormattedDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleSaveAdjustment = () => {
    if (!startTimeInputRef.current || !startTimeInputRef.current.value) return;
    
    const val = startTimeInputRef.current.value;
    const newDate = new Date(val);
    
    if (isNaN(newDate.getTime())) return;

    const newStart = newDate.getTime();
    
    const targetDuration = fastingState.status === FastingStatus.FASTING 
      ? fastingDuration 
      : eatingDuration;
      
    setFastingState(prev => ({
      ...prev,
      startTime: newStart,
      endTime: newStart + (targetDuration * 60 * 60 * 1000)
    }));
    setShowAdjustments(false);
  };

  const isFasting = fastingState.status === FastingStatus.FASTING;
  const primaryColor = isFasting ? "text-emerald-500" : "text-orange-500";
  const ringColor = isFasting ? "stroke-emerald-500" : "stroke-orange-500";
  const bgColor = isFasting ? "from-emerald-50 to-teal-50" : "from-orange-50 to-amber-50";
  const progressBgColor = isFasting ? "stroke-emerald-100" : "stroke-orange-100";

  // SVG Constants
  const size = 280;
  const center = size / 2;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const visualProgress = Math.min(Math.max(progress, 0), 100);
  const strokeDashoffset = circumference - (visualProgress / 100) * circumference;

  return (
    <div className={`flex flex-col items-center p-6 pb-8 rounded-3xl bg-gradient-to-br ${bgColor} shadow-lg transition-all duration-500 relative`}>
      {/* Mode Switcher */}
      <div className="flex items-center gap-2 mb-8 bg-white/60 px-1.5 py-1.5 rounded-full backdrop-blur-sm border border-white/50">
        <button 
          onClick={switchMode}
          disabled={!!fastingState.startTime}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all text-sm font-bold ${isFasting ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Moon size={14} /> 禁食期
        </button>
        <button 
          onClick={switchMode}
          disabled={!!fastingState.startTime}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all text-sm font-bold ${!isFasting ? 'bg-white shadow-sm text-orange-500' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Utensils size={14} /> 进食期
        </button>
      </div>

      {/* Timer Graphic */}
      <div className="relative flex items-center justify-center mb-4">
        <svg 
            width={size} 
            height={size} 
            viewBox={`0 0 ${size} ${size}`} 
            className="transform -rotate-90"
        >
          {/* Background Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            className={`${progressBgColor}`}
          />
          {/* Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={`${ringColor} transition-all duration-1000 ease-out`}
          />
        </svg>

        {/* Inner Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {isFasting ? (
             <Flame size={36} className="text-emerald-500 mb-3 animate-pulse" fill="currentColor" fillOpacity={0.2} />
          ) : (
             <Utensils size={36} className="text-orange-500 mb-3" />
          )}
          
          <span className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">
            {isFasting ? '禁食时间' : '进食时间'}
          </span>
          
          <span className={`text-5xl font-black ${primaryColor} tabular-nums tracking-tight drop-shadow-sm`}>
            {elapsed >= 0 
                ? new Date(elapsed).toISOString().substr(11, 8) 
                : "00:00:00"}
          </span>
          
          <span className="text-slate-400 text-xs mt-3 font-medium bg-white/50 px-3 py-1 rounded-full">
            {timeLeft}
          </span>
        </div>
      </div>

      {/* Modal Overlay for Adjustments */}
      {showAdjustments && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/40 backdrop-blur-[2px] rounded-3xl p-4">
           <div className="bg-white w-full max-w-[280px] p-5 rounded-2xl shadow-xl border border-slate-100 animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2 text-slate-700">
                        <History size={18} className="text-emerald-500" />
                        <span className="text-base font-bold">调整开始时间</span>
                    </div>
                    <button onClick={() => setShowAdjustments(false)} className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-50 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-2">
                    <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">开始于</label>
                    {/* Uncontrolled input using defaultValue and ref to prevent re-render resets */}
                    <input 
                        type="datetime-local"
                        defaultValue={fastingState.startTime ? getFormattedDate(fastingState.startTime) : ''}
                        ref={startTimeInputRef}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-700 font-mono text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                </div>
                
                <p className="text-center text-xs text-slate-400 mt-2 mb-4">
                    点击时间进行修改
                </p>

                <div className="flex gap-3">
                    <button 
                        onClick={() => setShowAdjustments(false)}
                        className="flex-1 py-2 rounded-xl text-slate-500 font-bold hover:bg-slate-100 transition-colors text-sm"
                    >
                        取消
                    </button>
                    <button 
                        onClick={handleSaveAdjustment}
                        className="flex-1 py-2 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition-colors shadow-emerald-200 shadow-sm text-sm"
                    >
                        确认修改
                    </button>
                </div>
           </div>
        </div>
      )}

      {/* Start Time Display / Trigger */}
      <div className="w-full px-6 mb-6 flex items-center justify-center h-[40px]">
        {fastingState.startTime ? (
            <button 
                onClick={() => setShowAdjustments(true)}
                className="group flex items-center gap-2 py-1.5 px-4 rounded-xl hover:bg-white/40 transition-all border border-transparent hover:border-white/40"
            >
                <span className="text-xs text-slate-400 font-medium">开始于</span>
                <span className="text-base font-bold text-slate-600 font-mono">
                     {new Date(fastingState.startTime).toLocaleString('zh-CN', {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'})}
                </span>
                <Edit2 size={12} className="text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity -ml-1" />
            </button>
        ) : (
            <div className="text-slate-400 text-sm font-medium opacity-60 flex items-center gap-2">
                 <Clock size={16} />
                 <span>准备开始计时</span>
            </div>
        )}
      </div>

      {/* Action Button */}
      <div className="w-full px-4 z-0">
        <button
          onClick={toggleTimer}
          className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:shadow-md transition-all duration-200 ${
            isFasting 
              ? (fastingState.startTime ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200')
              : (fastingState.startTime ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-orange-500 hover:bg-orange-600 shadow-orange-200')
          }`}
        >
          {fastingState.startTime ? (
            <>
              <Square size={20} fill="currentColor" /> 停止
            </>
          ) : (
            <>
              <Play size={20} fill="currentColor" /> 开始 {isFasting ? '禁食' : '进食'}
            </>
          )}
        </button>
      </div>
      
      <p className="mt-4 text-slate-400 text-[10px] text-center opacity-80">
        {isFasting 
          ? `${fastingDuration}:${eatingDuration} 协议: 保持水分充足。允许喝黑咖啡、茶和水。` 
          : `${fastingDuration}:${eatingDuration} 协议: 关注营养丰富的食物。避免血糖剧烈波动。`}
      </p>
    </div>
  );
};

export default FastingTimer;