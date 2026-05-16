const express = require('express');
const router = express.Router();
const { register, login, getMe, getUsers, updateUser, deleteUser, getProfile } = require('../controllers/auth');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticateToken, getMe);
router.get('/users', authenticateToken, getUsers);
router.get('/profile', authenticateToken, getProfile);
router.patch('/users/:id', authenticateToken, requireAdmin, updateUser);
router.delete('/users/:id', authenticateToken, requireAdmin, deleteUser);

module.exports = router;
