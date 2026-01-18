import { API_CONFIG, buildUrl } from '@/config/api.config';

// Helper function for API calls
async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('auth_token');
  
  const response = await fetch(buildUrl(endpoint), {
    ...options,
    headers: {
      ...API_CONFIG.DEFAULT_HEADERS,
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.json();
}

// Types
export interface User {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}

export interface Profile {
  id: string;
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
}

export interface Reel {
  id: string;
  userId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string | null;
  createdAt: string;
  profile?: { displayName: string | null; avatarUrl: string | null };
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
}

export interface Comment {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  profile?: { displayName: string | null; avatarUrl: string | null };
}

export interface Job {
  id: string;
  userId: string;
  title: string;
  company: string;
  location: string | null;
  jobType: 'full-time' | 'part-time' | 'contract' | 'remote';
  description: string;
  salaryRange: string | null;
  createdAt: string;
  profile?: { displayName: string | null };
}

export interface Conversation {
  id: string;
  createdAt: string;
  participants?: { userId: string; displayName?: string }[];
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isAiMessage: boolean;
  createdAt: string;
}

// Auth API
export const authApi = {
  login: async (email: string, password: string): Promise<{ user: User; token: string }> => {
    const data = await fetchApi<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  register: async (email: string, password: string, displayName: string): Promise<{ user: User; token: string }> => {
    const data = await fetchApi<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    });
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  },

  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('auth_token');
  },
};

// Profile API
export const profileApi = {
  getProfile: (userId: string) => fetchApi<Profile>(`/profiles/${userId}`),
  
  updateProfile: (userId: string, data: { displayName?: string; bio?: string }) =>
    fetchApi<Profile>(`/profiles/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  uploadAvatar: async (userId: string, file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = localStorage.getItem('auth_token');
    const response = await fetch(buildUrl(`/profiles/${userId}/avatar`), {
      method: 'POST',
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    
    if (!response.ok) throw new Error('Failed to upload avatar');
    return response.json();
  },
};

// Reels API
export const reelsApi = {
  getReels: (userId: string) => fetchApi<Reel[]>(`/reels?userId=${userId}`),
  
  createReel: async (userId: string, file: File, caption: string): Promise<Reel> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('caption', caption);
    formData.append('userId', userId);
    
    const token = localStorage.getItem('auth_token');
    const response = await fetch(buildUrl('/reels'), {
      method: 'POST',
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    
    if (!response.ok) throw new Error('Failed to upload reel');
    return response.json();
  },

  deleteReel: (reelId: string) => fetchApi<void>(`/reels/${reelId}`, { method: 'DELETE' }),

  likeReel: (reelId: string, userId: string) =>
    fetchApi<void>(`/reels/${reelId}/like`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  unlikeReel: (reelId: string, userId: string) =>
    fetchApi<void>(`/reels/${reelId}/unlike`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  getComments: (reelId: string) => fetchApi<Comment[]>(`/reels/${reelId}/comments`),

  addComment: (reelId: string, userId: string, content: string) =>
    fetchApi<Comment>(`/reels/${reelId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ userId, content }),
    }),
};

// Jobs API
export const jobsApi = {
  getJobs: () => fetchApi<Job[]>('/jobs'),

  createJob: (data: Omit<Job, 'id' | 'createdAt' | 'profile'>) =>
    fetchApi<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteJob: (jobId: string) => fetchApi<void>(`/jobs/${jobId}`, { method: 'DELETE' }),
};

// Chat API
export const chatApi = {
  getConversations: (userId: string) => fetchApi<Conversation[]>(`/conversations?userId=${userId}`),

  getMessages: (conversationId: string) => fetchApi<Message[]>(`/conversations/${conversationId}/messages`),

  sendMessage: (conversationId: string, senderId: string, content: string) =>
    fetchApi<Message>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ senderId, content, isAiMessage: false }),
    }),

  searchUsers: (query: string, excludeUserId: string) =>
    fetchApi<{ id: string; userId: string; displayName: string }[]>(
      `/users/search?q=${encodeURIComponent(query)}&exclude=${excludeUserId}`
    ),

  startConversation: (userIds: string[]) =>
    fetchApi<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    }),
};

// AI Chat API
export const aiChatApi = {
  sendMessage: (messages: { role: string; content: string }[]) =>
    fetchApi<{ response: string }>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    }),
};
