import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface RealtimeMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_ai_message: boolean;
  created_at: string;
  message_type: string;
  shared_reel_id: string | null;
}

export interface TypingUser {
  id: string;
  displayName: string;
}

export interface OnlineUser {
  userId: string;
  displayName: string;
  isOnline: boolean;
  lastSeen: string;
}

export const useRealtimeChat = (conversationId: string | null, userId: string) => {
  const [messages, setMessages] = useState<RealtimeMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch initial messages
  const fetchMessages = useCallback(async () => {
    if (!conversationId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  // Send message
  const sendMessage = useCallback(async (content: string, messageType: string = 'text', sharedReelId?: string) => {
    if (!conversationId || !content.trim()) return null;

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content,
          message_type: messageType,
          shared_reel_id: sharedReelId || null,
          is_ai_message: false
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error sending message:', error);
      return null;
    }
  }, [conversationId, userId]);

  // Broadcast typing status
  const sendTypingIndicator = useCallback((isTyping: boolean) => {
    if (!presenceChannelRef.current || !conversationId) return;

    presenceChannelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId,
        isTyping,
        conversationId
      }
    });
  }, [conversationId, userId]);

  // Handle typing with debounce
  const handleTyping = useCallback(() => {
    sendTypingIndicator(true);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingIndicator(false);
    }, 2000);
  }, [sendTypingIndicator]);

  // Subscribe to real-time messages
  useEffect(() => {
    if (!conversationId) return;

    fetchMessages();

    // Subscribe to new messages
    channelRef.current = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('New message received:', payload);
          const newMessage = payload.new as RealtimeMessage;
          setMessages((prev) => {
            // Avoid duplicates
            if (prev.some(m => m.id === newMessage.id)) return prev;
            return [...prev, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [conversationId, fetchMessages]);

  // Subscribe to presence (online status and typing)
  useEffect(() => {
    if (!conversationId) return;

    presenceChannelRef.current = supabase
      .channel(`presence:${conversationId}`)
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannelRef.current?.presenceState();
        if (state) {
          const users: OnlineUser[] = [];
          Object.values(state).forEach((presence: any) => {
            presence.forEach((p: any) => {
              users.push({
                userId: p.userId,
                displayName: p.displayName || 'User',
                isOnline: true,
                lastSeen: new Date().toISOString()
              });
            });
          });
          setOnlineUsers(users);
        }
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        console.log('User joined:', newPresences);
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        console.log('User left:', leftPresences);
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === userId || payload.conversationId !== conversationId) return;
        
        if (payload.isTyping) {
          setTypingUsers((prev) => {
            if (prev.some(u => u.id === payload.userId)) return prev;
            return [...prev, { id: payload.userId, displayName: payload.displayName || 'User' }];
          });
        } else {
          setTypingUsers((prev) => prev.filter(u => u.id !== payload.userId));
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Get user profile for display name
          const { data: profile } = await supabase
            .from('profiles')
            .select('display_name')
            .eq('user_id', userId)
            .single();

          await presenceChannelRef.current?.track({
            userId,
            displayName: profile?.display_name || 'User',
            online_at: new Date().toISOString()
          });

          // Update last_seen in profiles
          await supabase
            .from('profiles')
            .update({ last_seen_at: new Date().toISOString() })
            .eq('user_id', userId);
        }
      });

    return () => {
      if (presenceChannelRef.current) {
        supabase.removeChannel(presenceChannelRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [conversationId, userId]);

  return {
    messages,
    typingUsers,
    onlineUsers,
    loading,
    sendMessage,
    handleTyping,
    refetch: fetchMessages
  };
};
