
const { test, after } = require('node:test');
const assert = require('node:assert/strict');

// Safety guard: never run these tests against the application database.
if (process.env.DB_NAME !== 'cloudops_dashboard_test') {
  throw new Error(
    'SAFETY CHECK FAILED: Set DB_NAME=cloudops_dashboard_test before running tests.'
  );
}

process.env.DB_HOST = '127.0.0.1';
process.env.DB_PORT = '5432';

const app = require('../src/app');
const pool = require('../src/config/database');

let server;
let baseUrl;
let createdResourceId;

test('CloudOps Dashboard API integration tests', async (t) => {
  server = app.listen(0, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. API health
    await t.test('API health endpoint responds successfully', async () => {
      const response = await fetch(`${baseUrl}/health`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, 'ok');
      assert.equal(body.service, 'cloudops-dashboard-api');
    });

    // 2. Database health
    await t.test('Database health endpoint responds successfully', async () => {
      const response = await fetch(`${baseUrl}/health/database`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, 'ok');
      assert.equal(body.database, 'connected');
    });

    // 3. Database health failure
    await t.test('Database health returns 503 when database query fails', async () => {
      const originalQuery = pool.query;

      pool.query = async () => {
        throw new Error('Simulated database failure');
      };

      try {
        const response = await fetch(`${baseUrl}/health/database`);
        const body = await response.json();

        assert.equal(response.status, 503);
        assert.equal(body.status, 'error');
        assert.equal(body.database, 'disconnected');
      } finally {
        pool.query = originalQuery;
      }
    });

    // 4. Resource listing
    await t.test('Resource list endpoint returns an array', async () => {
      const response = await fetch(`${baseUrl}/resources`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, 'ok');
      assert.ok(Array.isArray(body.resources));
    });

    // 5. Unknown endpoint
    await t.test('Unknown endpoint returns 404', async () => {
      const response = await fetch(`${baseUrl}/unknown-endpoint`);
      const body = await response.json();

      assert.equal(response.status, 404);
      assert.equal(body.status, 'error');
      assert.equal(body.message, 'Endpoint not found');
    });

    // 6. Resource database failure
    await t.test('Resource database errors return a generic 500 response', async () => {
      const originalQuery = pool.query;

      pool.query = async () => {
        throw new Error('Simulated resource query failure');
      };

      try {
        const response = await fetch(`${baseUrl}/resources`);
        const body = await response.json();

        assert.equal(response.status, 500);
        assert.equal(body.status, 'error');
        assert.equal(body.message, 'Internal server error');
      } finally {
        pool.query = originalQuery;
      }
    });

    // 7. Blank resource name
    await t.test('Invalid resource creation is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: ' ',
          resource_type: 'server'
        })
      });

      assert.equal(response.status, 400);
    });

    // 8. Missing required fields
    await t.test('Missing required fields are rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Incomplete Resource'
        })
      });

      assert.equal(response.status, 400);
    });

    // 9. Invalid field type
    await t.test('Non-string resource fields are rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Invalid Type Resource',
          resource_type: 123
        })
      });

      assert.equal(response.status, 400);
    });

    // 10. Excessive field length
    await t.test('Resource names exceeding the length limit are rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'x'.repeat(151),
          resource_type: 'server'
        })
      });

      assert.equal(response.status, 400);
    });

    // 11. Null nullable field
    await t.test('Nullable resource fields accept null values', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Nullable Field Test',
          resource_type: 'server',
          provider: null
        })
      });

      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(body.resource.provider, null);

      await pool.query(
        'DELETE FROM resources WHERE id = $1',
        [body.resource.id]
      );
    });

    // 12. Malformed JSON
    await t.test('Malformed JSON is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ "name": '
      });

      assert.equal(response.status, 400);
    });

    // 13. Oversized JSON
    await t.test('Oversized JSON request is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Oversized Test Resource',
          resource_type: 'server',
          description: 'x'.repeat(110 * 1024)
        })
      });

      assert.equal(response.status, 413);
    });

    // 14. Unsupported resource status
    await t.test('Unsupported resource status is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Server',
          resource_type: 'server',
          status: 'broken'
        })
      });

      assert.equal(response.status, 400);
    });

    // 15. Unexpected fields
    await t.test('Unexpected resource fields are rejected', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Server',
          resource_type: 'server',
          admin: true
        })
      });

      assert.equal(response.status, 400);
    });

    // 16. Invalid resource ID
    await t.test('Invalid resource ID is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources/not-a-number`);

      assert.equal(response.status, 400);
    });

    // 17. Zero resource ID
    await t.test('Zero resource ID is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources/0`);

      assert.equal(response.status, 400);
    });

    // 18. Negative resource ID
    await t.test('Negative resource ID is rejected', async () => {
      const response = await fetch(`${baseUrl}/resources/-1`);

      assert.equal(response.status, 400);
    });

    // 19. Resource ID exceeding PostgreSQL BIGINT
    await t.test('Oversized resource ID is rejected', async () => {
      const response = await fetch(
        `${baseUrl}/resources/9223372036854775808`
      );

      assert.equal(response.status, 400);
    });

    // 20. Create resource
    await t.test('A resource can be created', async () => {
      const response = await fetch(`${baseUrl}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Automated Test Server',
          resource_type: 'server',
          provider: 'AWS',
          region: 'af-south-1',
          environment: 'testing',
          status: 'active',
          description: 'Created by automated integration tests'
        })
      });

      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(body.status, 'ok');
      assert.equal(body.resource.name, 'Automated Test Server');

      createdResourceId = body.resource.id;

      assert.ok(createdResourceId);
    });

    // 21. Retrieve resource
    await t.test('A resource can be retrieved by ID', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`
      );

      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.resource.id, createdResourceId);
    });

    // 22. Empty PATCH
    await t.test('Empty PATCH request is rejected', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        }
      );

      assert.equal(response.status, 400);
    });

    // 23. Invalid PATCH status
    await t.test('Invalid PATCH status is rejected', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'broken' })
        }
      );

      assert.equal(response.status, 400);
    });

    // 24. Unknown PATCH field
    await t.test('Unknown PATCH fields are rejected', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ admin: true })
        }
      );

      assert.equal(response.status, 400);
    });

    // 25. Update resource
    await t.test('A resource can be updated', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'maintenance' })
        }
      );

      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.resource.status, 'maintenance');
    });

    // 26. Delete resource
    await t.test('A resource can be deleted', async () => {
      const response = await fetch(
        `${baseUrl}/resources/${createdResourceId}`,
        {
          method: 'DELETE'
        }
      );

      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.message, 'Resource deleted');

      createdResourceId = null;
    });

    // 27. Retrieve nonexistent resource
    await t.test('A nonexistent resource returns 404', async () => {
      const response = await fetch(
        `${baseUrl}/resources/999999999999`
      );

      assert.equal(response.status, 404);
    });

    // 28. Update nonexistent resource
    await t.test('Updating a nonexistent resource returns 404', async () => {
      const response = await fetch(
        `${baseUrl}/resources/999999999999`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'active' })
        }
      );

      assert.equal(response.status, 404);
    });

    // 29. Delete nonexistent resource
    await t.test('Deleting a nonexistent resource returns 404', async () => {
      const response = await fetch(
        `${baseUrl}/resources/999999999999`,
        {
          method: 'DELETE'
        }
      );

      assert.equal(response.status, 404);
    });

  } finally {
    // Clean up any resource left behind by a failed test.
    if (createdResourceId) {
      await pool.query(
        'DELETE FROM resources WHERE id = $1',
        [createdResourceId]
      );
    }
  }
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  await pool.end();
});
