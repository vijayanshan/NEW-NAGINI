import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Send, Film } from 'lucide-react';

interface Reel {
  id: string;
  media_url: string;
  media_type: string;
  caption: string | null;
  created_at: string;
}

interface ReelShareModalProps {
  open: boolean;
  onClose: () => void;
  onSelectReel: (reel: Reel) => void;
  userId: string;
}

const ReelShareModal = ({ open, onClose, onSelectReel, userId }: ReelShareModalProps) => {
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReel, setSelectedReel] = useState<Reel | null>(null);

  useEffect(() => {
    if (open) {
      fetchReels();
    }
  }, [open, userId]);

  const fetchReels = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reels')
        .select('id, media_url, media_type, caption, created_at')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setReels(data || []);
    } catch (error) {
      console.error('Error fetching reels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    if (selectedReel) {
      onSelectReel(selectedReel);
      setSelectedReel(null);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Film className="h-5 w-5" />
            Share a Reel
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : reels.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Film className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No reels available to share</p>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[300px]">
              <div className="grid grid-cols-2 gap-2 p-1">
                {reels.map((reel) => (
                  <div
                    key={reel.id}
                    className={`relative aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                      selectedReel?.id === reel.id
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-transparent hover:border-muted-foreground/30'
                    }`}
                    onClick={() => setSelectedReel(reel)}
                  >
                    {reel.media_type === 'video' ? (
                      <video
                        src={reel.media_url}
                        className="w-full h-full object-cover"
                        muted
                      />
                    ) : (
                      <img
                        src={reel.media_url}
                        alt={reel.caption || 'Reel'}
                        className="w-full h-full object-cover"
                      />
                    )}
                    {selectedReel?.id === reel.id && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <div className="bg-primary text-primary-foreground rounded-full p-2">
                          <Send className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                    {reel.caption && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                        <p className="text-white text-xs truncate">{reel.caption}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleShare} disabled={!selectedReel}>
                <Send className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReelShareModal;
