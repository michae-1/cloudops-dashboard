import { useCallback, useEffect, useState } from 'react';

function formatBytes(bytes) {
  if (bytes == null) return '—';

  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let index = 0;

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }

  return `${value.toFixed(1)} ${units[index]}`;
}

function formatUptime(startedAt) {
  if (!startedAt) return '—';

  const start = new Date(startedAt).getTime();
  if (!Number.isFinite(start)) return '—';

  const minutes = Math.floor((Date.now() - start) / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes % 60}m`;

  return `${minutes}m`;
}

function ContainerMonitoring() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(
        '/host-metrics/containers.json',
        { cache: 'no-store' }
      );

      if (!response.ok) {
        throw new Error(`Metrics request failed: ${response.status}`);
      }

      const result = await response.json();

      if (result.error) throw new Error(result.error);

      setData(result);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      refresh();
    }, 0);

    const interval = setInterval(refresh, 10000);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [refresh]);

  return (
    <section className="container-monitoring-section" id="infrastructure">
      <div className="section-heading">
        <div>
          <h2>Docker Container Monitoring</h2>
          <p>Live resource utilization across your Docker services.</p>
        </div>

        <span className="live-indicator">10s REFRESH</span>
      </div>

      {error && (
        <div className="container-monitoring-message">
          Collector unavailable: {error}
        </div>
      )}

      {!data && !error && (
        <div className="container-monitoring-message">
          Loading container metrics...
        </div>
      )}

      {data && (
        <>
          <div className="container-monitoring-grid">
            {data.containers.map((container) => {
              const healthy =
                container.status === 'running' &&
                ['healthy', 'not-configured'].includes(container.health);

              return (
                <article className="container-monitoring-card" key={container.name}>
                  <div className="container-card-header">
                    <div>
                      <h3>{container.name.replace('cloudops-', '')}</h3>
                      <span>{container.image}</span>
                    </div>

                    <span className={`container-state ${healthy ? 'healthy' : 'unhealthy'}`}>
                      {container.status}
                    </span>
                  </div>

                  <div className="container-card-metrics">
                    <div>
                      <span>CPU usage</span>
                      <strong>
                        {container.cpuPercent == null
                          ? '—'
                          : `${container.cpuPercent.toFixed(2)}%`}
                      </strong>
                    </div>

                    <div>
                      <span>Memory usage</span>
                      <strong>{formatBytes(container.memoryUsageBytes)}</strong>
                    </div>

                    <div>
                      <span>Memory utilization</span>
                      <strong>
                        {container.memoryPercent == null
                          ? '—'
                          : `${container.memoryPercent.toFixed(2)}%`}
                      </strong>
                    </div>

                    <div>
                      <span>Restarts</span>
                      <strong>{container.restartCount ?? '—'}</strong>
                    </div>

                    <div>
                      <span>Uptime</span>
                      <strong>{formatUptime(container.startedAt)}</strong>
                    </div>

                    <div>
                      <span>Health check</span>
                      <strong>{container.health || 'unknown'}</strong>
                    </div>
                  </div>

                  <div className="container-card-footer">
                    Memory limit: {formatBytes(container.memoryLimitBytes)}
                    {' · '}
                    Processes: {container.processCount ?? '—'}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="container-monitoring-footer">
            Last collected: {new Date(data.timestamp).toLocaleTimeString()}
          </div>
        </>
      )}
    </section>
  );
}

export default ContainerMonitoring;
