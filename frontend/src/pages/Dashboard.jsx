import StatusCard from '../components/StatusCard';
import { useHealth } from '../hooks/useHealth';

function Dashboard() {
  const {
    api,
    database,
    lastChecked,
    checkHealth,
  } = useHealth();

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

  const operationalCount = services.filter(
    (service) => service.status === 'ok'
  ).length;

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
            <span className="breadcrumb">Workspace / Overview</span>
            <h1>Cloud Operations</h1>
          </div>

          <div className="topbar-actions">
            <span className="environment-label">
              DEVELOPMENT
            </span>

            <button
              className="refresh-button"
              onClick={checkHealth}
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
              Total Services
            </span>

            <strong className="metric-value">2</strong>

            <span className="metric-description">
              Monitored services
            </span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              Operational Services
            </span>

            <strong className="metric-value">
              {operationalCount}
            </strong>

            <span className="metric-description">
              Currently operational
            </span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              Unavailable Services
            </span>

            <strong className="metric-value">
              {services.length - operationalCount}
            </strong>

            <span className="metric-description">
              Services requiring attention
            </span>
          </div>
        </section>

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

        <footer className="dashboard-footer">
          CloudOps Dashboard · Built with React, Node.js
          and PostgreSQL
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;