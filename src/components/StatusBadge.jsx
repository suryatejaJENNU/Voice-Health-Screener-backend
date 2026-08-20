const LABELS = {
  idle: { text: 'Not connected', cls: 'status-idle' },
  connecting: { text: 'Connecting…', cls: 'status-connecting' },
  listening: { text: 'Listening', cls: 'status-listening' },
  thinking: { text: 'Thinking…', cls: 'status-thinking' },
  speaking: { text: 'Speaking', cls: 'status-speaking' },
  ended: { text: 'Call ended', cls: 'status-ended' },
};

export default function StatusBadge({ status }) {
  const { text, cls } = LABELS[status] || LABELS.idle;
  return <span className={`status-badge ${cls}`}>{text}</span>;
}
