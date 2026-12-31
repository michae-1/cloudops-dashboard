const express = require('express');
const { getMetrics } = require('../services/metrics');

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json(getMetrics());
});

module.exports = router;
