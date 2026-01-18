-- Enable realtime for conversation_participants (for presence)
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_participants;

-- Add last_seen_at column to profiles for online status tracking
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Add message_type to messages for supporting reel shares
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS message_type TEXT DEFAULT 'text';

-- Add reel_id for shared reels
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS shared_reel_id UUID REFERENCES public.reels(id) ON DELETE SET NULL;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen ON public.profiles(last_seen_at);