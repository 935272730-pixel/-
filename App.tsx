import React, { useState, useEffect, useRef } from 'react';
import { Activity, MessageCircle, User, Home, Utensils, Check, ChevronRight, AlertCircle } from 'lucide-react';
import FastingTimer from './components/FastingTimer';
import AICoach from './components/AICoach';
import WeightChart from './components/WeightChart';
import { FastingState, FastingStatus, UserProfile, WeightEntry } from './types';

interface NotificationState {
  show: boolean;
  title: string;
  message: string;
  type: 'success' | 'warning';
}

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'home' | 'stats' | 'coach' | 'profile'>('home');
  
  // Initial State
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "访客",
    currentWeight: 78.5,
    targetWeight: 65,
    height: 175,
    age: 30,
    gender: 'male',
    fastingGoal: 18 // Default to 18:6
  });

  const [fastingState, setFastingState] = useState<FastingState>({
    status: FastingStatus.FASTING,
    startTime: Date.now() - 1000 * 60 * 60 * 2, // Started 2 hours ago
    endTime: Date.now() + 1000 * 60 * 60 * 16,
    history: []
  });

  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([
    { date: '2023-10-01', weight: 82.0 },
    { date: '2023-10-05', weight: 81.2 },
    { date: '2023-10-10', weight: 80.5 },
    { date: '2023-10-15', weight: 79.8 },
    { date: '2023-10-20', weight: 79.1 },
    { date: '2023-10-25', weight: 78.5 },
  ]);

  const [notification, setNotification] = useState<NotificationState>({
    show: false,
    title: '',
    message: '',
    type: 'success'
  });

  // Track milestones to prevent duplicate notifications
  const [milestones, setMilestones] = useState({
    halfway: false,
    lastHour: false
  });

  // Request Notification Permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Reset milestones when a new phase starts (startTime changes)
  useEffect(() => {
    setMilestones({ halfway: false, lastHour: false });
  }, [fastingState.startTime]);

  const sendSystemNotification = (title: string, body: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon: '/favicon.ico' });
      } catch (e) {
        console.error("Notification failed", e);
      }
    }
  };

  // Check for timer completion, milestones, and auto-switch phases
  useEffect(() => {
    if (!fastingState.startTime || !fastingState.endTime) return;

    const checkTimer = setInterval(() => {
      const now = Date.now();
      const startTime = fastingState.startTime!;
      const endTime = fastingState.endTime!;
      const totalDuration = endTime - startTime;
      const elapsed = now - startTime;
      const remaining = endTime - now;
      const isFasting = fastingState.status === FastingStatus.FASTING;

      // --- 1. Check Phase Completion ---
      if (now >= endTime) {
        const finishTime = endTime;
        const timeSinceFinish = now - finishTime;
        
        // Only act if the event happened recently (prevent spam on catch-up)
        if (timeSinceFinish < 60 * 1000) {
            const title = isFasting ? "🎉 禁食目标达成！" : "🛑 进食窗口结束";
            const message = isFasting 
                ? `恭喜！你已经完成了 ${userProfile.fastingGoal} 小时禁食。现在可以开始进食了。` 
                : "进食时间结束，请开始禁食。让身体休息一下吧！";

            setNotification({
                show: true,
                title: title,
                message: message,
                type: isFasting ? 'success' : 'warning'
            });
            
            sendSystemNotification(title, message);
            setTimeout(() => setNotification(prev => ({...prev, show: false})), 6000);
        }

        // Prepare next phase
        const nextStatus = isFasting ? FastingStatus.EATING : FastingStatus.FASTING;
        const nextDurationHours = isFasting ? (24 - userProfile.fastingGoal) : userProfile.fastingGoal;
        
        // Update History
        let newHistory = fastingState.history;
        if (isFasting) {
             newHistory = [...fastingState.history, {
                start: startTime,
                end: finishTime,
                durationMinutes: (finishTime - startTime) / (1000 * 60)
            }];
        }

        // Switch State (preserve continuity)
        const nextStartTime = finishTime;
        setFastingState({
            status: nextStatus,
            startTime: nextStartTime,
            endTime: nextStartTime + (nextDurationHours * 60 * 60 * 1000),
            history: newHistory
        });
      } 
      // --- 2. Check Progress Milestones ---
      else {
          // Milestone: 50% Progress
          if (elapsed / totalDuration >= 0.5 && !milestones.halfway) {
              setMilestones(prev => ({ ...prev, halfway: true }));
              const title = isFasting ? "💪 坚持一半了！" : "⏳ 进食期过半";
              const msg = isFasting ? "你做得很好，身体正在燃烧脂肪。" : "记得补充足够的水分和营养哦。";
              
              setNotification({
                  show: true,
                  title: title,
                  message: msg,
                  type: 'success'
              });
              sendSystemNotification(title, msg);
              setTimeout(() => setNotification(prev => ({...prev, show: false})), 5000);
          }

          // Milestone: Last 1 Hour (only for durations > 2 hours)
          if (remaining <= 3600000 && remaining > 0 && !milestones.lastHour && totalDuration > 7200000) {
              setMilestones(prev => ({ ...prev, lastHour: true }));
              const title = "⏰ 最后1小时";
              const msg = isFasting ? "再坚持一下，马上就成功了！" : "即将进入禁食期，请安排好最后一餐。";
              
              setNotification({
                  show: true,
                  title: title,
                  message: msg,
                  type: 'warning'
              });
              sendSystemNotification(title, msg);
              setTimeout(() => setNotification(prev => ({...prev, show: false})), 5000);
          }
      }
    }, 1000);

    return () => clearInterval(checkTimer);
  }, [fastingState, userProfile.fastingGoal, milestones]);

  const handleAddWeight = (weight: number) => {
    const today = new Date().toISOString().split('T')[0];
    setWeightHistory(prev => {
      // Update if today exists, else add
      const exists = prev.find(p => p.date === today);
      if (exists) {
        return prev.map(p => p.date === today ? { ...p, weight } : p);
      }
      return [...prev, { date: today, weight }];
    });
    setUserProfile(prev => ({ ...prev, currentWeight: weight }));
  };

  const fastingProtocols = [
    { hours: 14, label: "14:10 初学者", desc: "温和的开始，适合第一次尝试" },
    { hours: 16, label: "16:8 轻松版", desc: "最受欢迎的计划，容易坚持" },
    { hours: 18, label: "18:6 标准版", desc: "加速燃脂，适合进阶用户" },
    { hours: 20, label: "20:4 战士版", desc: "挑战自我，效果最显著" },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">你好, {userProfile.name}</h1>
                <p className="text-slate-500">今天也要坚持 {userProfile.fastingGoal}:{24 - userProfile.fastingGoal} 的计划哦！</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold shadow-inner">
                {userProfile.name[0]}
              </div>
            </div>

            <FastingTimer 
              fastingState={fastingState} 
              setFastingState={setFastingState} 
              fastingGoalHours={userProfile.fastingGoal}
            />
          </div>
        );
      case 'stats':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <h1 className="text-2xl font-bold text-slate-900">您的进度</h1>
            <WeightChart data={weightHistory} targetWeight={userProfile.targetWeight} onAddWeight={handleAddWeight} />
            
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-xs text-slate-400 uppercase font-bold">当前连胜</p>
                    <p className="text-2xl font-bold text-slate-800 mt-1">5 天</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-xs text-slate-400 uppercase font-bold">累计禁食</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">84 小时</p>
                </div>
            </div>
          </div>
        );
      case 'coach':
        return (
          <div className="space-y-4 animate-in fade-in duration-500">
             <h1 className="text-2xl font-bold text-slate-900">AI 私教</h1>
             <AICoach userProfile={userProfile} />
          </div>
        );
      case 'profile':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <h1 className="text-2xl font-bold text-slate-900">个人设置</h1>
            
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">昵称</label>
                    <input 
                        type="text" 
                        value={userProfile.name}
                        onChange={(e) => setUserProfile({...userProfile, name: e.target.value})}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">目标体重 (kg)</label>
                        <input 
                            type="number" 
                            value={userProfile.targetWeight}
                            onChange={(e) => setUserProfile({...userProfile, targetWeight: Number(e.target.value)})}
                            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">年龄</label>
                        <input 
                            type="number" 
                            value={userProfile.age}
                            onChange={(e) => setUserProfile({...userProfile, age: Number(e.target.value)})}
                            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <h4 className="font-bold text-slate-900 mb-4">禁食计划</h4>
                <div className="space-y-3">
                    {fastingProtocols.map((p) => (
                        <button
                            key={p.hours}
                            onClick={() => setUserProfile(prev => ({...prev, fastingGoal: p.hours}))}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${
                                userProfile.fastingGoal === p.hours 
                                ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' 
                                : 'border-slate-100 hover:border-emerald-200 hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors ${
                                    userProfile.fastingGoal === p.hours ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                                }`}>
                                    {p.hours}
                                </div>
                                <div className="text-left">
                                    <p className={`font-bold ${userProfile.fastingGoal === p.hours ? 'text-emerald-900' : 'text-slate-800'}`}>
                                        {p.label}
                                    </p>
                                    <p className="text-xs text-slate-500">{p.desc}</p>
                                </div>
                            </div>
                            {userProfile.fastingGoal === p.hours ? (
                                <div className="bg-emerald-500 rounded-full p-1">
                                    <Check size={14} className="text-white" />
                                </div>
                            ) : (
                                <ChevronRight size={16} className="text-slate-300" />
                            )}
                        </button>
                    ))}
                </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto bg-slate-50 flex flex-col shadow-2xl overflow-hidden relative">
      {/* Notification Banner */}
      {notification.show && (
         <div className="absolute top-6 left-1/2 transform -translate-x-1/2 w-[90%] max-w-sm z-[100] animate-in slide-in-from-top-5 fade-in duration-500">
            <div className={`
                ${notification.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-teal-600 border-emerald-400/50' : 'bg-gradient-to-r from-orange-500 to-red-500 border-orange-400/50'}
                text-white p-4 rounded-2xl shadow-2xl flex items-start gap-3 border backdrop-blur-sm
            `}>
                <div className="bg-white/20 p-2 rounded-full mt-0.5 shrink-0">
                    {notification.type === 'success' ? (
                        <Check size={18} className="text-white" strokeWidth={3} />
                    ) : (
                        <AlertCircle size={18} className="text-white" strokeWidth={3} />
                    )}
                </div>
                <div>
                    <h3 className="font-bold text-base">{notification.title}</h3>
                    <p className="text-sm opacity-90 mt-0.5 leading-tight">
                        {notification.message}
                    </p>
                </div>
            </div>
         </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar p-6 pb-24">
        {renderContent()}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full max-w-md bg-white/90 backdrop-blur-md border-t border-slate-100 px-6 py-4 flex justify-between items-center z-50 safe-area-pb">
        <button 
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${activeTab === 'home' ? 'text-emerald-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Home size={24} strokeWidth={activeTab === 'home' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">首页</span>
        </button>
        <button 
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${activeTab === 'stats' ? 'text-emerald-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Activity size={24} strokeWidth={activeTab === 'stats' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">统计</span>
        </button>
        <button 
          onClick={() => setActiveTab('coach')}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${activeTab === 'coach' ? 'text-emerald-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <div className="relative">
            <MessageCircle size={24} strokeWidth={activeTab === 'coach' ? 2.5 : 2} />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          </div>
          <span className="text-[10px] font-medium">私教</span>
        </button>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center gap-1 transition-all duration-300 ${activeTab === 'profile' ? 'text-emerald-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <User size={24} strokeWidth={activeTab === 'profile' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">我的</span>
        </button>
      </nav>
    </div>
  );
};

export default App;