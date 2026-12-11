import { useEffect } from 'react';

export type NotificationLevel = 'success' | 'error' | 'warning' | 'info';
export type NotificationMsg = { level: NotificationLevel; text: string } | null;

type Props = {
  message: NotificationMsg;
  onClose: () => void;
};

export function Notification({ message, onClose }: Props) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className={`notification ${message.level}`} onClick={onClose}>
      <strong style={{ textTransform: 'capitalize' }}>{message.level}</strong>
      <div style={{ marginTop: 4, color: 'var(--text)' }}>{message.text}</div>
    </div>
  );
}
