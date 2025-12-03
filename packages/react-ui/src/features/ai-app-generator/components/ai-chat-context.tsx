import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apId } from '@activepieces/shared';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isLoading?: boolean;
}

interface ChatContextType {
  chatHistory: ChatMessage[];
  sessionId: string;
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  restoreHistory: (history: ChatMessage[]) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const CHAT_STORAGE_KEY = 'ap_ai_chat_history';
const CHAT_SESSION_KEY = 'ap_ai_chat_session';
const MAX_HISTORY_ITEMS = 50; // Limit history to prevent storage bloat

export function AIChatProvider({ children }: { children: React.ReactNode }) {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string>('');

  // Load chat history and session from localStorage on mount
  useEffect(() => {
    try {
      // Load session ID
      const storedSessionId = localStorage.getItem(CHAT_SESSION_KEY);
      if (storedSessionId) {
        setSessionId(storedSessionId);
      } else {
        // Create new session ID
        const newSessionId = apId();
        setSessionId(newSessionId);
        localStorage.setItem(CHAT_SESSION_KEY, newSessionId);
      }

      // Load chat history
      const storedHistory = localStorage.getItem(CHAT_STORAGE_KEY);
      if (storedHistory) {
        const parsed = JSON.parse(storedHistory) as ChatMessage[];
        // Validate and restore history
        if (Array.isArray(parsed)) {
          setChatHistory(parsed.slice(-MAX_HISTORY_ITEMS)); // Keep only recent items
        }
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
      // Create new session if loading fails
      const newSessionId = apId();
      setSessionId(newSessionId);
      localStorage.setItem(CHAT_SESSION_KEY, newSessionId);
    }
  }, []);

  // Save chat history to localStorage whenever it changes
  useEffect(() => {
    if (chatHistory.length > 0) {
      try {
        localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatHistory));
      } catch (error) {
        console.error('Failed to save chat history:', error);
        // If storage is full, remove oldest items
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
          const trimmedHistory = chatHistory.slice(-Math.floor(MAX_HISTORY_ITEMS / 2));
          setChatHistory(trimmedHistory);
          try {
            localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(trimmedHistory));
          } catch (e) {
            console.error('Failed to save trimmed history:', e);
          }
        }
      }
    }
  }, [chatHistory]);

  const addMessage = useCallback((message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMessage: ChatMessage = {
      ...message,
      id: apId(),
      timestamp: Date.now(),
    };

    setChatHistory((prev) => {
      const updated = [...prev, newMessage];
      // Remove loading messages when adding a real message
      if (!message.isLoading) {
        return updated.filter((msg) => !msg.isLoading || msg.id === newMessage.id);
      }
      return updated.slice(-MAX_HISTORY_ITEMS);
    });
  }, []);

  const clearHistory = useCallback(() => {
    setChatHistory([]);
    localStorage.removeItem(CHAT_STORAGE_KEY);
    // Keep session ID but create a new one for fresh start
    const newSessionId = apId();
    setSessionId(newSessionId);
    localStorage.setItem(CHAT_SESSION_KEY, newSessionId);
  }, []);

  const restoreHistory = useCallback((history: ChatMessage[]) => {
    setChatHistory(history.slice(-MAX_HISTORY_ITEMS));
  }, []);

  return (
    <ChatContext.Provider
      value={{
        chatHistory,
        sessionId,
        addMessage,
        clearHistory,
        restoreHistory,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChatContext must be used within AIChatProvider');
  }
  return context;
}


