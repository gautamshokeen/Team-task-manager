const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const logActivity = async ({ action, detail, taskId, actorId }) => {
  await prisma.activityLog.create({
    data: { action, detail, taskId, actorId }
  });
};

const getTasks = async (req, res) => {
  try {
    const { projectId, search, status, assigneeId, due, priority } = req.query;
    const filter = projectId ? { projectId } : {};

    if (search) {
      filter.OR = [
        { title: { contains: search } },
        { description: { contains: search } }
      ];
    }

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    if (priority && priority !== 'ALL') {
      filter.priority = priority;
    }

    if (assigneeId && assigneeId !== 'ALL') {
      filter.assignedToId = assigneeId === 'UNASSIGNED' ? null : assigneeId;
    }

    if (due && due !== 'ALL') {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrowStart = new Date(todayStart);
      tomorrowStart.setDate(tomorrowStart.getDate() + 1);

      if (due === 'OVERDUE') {
        filter.dueDate = { lt: now };
        filter.status = { not: 'COMPLETED' };
      }

      if (due === 'TODAY') {
        filter.dueDate = { gte: todayStart, lt: tomorrowStart };
      }

      if (due === 'UPCOMING') {
        filter.dueDate = { gte: tomorrowStart };
      }
    }
    
    if (req.user.role === 'MEMBER') {
      filter.assignedToId = req.user.id;
    }

    const tasks = await prisma.task.findMany({
      where: filter,
      include: {
        project: { select: { name: true } },
        assignedTo: { select: { name: true } },
        comments: {
          include: { author: { select: { name: true, role: true } } },
          orderBy: { createdAt: 'asc' }
        },
        activities: {
          include: { actor: { select: { name: true, role: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createTask = async (req, res) => {
  try {
    const { title, description, dueDate, projectId, assignedToId, priority } = req.body;
    const normalizedPriority = priority || 'MEDIUM';

    if (!VALID_PRIORITIES.includes(normalizedPriority)) {
      return res.status(400).json({ error: 'Invalid priority' });
    }
    
    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority: normalizedPriority,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assignedToId
      }
    });

    await logActivity({
      action: 'TASK_CREATED',
      detail: `Created task "${task.title}"`,
      taskId: task.id,
      actorId: req.user.id
    });

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: { status }
    });

    await logActivity({
      action: 'STATUS_CHANGED',
      detail: `Changed status to ${status.replace('_', ' ')}`,
      taskId: task.id,
      actorId: req.user.id
    });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const updateTaskPriority = async (req, res) => {
  try {
    const { priority } = req.body;

    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Invalid priority' });
    }

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: { priority }
    });

    await logActivity({
      action: 'PRIORITY_CHANGED',
      detail: `Changed priority to ${priority}`,
      taskId: task.id,
      actorId: req.user.id
    });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const addComment = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment is required' });
    }

    const comment = await prisma.taskComment.create({
      data: {
        content: content.trim(),
        taskId: req.params.id,
        authorId: req.user.id
      },
      include: { author: { select: { name: true, role: true } } }
    });

    await logActivity({
      action: 'COMMENT_ADDED',
      detail: 'Added a comment',
      taskId: req.params.id,
      actorId: req.user.id
    });

    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getActivity = async (req, res) => {
  try {
    const activities = await prisma.activityLog.findMany({
      include: {
        actor: { select: { name: true, role: true } },
        task: { select: { title: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    res.json(activities);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await prisma.task.delete({
      where: { id: req.params.id }
    });

    await prisma.activityLog.create({
      data: {
        action: 'TASK_DELETED',
        detail: `Deleted task "${task.title}"`,
        actorId: req.user.id
      }
    });

    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getTasks, createTask, updateTaskStatus, updateTaskPriority, addComment, getActivity, deleteTask };
