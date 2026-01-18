import { cn } from '@/lib/utils';

interface OnlineStatusBadgeProps {
  isOnline: boolean;
  lastSeen?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const OnlineStatusBadge = ({ 
  isOnline, 
  lastSeen, 
  size = 'sm',
  showLabel = false 
}: OnlineStatusBadgeProps) => {
  const sizeClasses = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const formatLastSeen = (dateString?: string) => {
    if (!dateString) return 'Offline';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  };

  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <span
          className={cn(
            'block rounded-full',
            sizeClasses[size],
            isOnline 
              ? 'bg-green-500' 
              : 'bg-muted-foreground/40'
          )}
        />
        {isOnline && (
          <span
            className={cn(
              'absolute inset-0 rounded-full bg-green-500 animate-ping opacity-75',
              sizeClasses[size]
            )}
          />
        )}
      </div>
      {showLabel && (
        <span className="text-xs text-muted-foreground">
          {isOnline ? 'Online' : formatLastSeen(lastSeen)}
        </span>
      )}
    </div>
  );
};

export default OnlineStatusBadge;
