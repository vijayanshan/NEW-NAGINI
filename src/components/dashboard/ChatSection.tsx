import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, MessageCircle, Users, Search, Film, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeChat, RealtimeMessage } from "@/hooks/useRealtimeChat";
import TypingIndicator from "./TypingIndicator";
import OnlineStatusBadge from "./OnlineStatusBadge";
import SharedReelMessage from "./SharedReelMessage";
import ReelShareModal from "./ReelShareModal";
import { AnimatePresence } from "framer-motion";

interface ChatSectionProps {
  userId: string;
}

interface Conversation {
  id: string;
  created_at: string;
  participants?: { userId: string; displayName?: string }[];
}

interface ConversationWithParticipant extends Conversation {
  otherParticipant?: {
    userId: string;
    displayName: string | null;
    isOnline: boolean;
    lastSeen?: string;
  };
}

const ChatSection = ({ userId }: ChatSectionProps) => {
  const [conversations, setConversations] = useState<ConversationWithParticipant[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchUser, setSearchUser] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; user_id: string; display_name: string | null }[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showReelModal, setShowReelModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const {
    messages,
    typingUsers,
    onlineUsers,
    loading: messagesLoading,
    sendMessage: sendRealtimeMessage,
    handleTyping
  } = useRealtimeChat(selectedConversation, userId);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Fetch conversations with participant info
  const fetchConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      // Get conversations where user is a participant
      const { data: participantData, error: participantError } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId);

      if (participantError) throw participantError;

      if (!participantData || participantData.length === 0) {
        setConversations([]);
        setLoadingConversations(false);
        return;
      }

      const conversationIds = participantData.map(p => p.conversation_id);

      // Get conversation details
      const { data: conversationsData, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds)
        .order('updated_at', { ascending: false });

      if (convError) throw convError;

      // Get all participants for these conversations
      const { data: allParticipants, error: allPartError } = await supabase
        .from('conversation_participants')
        .select('conversation_id, user_id')
        .in('conversation_id', conversationIds);

      if (allPartError) throw allPartError;

      // Get profiles for other participants
      const otherUserIds = [...new Set(
        allParticipants
          ?.filter(p => p.user_id !== userId)
          .map(p => p.user_id) || []
      )];

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, last_seen_at')
        .in('user_id', otherUserIds);

      if (profilesError) throw profilesError;

      // Map conversations with other participant info
      const conversationsWithParticipants: ConversationWithParticipant[] = (conversationsData || []).map(conv => {
        const otherParticipant = allParticipants?.find(
          p => p.conversation_id === conv.id && p.user_id !== userId
        );
        const profile = profiles?.find(p => p.user_id === otherParticipant?.user_id);
        
        const lastSeen = profile?.last_seen_at;
        const isOnline = lastSeen 
          ? (new Date().getTime() - new Date(lastSeen).getTime()) < 5 * 60 * 1000 // 5 minutes
          : false;

        return {
          ...conv,
          otherParticipant: profile ? {
            userId: profile.user_id,
            displayName: profile.display_name,
            isOnline,
            lastSeen: profile.last_seen_at
          } : undefined
        };
      });

      setConversations(conversationsWithParticipants);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoadingConversations(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Search users
  const searchUsers = async () => {
    if (!searchUser.trim()) return;

    setSearchLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, user_id, display_name')
        .ilike('display_name', `%${searchUser}%`)
        .neq('user_id', userId)
        .limit(10);

      if (error) throw error;
      setSearchResults(data || []);
    } catch (error) {
      console.error("Error searching users:", error);
    } finally {
      setSearchLoading(false);
    }
  };

  // Start conversation
  const startConversation = async (otherUserId: string) => {
    try {
      // Check if conversation already exists
      const { data: existingParticipants } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId);

      if (existingParticipants && existingParticipants.length > 0) {
        for (const ep of existingParticipants) {
          const { data: otherParticipant } = await supabase
            .from('conversation_participants')
            .select('conversation_id')
            .eq('conversation_id', ep.conversation_id)
            .eq('user_id', otherUserId)
            .single();

          if (otherParticipant) {
            setSelectedConversation(otherParticipant.conversation_id);
            setSearchResults([]);
            setSearchUser("");
            return;
          }
        }
      }

      // Create new conversation
      const { data: newConv, error: convError } = await supabase
        .from('conversations')
        .insert({})
        .select()
        .single();

      if (convError) throw convError;

      // Add participants
      const { error: partError } = await supabase
        .from('conversation_participants')
        .insert([
          { conversation_id: newConv.id, user_id: userId },
          { conversation_id: newConv.id, user_id: otherUserId }
        ]);

      if (partError) throw partError;

      setSelectedConversation(newConv.id);
      setSearchResults([]);
      setSearchUser("");
      fetchConversations();
    } catch (error) {
      console.error("Error starting conversation:", error);
      toast({ title: "Error", description: "Failed to create conversation", variant: "destructive" });
    }
  };

  // Send message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const result = await sendRealtimeMessage(newMessage.trim());
    if (result) {
      setNewMessage("");
      // Update conversation's updated_at
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', selectedConversation);
    } else {
      toast({ title: "Error", description: "Failed to send message", variant: "destructive" });
    }
  };

  // Share reel
  const handleShareReel = async (reel: { id: string; caption: string | null }) => {
    if (!selectedConversation) return;

    const result = await sendRealtimeMessage(
      reel.caption || 'Shared a reel',
      'reel_share',
      reel.id
    );

    if (result) {
      toast({ title: "Reel shared", description: "Your reel has been shared in the chat" });
    }
  };

  // Check if other user is online in current conversation
  const selectedConvData = conversations.find(c => c.id === selectedConversation);
  const isOtherUserOnline = onlineUsers.some(
    u => u.userId === selectedConvData?.otherParticipant?.userId
  ) || selectedConvData?.otherParticipant?.isOnline;

  return (
    <div className="flex h-[600px] bg-card rounded-lg border overflow-hidden">
      {/* Conversations List */}
      <div className="w-1/3 border-r flex flex-col">
        <div className="p-4 border-b">
          <div className="flex gap-2">
            <Input
              placeholder="Search users..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchUsers()}
            />
            <Button size="icon" onClick={searchUsers} disabled={searchLoading}>
              {searchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {searchResults.length > 0 && (
          <div className="p-2 border-b bg-muted/50">
            {searchResults.map((user) => (
              <div
                key={user.id}
                className="p-2 hover:bg-accent rounded cursor-pointer flex items-center gap-2"
                onClick={() => startConversation(user.user_id)}
              >
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{user.display_name?.[0] || "U"}</AvatarFallback>
                </Avatar>
                <span className="text-sm">{user.display_name || "User"}</span>
              </div>
            ))}
          </div>
        )}

        <ScrollArea className="flex-1">
          {loadingConversations ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2" />
              <p className="text-sm">No conversations yet</p>
              <p className="text-xs">Search for users to start chatting</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`p-4 border-b cursor-pointer hover:bg-accent transition-colors ${
                  selectedConversation === conv.id ? "bg-accent" : ""
                }`}
                onClick={() => setSelectedConversation(conv.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar>
                      <AvatarFallback>
                        {conv.otherParticipant?.displayName?.[0] || <MessageCircle className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-0.5 -right-0.5">
                      <OnlineStatusBadge 
                        isOnline={conv.otherParticipant?.isOnline || false} 
                        size="sm"
                      />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {conv.otherParticipant?.displayName || "User"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {conv.otherParticipant?.isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </ScrollArea>
      </div>

      {/* Messages Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b bg-muted/30 flex items-center gap-3">
              <div className="relative">
                <Avatar>
                  <AvatarFallback>
                    {selectedConvData?.otherParticipant?.displayName?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div>
                <h3 className="font-semibold">
                  {selectedConvData?.otherParticipant?.displayName || "Chat"}
                </h3>
                <OnlineStatusBadge 
                  isOnline={isOtherUserOnline || false}
                  lastSeen={selectedConvData?.otherParticipant?.lastSeen}
                  showLabel
                />
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  messages.map((msg: RealtimeMessage) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender_id === userId ? "justify-end" : "justify-start"}`}
                    >
                      {msg.message_type === 'reel_share' && msg.shared_reel_id ? (
                        <SharedReelMessage 
                          reelId={msg.shared_reel_id} 
                          caption={msg.content}
                        />
                      ) : (
                        <div
                          className={`max-w-[70%] rounded-lg p-3 ${
                            msg.sender_id === userId
                              ? "bg-primary text-primary-foreground"
                              : msg.is_ai_message
                              ? "bg-secondary text-secondary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          <p className="text-xs opacity-70 mt-1">
                            {new Date(msg.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      )}
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Typing Indicator */}
            <AnimatePresence>
              <TypingIndicator users={typingUsers} />
            </AnimatePresence>

            {/* Message Input */}
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => setShowReelModal(true)}
                  title="Share a reel"
                >
                  <Film className="h-4 w-4" />
                </Button>
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                />
                <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageCircle className="h-12 w-12 mx-auto mb-4" />
              <p>Select a conversation or search for users to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Reel Share Modal */}
      <ReelShareModal
        open={showReelModal}
        onClose={() => setShowReelModal(false)}
        onSelectReel={handleShareReel}
        userId={userId}
      />
    </div>
  );
};

export default ChatSection;
