function formatUptime(seconds) {
  if (seconds == null) return '—';

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return `${days}d ${hours}h ${minutes}m`;
}

function formatBytes(bytes) {
  if (bytes == null) return '—';

  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function MetricsOverview({ metrics, loading, error, lastUpdated }) {
  if (loading && !metrics) {
    return (
      <section className="monitoring-section">
        <h2>Application Monitoring</h2>
        <p className="monitoring-message">Loading application metrics...</p>
      </section>
    );
  }

  if (!metrics) {
    return (
      <section className="monitoring-section">
        <h2>Application Monitoring</h2>
        <p className="monitoring-error">
          Unable to load metrics: {error || 'Unknown error'}
        </p>
      </section>
    );
  }

  const requests = metrics.requests;
  const system = metrics.system;
  const application = metrics.application;

  const errorRate = requests.total
    ? ((requests.errors / requests.total) * 100).toFixed(1)
    : '0.0';

  const memoryPercentage = system.heapTotalBytes
    ? Math.min(
        100,
        (system.heapUsedBytes / system.heapTotalBytes) * 100
      )
    : 0;

  const cards = [
    {
      label: 'API Uptime',
      value: formatUptime(application.uptimeSeconds),
      description: 'Backend running time',
    },
    {
      label: 'Total Requests',
      value: requests.total.toLocaleString(),
      description: 'Requests handled since restart',
    },
    {
      label: 'Error Rate',
      value: `${errorRate}%`,
      description: `${requests.errors} failed requests`,
    },
    {
      label: 'Average Response',
      value: `${requests.averageResponseTimeMs} ms`,
      description: 'Average API response time',
    },
  ];

  return (
    <section className="monitoring-section" id="monitoring">
      <div className="section-heading">
        <div>
          <h2>Application Monitoring</h2>
          <p>Live backend performance and system metrics.</p>
        </div>

        <span className="monitoring-refresh">
          AUTO REFRESH · 10 SEC
        </span>
      </div>

      {error && (
        <p className="monitoring-warning">
          Refresh failed. Showing the last available metrics.
        </p>
      )}

      <div className="monitoring-grid">
        {cards.map((card) => (
          <div className="monitoring-card" key={card.label}>
            <span className="metric-label">{card.label}</span>
            <strong className="monitoring-value">{card.value}</strong>
            <span className="metric-description">
              {card.description}
            </span>
          </div>
        ))}
      </div>

      <div className="system-metrics-card">
        <div className="system-metrics-heading">
          <div>
            <h3>Memory Utilization</h3>
            <p>Node.js heap usage</p>
          </div>

          <strong>{memoryPercentage.toFixed(1)}%</strong>
        </div>

        <div
          className="memory-progress-track"
          role="progressbar"
          aria-label="Node.js heap utilization"
          aria-valuenow={Math.round(memoryPercentage)}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            className="memory-progress-fill"
            style={{ width: `${memoryPercentage}%` }}
          />
        </div>

        <div className="memory-details">
          <span>Used: {formatBytes(system.heapUsedBytes)}</span>
          <span>Total: {formatBytes(system.heapTotalBytes)}</span>
          <span>RSS: {formatBytes(system.memoryUsageBytes)}</span>
        </div>
      </div>

      <div className="monitoring-footer">
        <span>Runtime: {application.nodeVersion}</span>
        <span>Environment: {application.environment}</span>
        <span>
          Updated: {lastUpdated
            ? lastUpdated.toLocaleTimeString()
            : 'Waiting...'}
        </span>
      </div>
    </section>
  );
}

export default MetricsOverview;
