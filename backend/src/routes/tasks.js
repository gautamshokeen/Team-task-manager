const express = require('express');
const router = express.Router();
const { getTasks, createTask, updateTaskStatus, updateTaskPriority, addComment, getActivity, deleteTask } = require('../controllers/tasks');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, getTasks);
router.get('/activity', authenticateToken, requireAdmin, getActivity);
router.post('/', authenticateToken, requireAdmin, createTask);
router.patch('/:id/status', authenticateToken, updateTaskStatus); // Members can update status
router.patch('/:id/priority', authenticateToken, requireAdmin, updateTaskPriority);
router.post('/:id/comments', authenticateToken, addComment);
router.delete('/:id', authenticateToken, requireAdmin, deleteTask);

module.exports = router;
