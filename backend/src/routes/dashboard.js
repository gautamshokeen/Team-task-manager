const express = require('express');
const router = express.Router();
const { getStats, getReport } = require('../controllers/dashboard');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/stats', authenticateToken, getStats);
router.get('/reports/:type', authenticateToken, requireAdmin, getReport);

module.exports = router;
