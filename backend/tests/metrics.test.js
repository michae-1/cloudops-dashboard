const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const metricsService = require('../src/services/metrics');
const metricsRoutes = require('../src/routes/metrics');

test('Metrics service and API tests', async (t) => {
  await t.test('Metrics initially expose the expected structure', () => {
    const metrics = metricsService.getMetrics();

    assert.equal(metrics.application.status, 'running');
    assert.equal(typeof metrics.application.uptimeSeconds, 'number');
    assert.equal(typeof metrics.application.nodeVersion, 'string');
    assert.equal(typeof metrics.application.environment, 'string');

    assert.equal(metrics.requests.total, 0);
    assert.equal(metrics.requests.errors, 0);
    assert.equal(metrics.requests.averageResponseTimeMs, 0);

    assert.equal(typeof metrics.system.memoryUsageBytes, 'number');
    assert.equal(typeof metrics.system.heapUsedBytes, 'number');
    assert.equal(typeof metrics.system.heapTotalBytes, 'number');
    assert.equal(typeof metrics.system.cpuUserMicroseconds, 'number');
    assert.equal(typeof metrics.system.cpuSystemMicroseconds, 'number');

    assert.ok(Number.isFinite(Date.parse(metrics.timestamp)));
  });

  await t.test('Successful requests increment totals without incrementing errors', () => {
    const before = metricsService.getMetrics();

    metricsService.recordRequest(200, 20);

    const after = metricsService.getMetrics();

    assert.equal(after.requests.total, before.requests.total + 1);
    assert.equal(after.requests.errors, before.requests.errors);
  });

  await t.test('Failed requests increment both totals and errors', () => {
    const before = metricsService.getMetrics();

    metricsService.recordRequest(500, 40);

    const after = metricsService.getMetrics();

    assert.equal(after.requests.total, before.requests.total + 1);
    assert.equal(after.requests.errors, before.requests.errors + 1);
  });

  await t.test('Average response time is calculated correctly', () => {
    const before = metricsService.getMetrics();

    metricsService.recordRequest(200, 20);
    metricsService.recordRequest(200, 40);

    const after = metricsService.getMetrics();

    const expectedTotal = before.requests.total + 2;
    const expectedAverage = (
      before.requests.averageResponseTimeMs * before.requests.total + 60
    ) / expectedTotal;

    assert.equal(
      after.requests.averageResponseTimeMs,
      Number(expectedAverage.toFixed(2))
    );
  });

  await t.test('Metrics route returns HTTP 200 and valid metrics JSON', async () => {
    const app = express();
    app.use('/metrics', metricsRoutes);

    const server = app.listen(0, '127.0.0.1');

    try {
      await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
      });

      const address = server.address();
      const response = await fetch(
        `http://127.0.0.1:${address.port}/metrics`
      );
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.application.status, 'running');
      assert.equal(typeof body.requests.total, 'number');
      assert.equal(typeof body.requests.errors, 'number');
      assert.equal(typeof body.requests.averageResponseTimeMs, 'number');
      assert.equal(typeof body.system.memoryUsageBytes, 'number');
      assert.ok(Number.isFinite(Date.parse(body.timestamp)));
    } finally {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  });
});
