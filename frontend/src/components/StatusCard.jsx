function StatusCard({ title, status, description, timestamp }) {
  const normalizedStatus = status.toLowerCase();

  const statusLabels = {
    ok: 'Operational',
    checking: 'Checking',
    error: 'Unavailable',
  };

  return (
    <div className="status-card">
      <div className="status-card-header">
        <h3>{title}</h3>

        <span className={`status-badge ${normalizedStatus}`}>
          {statusLabels[normalizedStatus] || status}
        </span>
      </div>

      <p className="status-description">{description}</p>

      <div className="status-card-footer">
        <span>Last response</span>

        <span>
          {timestamp
            ? new Date(timestamp).toLocaleTimeString()
            : 'No response'}
        </span>
      </div>
    </div>
  );
}

export default StatusCard;