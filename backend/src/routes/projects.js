const express = require('express');
const router = express.Router();
const { getProjects, getProjectById, createProject, deleteProject } = require('../controllers/projects');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, getProjects);
router.get('/:id', authenticateToken, getProjectById);
router.post('/', authenticateToken, requireAdmin, createProject);
router.delete('/:id', authenticateToken, requireAdmin, deleteProject);

module.exports = router;
