import StatusCard from '../components/StatusCard';
import ResourceInventory from '../components/ResourceInventory';
import MetricsOverview from '../components/MetricsOverview';
import ContainerMonitoring from '../components/ContainerMonitoring';

import { useHealth } from '../hooks/useHealth';
import { useResources } from '../hooks/useResources';
import { useMetrics } from '../hooks/useMetrics';

function Dashboard() {
  const {
    api,
    database,
    lastChecked,
    checkHealth,
  } = useHealth();

  const {
    resources,
    loading,
    error,
    refreshResources,
    createResource,
    updateResource,
    deleteResource,
  } = useResources();

  const {
    metrics,
    loading: metricsLoading,
    error: metricsError,
    lastUpdated,
    refreshMetrics,
  } = useMetrics();

  const services = [
    {
      title: 'Backend API',
      status: api.status,
      description: 'Node.js and Express application',
      timestamp: api.timestamp,
    },
    {
      title: 'PostgreSQL Database',
      status: database.status,
      description: 'PostgreSQL database service',
      timestamp: database.timestamp,
    },
  ];

  const activeResources = resources.filter(
    (resource) => resource.status === 'active'
  ).length;

  const resourcesNeedingAttention =
    resources.length - activeResources;

  function refreshDashboard() {
    checkHealth();
    refreshResources();
    refreshMetrics();
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>CloudOps</span>
        </div>

        <nav className="navigation">
          <p className="nav-label">WORKSPACE</p>

          <a href="#overview" className="nav-link active">
            <span>▦</span>
            Overview
          </a>

          <a href="#services" className="nav-link">
            <span>◈</span>
            Services
          </a>

          <a href="#monitoring" className="nav-link">
            <span>⌁</span>
            Monitoring
          </a>

          <a href="#infrastructure" className="nav-link">
            <span>⌘</span>
            Infrastructure
          </a>

          <p className="nav-label">MANAGEMENT</p>

          <a href="#settings" className="nav-link">
            <span>⚙</span>
            Settings
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">MK</div>

          <div>
            <strong>Michael Kimani</strong>
            <span>Cloud Engineer</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">
              Workspace / Overview
            </span>

            <h1>Cloud Operations</h1>
          </div>

          <div className="topbar-actions">
            <span className="environment-label">
              DEVELOPMENT
            </span>

            <button
              className="refresh-button"
              onClick={refreshDashboard}
            >
              ↻ Refresh
            </button>
          </div>
        </header>

        <section className="welcome-section" id="overview">
          <div>
            <h2>Infrastructure Overview</h2>

            <p>
              Monitor your application services and
              infrastructure health.
            </p>
          </div>

          <span className="last-checked">
            Last checked: {lastChecked || 'Checking...'}
          </span>
        </section>

        <section className="metrics-grid">
          <div className="metric-card">
            <span className="metric-label">
              Managed Resources
            </span>

            <strong className="metric-value">
              {loading ? '—' : resources.length}
            </strong>

            <span className="metric-description">
              Registered infrastructure resources
            </span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              Active Resources
            </span>

            <strong className="metric-value">
              {loading ? '—' : activeResources}
            </strong>

            <span className="metric-description">
              Resources marked active
            </span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              Needs Attention
            </span>

            <strong className="metric-value">
              {loading ? '—' : resourcesNeedingAttention}
            </strong>

            <span className="metric-description">
              Inactive, maintenance or unknown
            </span>
          </div>
        </section>

        <MetricsOverview
          metrics={metrics}
          loading={metricsLoading}
          error={metricsError}
          lastUpdated={lastUpdated}
        />

        <ContainerMonitoring />

        <section className="services-section" id="services">
          <div className="section-heading">
            <div>
              <h2>Service Health</h2>

              <p>
                Live health information from your backend.
              </p>
            </div>

            <span className="live-indicator">
              LIVE MONITORING
            </span>
          </div>

          <div className="status-grid">
            {services.map((service) => (
              <StatusCard
                key={service.title}
                {...service}
              />
            ))}
          </div>
        </section>

        <ResourceInventory
          resources={resources}
          loading={loading}
          error={error}
          onRefresh={refreshResources}
          onCreate={createResource}
          onUpdateStatus={(id, status) =>
            updateResource(id, { status })
          }
          onDelete={deleteResource}
        />

        <footer className="dashboard-footer">
          CloudOps Dashboard · Built with React, Node.js
          and PostgreSQL
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
