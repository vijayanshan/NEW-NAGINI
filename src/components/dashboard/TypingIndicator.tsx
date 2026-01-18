import { motion } from 'framer-motion';

interface TypingIndicatorProps {
  users: { id: string; displayName: string }[];
}

const TypingIndicator = ({ users }: TypingIndicatorProps) => {
  if (users.length === 0) return null;

  const displayText = users.length === 1
    ? `${users[0].displayName} is typing`
    : users.length === 2
    ? `${users[0].displayName} and ${users[1].displayName} are typing`
    : `${users[0].displayName} and ${users.length - 1} others are typing`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"
    >
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 bg-muted-foreground/60 rounded-full"
            animate={{
              y: [0, -4, 0],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
      <span className="text-xs">{displayText}</span>
    </motion.div>
  );
};

export default TypingIndicator;
