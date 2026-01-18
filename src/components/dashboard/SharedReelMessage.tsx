import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Film, Play, ExternalLink } from 'lucide-react';

interface SharedReelMessageProps {
  reelId: string;
  caption?: string;
}

interface Reel {
  id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
}

const SharedReelMessage = ({ reelId, caption }: SharedReelMessageProps) => {
  const [reel, setReel] = useState<Reel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReel = async () => {
      try {
        const { data, error } = await supabase
          .from('reels')
          .select('id, media_url, media_type, caption')
          .eq('id', reelId)
          .single();

        if (error) throw error;
        setReel(data);
      } catch (error) {
        console.error('Error fetching shared reel:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReel();
  }, [reelId]);

  if (loading) {
    return (
      <div className="w-48 h-32 bg-muted/50 rounded-lg animate-pulse flex items-center justify-center">
        <Film className="h-8 w-8 text-muted-foreground/50" />
      </div>
    );
  }

  if (!reel) {
    return (
      <div className="w-48 p-3 bg-muted/30 rounded-lg text-center">
        <Film className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Reel unavailable</p>
      </div>
    );
  }

  return (
    <div className="w-48 rounded-lg overflow-hidden bg-black/10">
      <div className="relative aspect-[9/16] max-h-48">
        {reel.media_type === 'video' ? (
          <>
            <video
              src={reel.media_url}
              className="w-full h-full object-cover"
              muted
              poster={reel.media_url}
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <div className="bg-white/90 rounded-full p-2">
                <Play className="h-4 w-4 text-black fill-current" />
              </div>
            </div>
          </>
        ) : (
          <img
            src={reel.media_url}
            alt={reel.caption || 'Shared reel'}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      {(caption || reel.caption) && (
        <div className="p-2 bg-muted/50">
          <p className="text-xs line-clamp-2">{caption || reel.caption}</p>
        </div>
      )}
      <div className="p-2 bg-muted/30 flex items-center gap-1 text-xs text-muted-foreground">
        <Film className="h-3 w-3" />
        <span>Shared Reel</span>
        <ExternalLink className="h-3 w-3 ml-auto" />
      </div>
    </div>
  );
};

export default SharedReelMessage;
