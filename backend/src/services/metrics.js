const metrics = {
  totalRequests: 0,
  errorRequests: 0,
  totalResponseTimeMs: 0
};

function recordRequest(statusCode, durationMs) {
  metrics.totalRequests++;

  if (statusCode >= 400) {
    metrics.errorRequests++;
  }

  metrics.totalResponseTimeMs += durationMs;
}

function getMetrics() {
  const memory = process.memoryUsage();
  const cpu = process.cpuUsage();

  return {
    application: {
      status: 'running',
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development'
    },
    requests: {
      total: metrics.totalRequests,
      errors: metrics.errorRequests,
      averageResponseTimeMs: metrics.totalRequests
        ? Number((metrics.totalResponseTimeMs / metrics.totalRequests).toFixed(2))
        : 0
    },
    system: {
      memoryUsageBytes: memory.rss,
      heapUsedBytes: memory.heapUsed,
      heapTotalBytes: memory.heapTotal,
      cpuUserMicroseconds: cpu.user,
      cpuSystemMicroseconds: cpu.system
    },
    timestamp: new Date().toISOString()
  };
}

module.exports = { recordRequest, getMetrics };
