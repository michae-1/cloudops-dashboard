import { useState } from 'react';

const initialForm = {
  name: '',
  resource_type: 'server',
  provider: 'AWS',
  region: '',
  environment: 'development',
  status: 'active',
  description: '',
};

function ResourceInventory({
  resources,
  loading,
  error,
  onRefresh,
  onCreate,
  onUpdateStatus,
  onDelete,
}) {
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setActionError(null);

    try {
      await onCreate(form);
      setForm(initialForm);
      setShowForm(false);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, status) {
    setActionError(null);

    try {
      await onUpdateStatus(id, status);
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function handleDelete(resource) {
    const confirmed = window.confirm(
      `Delete "${resource.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionError(null);

    try {
      await onDelete(resource.id);
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <section className="inventory-section" id="infrastructure">
      <div className="section-heading inventory-heading">
        <div>
          <h2>Resource Inventory</h2>
          <p>Manage infrastructure resources stored in PostgreSQL.</p>
        </div>

        <div className="inventory-actions">
          <button
            className="refresh-button"
            onClick={onRefresh}
            disabled={loading}
          >
            ↻ Refresh
          </button>

          <button
            className="primary-button"
            onClick={() => {
              setActionError(null);
              setShowForm((previous) => !previous);
            }}
          >
            {showForm ? 'Cancel' : '+ Add Resource'}
          </button>
        </div>
      </div>

      {showForm && (
        <form className="resource-form" onSubmit={handleSubmit}>
          <h3>Add Infrastructure Resource</h3>

          <div className="form-grid">
            <label>
              Resource Name *
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Production API Server"
                maxLength={150}
                required
              />
            </label>

            <label>
              Resource Type *
              <select
                name="resource_type"
                value={form.resource_type}
                onChange={handleChange}
                required
              >
                <option value="server">Server</option>
                <option value="database">Database</option>
                <option value="storage">Storage</option>
                <option value="network">Network</option>
                <option value="container">Container</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label>
              Cloud Provider
              <select
                name="provider"
                value={form.provider}
                onChange={handleChange}
              >
                <option value="AWS">AWS</option>
                <option value="GCP">Google Cloud</option>
                <option value="Azure">Microsoft Azure</option>
                <option value="On-premises">On-premises</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label>
              Region
              <input
                name="region"
                value={form.region}
                onChange={handleChange}
                placeholder="e.g. af-south-1"
                maxLength={100}
              />
            </label>

            <label>
              Environment
              <select
                name="environment"
                value={form.environment}
                onChange={handleChange}
              >
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
                <option value="testing">Testing</option>
              </select>
            </label>

            <label>
              Initial Status
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="maintenance">Maintenance</option>
                <option value="unknown">Unknown</option>
              </select>
            </label>
          </div>

          <label className="full-width-field">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe this infrastructure resource..."
              rows={3}
            />
          </label>

          {actionError && (
            <p className="inventory-error">{actionError}</p>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Saving...' : 'Save Resource'}
          </button>
        </form>
      )}

      {(error || actionError) && (
        <div className="inventory-error" role="alert">
          {actionError || error}
        </div>
      )}

      {loading ? (
        <div className="inventory-message">
          Loading infrastructure resources...
        </div>
      ) : resources.length === 0 ? (
        <div className="inventory-empty">
          <h3>No resources registered</h3>
          <p>Add your first infrastructure resource to get started.</p>
        </div>
      ) : (
        <div className="resource-grid">
          {resources.map((resource) => (
            <article className="resource-card" key={resource.id}>
              <div className="resource-card-header">
                <div>
                  <span className="resource-type">
                    {resource.resource_type}
                  </span>

                  <h3>{resource.name}</h3>
                </div>

                <span
                  className={`resource-status ${resource.status}`}
                >
                  {resource.status}
                </span>
              </div>

              <div className="resource-details">
                <p>
                  <span>Provider</span>
                  <strong>{resource.provider || 'Not specified'}</strong>
                </p>

                <p>
                  <span>Region</span>
                  <strong>{resource.region || 'Not specified'}</strong>
                </p>

                <p>
                  <span>Environment</span>
                  <strong>{resource.environment}</strong>
                </p>

                <p>
                  <span>Resource ID</span>
                  <strong>#{resource.id}</strong>
                </p>
              </div>

              {resource.description && (
                <p className="resource-description">
                  {resource.description}
                </p>
              )}

              <div className="resource-card-actions">
                <label>
                  Status
                  <select
                    value={resource.status}
                    onChange={(event) =>
                      handleStatusChange(
                        resource.id,
                        event.target.value
                      )
                    }
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="unknown">Unknown</option>
                  </select>
                </label>

                <button
                  className="delete-button"
                  onClick={() => handleDelete(resource)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default ResourceInventory;
