import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, X, MessageCircle, Sparkles } from 'lucide-react';
import { tasksAPI } from '../api/client';

const QUICK_PROMPTS = [
  'What tasks do I have pending?',
  'Which task should I do first?',
  'Give me productivity tips',
];

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      content:
        'Hi! I am your AI Task Assistant. Ask me about your pending tasks, priorities, or step-by-step guidance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendQuery = async (queryText) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    setMessages((prev) => [...prev, { type: 'user', content: trimmed }]);
    setInput('');
    setIsLoading(true);

    const history = messages.map((msg) => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    try {
      const { data } = await tasksAPI.queryChatbot(trimmed, history);
      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            type: 'bot',
            content: data.analysis || data.message,
            task: data.task,
            suggestions: data.suggestions,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            type: 'bot',
            content: "Sorry, I couldn't find any tasks matching your query.",
          },
        ]);
      }
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages((prev) => [
        ...prev,
        {
          type: 'bot',
          content:
            'Sorry, I encountered an error reaching the AI service. Please try again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuery(input);
    }
  };

  return (
    <>
      {/* Floating Chat Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 w-13 h-13 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-xl shadow-violet-500/30 hover:scale-105 active:scale-95 transition-all z-40"
        aria-label={isOpen ? 'Close AI assistant' : 'Open AI assistant'}
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>

      {/* Responsive Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-96 h-[30rem] max-h-[75vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-700 flex flex-col overflow-hidden z-40 animate-slideUp">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">
                  Task Assistant
                </h3>
                <p className="text-[11px] text-violet-100">
                  Powered by Gemini AI
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/60 dark:bg-slate-950/60">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.type === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`flex gap-2 max-w-[85%] ${
                    message.type === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      message.type === 'user'
                        ? 'bg-violet-600 text-white'
                        : 'bg-white border border-slate-200 text-violet-600'
                    }`}
                  >
                    {message.type === 'user' ? (
                      <User className="w-3.5 h-3.5" />
                    ) : (
                      <Bot className="w-3.5 h-3.5" />
                    )}
                  </div>

                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      message.type === 'user'
                        ? 'bg-violet-600 text-white rounded-tr-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 shadow-2xs rounded-tl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>

                    {message.task && (
                      <div className="mt-2 p-2.5 bg-violet-50 text-slate-800 rounded-xl border border-violet-100 text-xs space-y-0.5">
                        <p>
                          <strong>Task:</strong> {message.task.title}
                        </p>
                        <p>
                          <strong>Priority:</strong> {message.task.priority}
                        </p>
                      </div>
                    )}

                    {message.suggestions?.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100 text-xs">
                        <p className="font-semibold text-slate-600 mb-1">
                          Similar tasks:
                        </p>
                        {message.suggestions.map((s) => (
                          <p key={s.id} className="text-slate-500">
                            • {s.title}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendQuery(prompt)}
                    className="text-xs px-3 py-1.5 rounded-full bg-white border border-violet-200 text-violet-700 hover:bg-violet-50 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-violet-600">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.12s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.24s' }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3 py-1.5 focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 transition-all">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your tasks..."
                className="flex-1 bg-transparent py-1.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => sendQuery(input)}
                disabled={isLoading || !input.trim()}
                className="p-2 rounded-xl bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 transition-colors"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
