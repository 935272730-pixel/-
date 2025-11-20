import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, Bot } from 'lucide-react';
import { ChatMessage, UserProfile } from '../types';
import { getDietAdvice, generateMealPlan } from '../services/geminiService';

interface AICoachProps {
  userProfile: UserProfile;
}

const AICoach: React.FC<AICoachProps> = ({ userProfile }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `你好 ${userProfile.name}！我是你的轻断食AI教练。你可以问我关于${userProfile.fastingGoal}:${24-userProfile.fastingGoal}期间该吃什么、如何应对饥饿感，或者输入“生成食谱”让我为你推荐今天的饮食计划！`,
      timestamp: Date.now(),
    }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    let responseText = '';
    
    // Check for meal plan request keywords
    if (userMsg.text.includes('生成食谱') || userMsg.text.includes('食谱') || userMsg.text.includes('饮食计划')) {
        // Default to 2000 calories and ask for preferences in the response
        const defaultCalories = 2000;
        const defaultPreferences = "无特殊偏好 (均衡饮食)";
        
        try {
            const plan = await generateMealPlan(defaultCalories, defaultPreferences);
            responseText = plan + `\n\n💡 **提示**：这是基于 ${defaultCalories} 大卡的默认均衡饮食推荐。如果您有特殊的饮食偏好（例如：素食、低碳水、无麸质）或特定的卡路里目标，请直接告诉我，我可以为您重新生成！`;
        } catch (e) {
            responseText = "生成食谱时遇到了一些问题，请稍后再试。";
        }
    } else {
        const context = `Name: ${userProfile.name}, Goal: ${userProfile.targetWeight}kg, Current: ${userProfile.currentWeight}kg. Protocol: ${userProfile.fastingGoal}:${24-userProfile.fastingGoal} Intermittent Fasting.`;
        responseText = await getDietAdvice(userMsg.text, context);
    }

    const aiMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: responseText,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, aiMsg]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-[600px] bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white flex items-center gap-3">
        <div className="p-2 bg-white/20 rounded-full backdrop-blur-md">
          <Sparkles size={20} className="text-yellow-200" />
        </div>
        <div>
          <h3 className="font-bold">AI 营养私教</h3>
          <p className="text-xs text-emerald-50 opacity-90">Powered by Gemini 2.5</p>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-gray-200' : 'bg-emerald-100'}`}>
              {msg.role === 'user' ? <User size={16} className="text-gray-600" /> : <Bot size={16} className="text-emerald-600" />}
            </div>
            <div
              className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gray-800 text-white rounded-tr-none shadow-sm'
                  : 'bg-white text-gray-800 rounded-tl-none shadow-sm border border-gray-100'
              }`}
            >
              <div className="markdown-body">
                 {msg.text.split('\n').map((line, i) => (
                    <p key={i} className={line.trim() === '' ? 'h-2' : 'mb-1'}>{line}</p>
                 ))}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                <Bot size={16} className="text-emerald-600" />
             </div>
             <div className="bg-white p-3 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex items-center gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms'}}></div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-200 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 transition-all">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="输入“生成食谱”或询问营养问题..."
            className="flex-1 bg-transparent px-2 py-1 outline-none text-sm text-gray-700 placeholder-gray-400"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AICoach;