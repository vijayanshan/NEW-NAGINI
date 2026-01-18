// Centralized API Configuration
// Update this file to point to your Java backend

export const API_CONFIG = {
  // Base URL for your Java Maven backend
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  
  // API Endpoints
  ENDPOINTS: {
    // Auth
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
    },
    
    // Profiles
    PROFILES: {
      BASE: '/profiles',
      BY_ID: (userId: string) => `/profiles/${userId}`,
      AVATAR: (userId: string) => `/profiles/${userId}/avatar`,
    },
    
    // Reels
    REELS: {
      BASE: '/reels',
      BY_ID: (reelId: string) => `/reels/${reelId}`,
      LIKE: (reelId: string) => `/reels/${reelId}/like`,
      UNLIKE: (reelId: string) => `/reels/${reelId}/unlike`,
      COMMENTS: (reelId: string) => `/reels/${reelId}/comments`,
    },
    
    // Jobs
    JOBS: {
      BASE: '/jobs',
      BY_ID: (jobId: string) => `/jobs/${jobId}`,
    },
    
    // Conversations
    CONVERSATIONS: {
      BASE: '/conversations',
      BY_ID: (conversationId: string) => `/conversations/${conversationId}`,
      MESSAGES: (conversationId: string) => `/conversations/${conversationId}/messages`,
    },
    
    // Users
    USERS: {
      SEARCH: '/users/search',
    },
    
    // AI Chat
    AI: {
      CHAT: '/ai/chat',
    },
  },
  
  // Request timeout in milliseconds
  TIMEOUT: 30000,
  
  // Headers
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
  },
};

// Helper to build full URL
export const buildUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};
