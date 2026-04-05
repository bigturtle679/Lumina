// AI Assistant Page - Gemini-style chat UI with Groq/LLaMA3
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from '../components/Sidebar.jsx';
import { analyticsAPI } from '../api/index.js';
import { useAuth } from '../App.jsx';
import { HiPaperAirplane, HiRefresh, HiBookOpen, HiChip, HiLightningBolt } from 'react-icons/hi';

const SUGGESTIONS = [
  "How should I create a study plan for 3 exams?",
  "I'm behind on my studies. How do I recover?",
  "What's the best revision strategy before an exam?",
  "How can I stay motivated to study every day?",
  "Tips for remembering difficult concepts?"
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 p-3">
      {[0, 1, 2].map(i => (
        <motion.div key={i}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.6, delay: i * 0.2, repeat: Infinity }}
          className="w-2 h-2 rounded-full"
          style={{ background: '#6366f1' }}
        />
      ))}
    </div>
  );
}

function MessageBubble({ msg, isUser }) {
  // Convert **bold** markdown to <strong>
  const formatText = (text) => {
    if (!text) return '';
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br />');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-full flex items-center justify-center mr-3 flex-shrink-0 mt-1"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
          <HiChip className="text-white text-sm" />
        </div>
      )}
      <div
        className={`max-w-xl px-4 py-3 text-sm leading-relaxed ${isUser ? 'chat-message-user text-white' : 'chat-message-ai text-text-primary'}`}
        dangerouslySetInnerHTML={{ __html: formatText(msg.content) }}
      />
      {isUser && (
        <div className="w-8 h-8 rounded-full flex items-center justify-center ml-3 flex-shrink-0 mt-1 text-xs font-bold text-white"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
          U
        </div>
      )}
    </motion.div>
  );
}

export default function Assistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello ${user?.name?.split(' ')[0] || 'there'} 👋 I'm your **AI Study Assistant**! I can help you with:\n\n**• Study planning** — personalized schedules and strategies\n**• Backlog recovery** — catching up on missed tasks\n**• Exam prep** — revision techniques and tips\n**• Motivation** — staying focused and productive\n\nWhat can I help you with today?`
    }
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (text) => {
    const msgText = text || input.trim();
    if (!msgText || sending) return;
    
    setInput('');
    setSending(true);
    
    const userMsg = { role: 'user', content: msgText };
    const history = messages.slice(-10);
    setMessages(prev => [...prev, userMsg]);
    
    setIsTyping(true);
    
    try {
      const res = await analyticsAPI.aiChat(msgText, history);
      setIsTyping(false);
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.reply }]);
    } catch (err) {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ I encountered an issue connecting to the AI service. Please make sure the Python server is running on port 8000.'
      }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: `Chat cleared! Ask me anything about your study plan, ${user?.name?.split(' ')[0] || 'there'} 😊`
    }]);
  };

  return (
    <div className="flex min-h-screen" style={{ background: '#070B14' }}>
      <Sidebar />
      <main className="flex-1 ml-64 flex flex-col h-screen relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 border-b flex items-center justify-between flex-shrink-0"
          style={{ borderColor: 'rgba(255,255,255,0.06)', background: '#0F172A' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', boxShadow: '0 0 16px rgba(124,58,237,0.4)' }}>
              <HiChip className="text-white text-xl" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">AI Study Assistant</h1>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-text-muted text-xs">Powered by Groq · LLaMA 3.1</span>
              </div>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
            onClick={clearChat}
            className="btn-ghost flex items-center gap-2 text-sm"
            id="clear-chat-btn"
          >
            <HiRefresh /> New Chat
          </motion.button>
        </motion.div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence>
            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} isUser={msg.role === 'user'} />
            ))}
            {isTyping && (
              <motion.div
                key="typing"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 mb-4"
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                  <HiChip className="text-white text-sm" />
                </div>
                <div className="chat-message-ai">
                  <TypingIndicator />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="px-6 pb-3">
            <p className="text-text-muted text-xs mb-2 flex items-center gap-1">
              <HiLightningBolt className="text-accent-amber" /> Try asking:
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => sendMessage(s)}
                  className="text-xs px-3 py-2 rounded-lg text-text-secondary hover:text-text-primary transition-all"
                  style={{
                    background: 'rgba(99,102,241,0.08)',
                    border: '1px solid rgba(99,102,241,0.2)'
                  }}
                >
                  {s}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-6 flex-shrink-0 border-t" style={{ borderColor: 'rgba(99,102,241,0.15)' }}>
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your studies..."
                rows={1}
                className="input-field resize-none pr-12 w-full"
                style={{ minHeight: 48, maxHeight: 120 }}
                id="chat-input"
              />
            </div>
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.94 }}
              onClick={() => sendMessage()}
              disabled={!input.trim() || sending}
              className="flex items-center justify-center w-12 h-12 rounded-xl transition-all flex-shrink-0"
              style={{
                background: input.trim() && !sending
                  ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                  : 'rgba(99,102,241,0.2)',
              }}
              id="send-btn"
            >
              {sending
                ? <div className="spinner" style={{ width: 18, height: 18 }} />
                : <HiPaperAirplane className="text-white rotate-90" />
              }
            </motion.button>
          </div>
          <p className="text-text-muted text-xs mt-2 text-center">
            Press <kbd className="px-1 py-0.5 rounded text-text-muted" style={{ background: '#1e293b', border: '1px solid #334155' }}>Enter</kbd> to send · 
            <kbd className="px-1 py-0.5 rounded text-text-muted ml-1" style={{ background: '#1e293b', border: '1px solid #334155' }}>Shift+Enter</kbd> for new line
          </p>
        </div>
      </main>
    </div>
  );
}
