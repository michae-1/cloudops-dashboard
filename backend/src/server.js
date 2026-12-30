const express = require('express');
const healthRoutes = require('./routes/health');
const databaseRoutes = require('./routes/database');

const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use('/health', healthRoutes);
app.use('/health/database', databaseRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CloudOps Dashboard API running on port ${PORT}`);
});