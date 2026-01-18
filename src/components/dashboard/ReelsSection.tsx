import { useState, useEffect, useRef } from 'react'
import { reelsApi, Reel, Comment } from '@/services/api'
import { toast } from 'sonner'
import { 
  Loader2, Upload, Heart, MessageCircle, Send, X, Play, 
  Trash2 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

export default function ReelsSection({ userId }: { userId: string }) {
  const [reels, setReels] = useState<Reel[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [caption, setCaption] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedReel, setSelectedReel] = useState<Reel | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [commentsLoading, setCommentsLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchReels()
  }, [userId])

  const fetchReels = async () => {
    try {
      const data = await reelsApi.getReels(userId)
      setReels(data)
    } catch (error) {
      console.error('Error fetching reels:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      toast.error('Please select an image or video file')
      return
    }
    
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File size must be less than 50MB')
      return
    }
    
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    
    setUploading(true)
    try {
      await reelsApi.createReel(userId, selectedFile, caption)
      toast.success('Reel uploaded successfully!')
      setSelectedFile(null)
      setPreviewUrl(null)
      setCaption('')
      setDialogOpen(false)
      fetchReels()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to upload reel'
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  const handleLike = async (reelId: string, isLiked: boolean) => {
    try {
      if (isLiked) {
        await reelsApi.unlikeReel(reelId, userId)
      } else {
        await reelsApi.likeReel(reelId, userId)
      }
      fetchReels()
    } catch (error) {
      console.error('Error toggling like:', error)
    }
  }

  const fetchComments = async (reelId: string) => {
    setCommentsLoading(true)
    try {
      const data = await reelsApi.getComments(reelId)
      setComments(data)
    } catch (error) {
      console.error('Error fetching comments:', error)
    } finally {
      setCommentsLoading(false)
    }
  }

  const handleAddComment = async () => {
    if (!selectedReel || !newComment.trim()) return
    
    try {
      await reelsApi.addComment(selectedReel.id, userId, newComment.trim())
      setNewComment('')
      fetchComments(selectedReel.id)
      fetchReels()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to add comment'
      toast.error(message)
    }
  }

  const handleDeleteReel = async (reelId: string) => {
    try {
      await reelsApi.deleteReel(reelId)
      toast.success('Reel deleted')
      fetchReels()
    } catch (error) {
      console.error('Error deleting reel:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-foreground">Reels</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="w-4 h-4 mr-2" />
              Upload Reel
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload New Reel</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,video/*"
                className="hidden"
              />
              
              {previewUrl ? (
                <div className="relative">
                  {selectedFile?.type.startsWith('video/') ? (
                    <video src={previewUrl} className="w-full rounded-lg max-h-64 object-cover" controls />
                  ) : (
                    <img src={previewUrl} alt="Preview" className="w-full rounded-lg max-h-64 object-cover" />
                  )}
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => { setSelectedFile(null); setPreviewUrl(null) }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
                >
                  <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">Click to select image or video</p>
                  <p className="text-sm text-muted-foreground mt-1">Max 50MB</p>
                </div>
              )}
              
              <Textarea
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={3}
              />
              
              <Button onClick={handleUpload} disabled={!selectedFile || uploading} className="w-full">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {reels.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground">No reels yet. Be the first to share!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reels.map((reel) => (
            <Card key={reel.id} className="overflow-hidden">
              <div className="relative aspect-square">
                {reel.mediaType === 'video' ? (
                  <video src={reel.mediaUrl} className="w-full h-full object-cover" />
                ) : (
                  <img src={reel.mediaUrl} alt="Reel" className="w-full h-full object-cover" />
                )}
                {reel.mediaType === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <Play className="w-12 h-12 text-white" />
                  </div>
                )}
              </div>
              
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={reel.profile?.avatarUrl || undefined} />
                    <AvatarFallback>{reel.profile?.displayName?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-sm text-foreground">
                    {reel.profile?.displayName || 'Anonymous'}
                  </span>
                  {reel.userId === userId && (
                    <Button variant="ghost" size="icon" className="ml-auto" onClick={() => handleDeleteReel(reel.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
                
                {reel.caption && (
                  <p className="text-sm text-foreground line-clamp-2">{reel.caption}</p>
                )}
                
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleLike(reel.id, reel.isLiked)}
                    className="flex items-center gap-1 text-sm"
                  >
                    <Heart className={`w-5 h-5 ${reel.isLiked ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} />
                    <span className="text-muted-foreground">{reel.likesCount}</span>
                  </button>
                  
                  <button
                    onClick={() => { setSelectedReel(reel); fetchComments(reel.id) }}
                    className="flex items-center gap-1 text-sm"
                  >
                    <MessageCircle className="w-5 h-5 text-muted-foreground" />
                    <span className="text-muted-foreground">{reel.commentsCount}</span>
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Comments Dialog */}
      <Dialog open={!!selectedReel} onOpenChange={(open) => !open && setSelectedReel(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Comments</DialogTitle>
          </DialogHeader>
          
          <div className="max-h-80 overflow-y-auto space-y-3">
            {commentsLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : comments.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No comments yet</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={comment.profile?.avatarUrl || undefined} />
                    <AvatarFallback>{comment.profile?.displayName?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {comment.profile?.displayName || 'Anonymous'}
                    </p>
                    <p className="text-sm text-muted-foreground">{comment.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          
          <div className="flex gap-2 mt-4">
            <Input
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
            />
            <Button size="icon" onClick={handleAddComment} disabled={!newComment.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
