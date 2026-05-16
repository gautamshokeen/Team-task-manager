const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getStats = async (req, res) => {
  try {
    const isMember = req.user.role === 'MEMBER';
    const filter = isMember ? { assignedToId: req.user.id } : {};

    const totalTasks = await prisma.task.count({ where: filter });
    const pendingTasks = await prisma.task.count({ where: { ...filter, status: 'PENDING' } });
    const inProgressTasks = await prisma.task.count({ where: { ...filter, status: 'IN_PROGRESS' } });
    const completedTasks = await prisma.task.count({ where: { ...filter, status: 'COMPLETED' } });
    
    const now = new Date();
    const overdueTasks = await prisma.task.count({
      where: {
        ...filter,
        status: { not: 'COMPLETED' },
        dueDate: { lt: now }
      }
    });

    const totalProjects = isMember ? 0 : await prisma.project.count();
    const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const activeTasks = pendingTasks + inProgressTasks;
    const statusBreakdown = [
      { status: 'Pending', value: pendingTasks },
      { status: 'In Progress', value: inProgressTasks },
      { status: 'Completed', value: completedTasks },
      { status: 'Overdue', value: overdueTasks }
    ];
    let members = [];

    if (!isMember) {
      const memberUsers = await prisma.user.findMany({
        where: { role: 'MEMBER' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
          tasks: {
            select: {
              id: true,
              title: true,
              status: true,
              dueDate: true,
              project: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      members = memberUsers.map((member) => {
        const overdueCount = member.tasks.filter((task) => (
          task.status !== 'COMPLETED' && task.dueDate && task.dueDate < now
        )).length;

        return {
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          createdAt: member.createdAt,
          updatedAt: member.updatedAt,
          totalTasks: member.tasks.length,
          pendingTasks: member.tasks.filter((task) => task.status === 'PENDING').length,
          inProgressTasks: member.tasks.filter((task) => task.status === 'IN_PROGRESS').length,
          completedTasks: member.tasks.filter((task) => task.status === 'COMPLETED').length,
          overdueTasks: overdueCount,
          completionRate: member.tasks.length
            ? Math.round((member.tasks.filter((task) => task.status === 'COMPLETED').length / member.tasks.length) * 100)
            : 0,
          recentTasks: member.tasks.slice(0, 3).map((task) => ({
            id: task.id,
            title: task.title,
            status: task.status,
            dueDate: task.dueDate,
            projectName: task.project?.name || 'No project'
          }))
        };
      });
    }

    res.json({
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks,
      totalProjects,
      activeTasks,
      completionRate,
      statusBreakdown,
      memberCount: members.length,
      members
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const escapeCsv = (value) => {
  if (value === null || value === undefined) return '';
  return `"${String(value).replace(/"/g, '""')}"`;
};

const sendCsv = (res, filename, rows) => {
  const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
};

const getReport = async (req, res) => {
  try {
    const { type } = req.params;

    if (type === 'tasks') {
      const tasks = await prisma.task.findMany({
        include: {
          project: { select: { name: true } },
          assignedTo: { select: { name: true, email: true } }
        },
        orderBy: { createdAt: 'desc' }
      });

      const rows = [
        ['Title', 'Description', 'Status', 'Due Date', 'Project', 'Assigned To', 'Assigned Email', 'Created At'],
        ...tasks.map((task) => [
          task.title,
          task.description || '',
          task.status,
          task.dueDate ? task.dueDate.toISOString() : '',
          task.project?.name || '',
          task.assignedTo?.name || 'Unassigned',
          task.assignedTo?.email || '',
          task.createdAt.toISOString()
        ])
      ];

      return sendCsv(res, 'tasks-report.csv', rows);
    }

    if (type === 'members') {
      const users = await prisma.user.findMany({
        include: { tasks: true },
        orderBy: { createdAt: 'desc' }
      });

      const rows = [
        ['Name', 'Email', 'Role', 'Total Tasks', 'Pending', 'In Progress', 'Completed', 'Joined At'],
        ...users.map((user) => [
          user.name,
          user.email,
          user.role,
          user.tasks.length,
          user.tasks.filter((task) => task.status === 'PENDING').length,
          user.tasks.filter((task) => task.status === 'IN_PROGRESS').length,
          user.tasks.filter((task) => task.status === 'COMPLETED').length,
          user.createdAt.toISOString()
        ])
      ];

      return sendCsv(res, 'members-report.csv', rows);
    }

    if (type === 'projects') {
      const projects = await prisma.project.findMany({
        include: { tasks: true },
        orderBy: { createdAt: 'desc' }
      });

      const rows = [
        ['Name', 'Description', 'Total Tasks', 'Pending', 'In Progress', 'Completed', 'Created At'],
        ...projects.map((project) => [
          project.name,
          project.description || '',
          project.tasks.length,
          project.tasks.filter((task) => task.status === 'PENDING').length,
          project.tasks.filter((task) => task.status === 'IN_PROGRESS').length,
          project.tasks.filter((task) => task.status === 'COMPLETED').length,
          project.createdAt.toISOString()
        ])
      ];

      return sendCsv(res, 'projects-report.csv', rows);
    }

    res.status(404).json({ error: 'Report not found' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getStats, getReport };
