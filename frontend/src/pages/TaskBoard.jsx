import React, { useEffect, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { MessageSquare, Plus, Trash2, Calendar, User as UserIcon, Search, X, History } from 'lucide-react';
import './TaskBoard.css';

const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const TaskBoard = () => {
  const { id: projectId } = useParams();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activities, setActivities] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', dueDate: '', assignedToId: '', priority: 'MEDIUM' });
  const [commentDrafts, setCommentDrafts] = useState({});
  const [filters, setFilters] = useState({
    search: '',
    status: 'ALL',
    assigneeId: 'ALL',
    due: 'ALL',
    priority: 'ALL',
    projectId: projectId || 'ALL'
  });

  const isGlobalTasks = pathname === '/tasks';

  const fetchTasks = async () => {
    try {
      const params = new URLSearchParams();
      const activeProjectId = projectId || (filters.projectId !== 'ALL' ? filters.projectId : '');

      if (activeProjectId) params.set('projectId', activeProjectId);
      if (filters.search) params.set('search', filters.search);
      if (filters.status !== 'ALL') params.set('status', filters.status);
      if (filters.assigneeId !== 'ALL') params.set('assigneeId', filters.assigneeId);
      if (filters.due !== 'ALL') params.set('due', filters.due);
      if (filters.priority !== 'ALL') params.set('priority', filters.priority);

      const query = params.toString();
      const url = query ? `/tasks?${query}` : '/tasks';
      const { data } = await api.get(url);
      setTasks(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/auth/users');
      setUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchActivities = async () => {
    try {
      const { data } = await api.get('/tasks/activity');
      setActivities(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTasks();
    if (user.role === 'ADMIN') {
      fetchUsers();
      fetchProjects();
      fetchActivities();
    }
  }, [projectId, pathname, filters]);

  useEffect(() => {
    setFilters((current) => ({ ...current, projectId: projectId || 'ALL' }));
  }, [projectId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', { ...newTask, projectId });
      setShowModal(false);
      setNewTask({ title: '', description: '', dueDate: '', assignedToId: '', priority: 'MEDIUM' });
      fetchTasks();
      if (user.role === 'ADMIN') fetchActivities();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status });
      fetchTasks();
      if (user.role === 'ADMIN') fetchActivities();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePriorityChange = async (taskId, priority) => {
    try {
      await api.patch(`/tasks/${taskId}/priority`, { priority });
      fetchTasks();
      fetchActivities();
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (taskId) => {
    const content = commentDrafts[taskId] || '';
    if (!content.trim()) return;

    try {
      await api.post(`/tasks/${taskId}/comments`, { content });
      setCommentDrafts({ ...commentDrafts, [taskId]: '' });
      fetchTasks();
      if (user.role === 'ADMIN') fetchActivities();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (taskId) => {
    if (window.confirm('Delete this task?')) {
      try {
        await api.delete(`/tasks/${taskId}`);
        fetchTasks();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const columns = [
    { id: 'PENDING', title: 'To Do', color: 'var(--text-secondary)' },
    { id: 'IN_PROGRESS', title: 'In Progress', color: 'var(--warning)' },
    { id: 'COMPLETED', title: 'Done', color: 'var(--success)' }
  ];

  const clearFilters = () => {
    setFilters({
      search: '',
      status: 'ALL',
        assigneeId: 'ALL',
        due: 'ALL',
        priority: 'ALL',
        projectId: projectId || 'ALL'
      });
  };

  return (
    <div className="task-board animate-fade-in">
      <div className="page-header flex-between">
        <div>
          <h1>{isGlobalTasks ? 'My Tasks' : 'Project Tasks'}</h1>
          <p>Organize and track your workflow</p>
        </div>
        {!isGlobalTasks && user.role === 'ADMIN' && (
          <button className="primary-btn btn-small" onClick={() => setShowModal(true)}>
            <Plus size={18} /> New Task
          </button>
        )}
      </div>

      <div className="task-toolbar glass">
        <div className="task-search">
          <Search size={18} />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search tasks"
          />
        </div>

        <div className="task-filters">
          {isGlobalTasks && user.role === 'ADMIN' && (
            <select value={filters.projectId} onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}>
              <option value="ALL">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          )}

          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="ALL">All statuses</option>
            <option value="PENDING">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Done</option>
          </select>

          {user.role === 'ADMIN' && (
            <select value={filters.assigneeId} onChange={(e) => setFilters({ ...filters, assigneeId: e.target.value })}>
              <option value="ALL">All assignees</option>
              <option value="UNASSIGNED">Unassigned</option>
              {users.map((member) => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
          )}

          <select value={filters.due} onChange={(e) => setFilters({ ...filters, due: e.target.value })}>
            <option value="ALL">All due dates</option>
            <option value="OVERDUE">Overdue</option>
            <option value="TODAY">Due today</option>
            <option value="UPCOMING">Upcoming</option>
          </select>

          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
            <option value="ALL">All priorities</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>

          <button type="button" className="clear-filters-btn" onClick={clearFilters}>
            <X size={16} /> Clear
          </button>
        </div>
      </div>

      <div className="kanban-board">
        {columns.map(col => (
          <div key={col.id} className="kanban-col glass">
            <div className="col-header">
              <div className="col-indicator" style={{ backgroundColor: col.color }}></div>
              <h3>{col.title}</h3>
              <span className="task-count">{tasks.filter(t => t.status === col.id).length}</span>
            </div>
            
            <div className="task-list">
              {tasks.filter(t => t.status === col.id).map(task => (
                <div key={task.id} className="task-card">
                  <div className="task-card-header">
                    <div>
                      <h4>{task.title}</h4>
                      <span className={`priority-badge priority-${task.priority?.toLowerCase() || 'medium'}`}>
                        {task.priority || 'MEDIUM'}
                      </span>
                    </div>
                    {user.role === 'ADMIN' && (
                      <button className="icon-btn delete-small" onClick={() => handleDelete(task.id)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="task-desc">{task.description}</p>
                  
                  <div className="task-meta">
                    {task.dueDate && (
                      <div className="meta-item">
                        <Calendar size={12} />
                        <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                      </div>
                    )}
                    {task.assignedTo && (
                      <div className="meta-item">
                        <UserIcon size={12} />
                        <span>{task.assignedTo.name}</span>
                      </div>
                    )}
                  </div>

                  <select 
                    className="status-select" 
                    value={task.status} 
                    onChange={(e) => handleStatusChange(task.id, e.target.value)}
                  >
                    <option value="PENDING">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Done</option>
                  </select>

                  {user.role === 'ADMIN' && (
                    <select
                      className="priority-select"
                      value={task.priority || 'MEDIUM'}
                      onChange={(e) => handlePriorityChange(task.id, e.target.value)}
                    >
                      {priorities.map((priority) => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  )}

                  <div className="task-comments">
                    <div className="comments-title">
                      <MessageSquare size={13} />
                      <span>{task.comments?.length || 0} comments</span>
                    </div>
                    {(task.comments || []).slice(-2).map((comment) => (
                      <div key={comment.id} className="comment-item">
                        <strong>{comment.author?.name || 'User'}</strong>
                        <p>{comment.content}</p>
                      </div>
                    ))}
                    <div className="comment-form">
                      <input
                        value={commentDrafts[task.id] || ''}
                        onChange={(e) => setCommentDrafts({ ...commentDrafts, [task.id]: e.target.value })}
                        placeholder="Add comment"
                      />
                      <button type="button" onClick={() => handleComment(task.id)}>Post</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {user.role === 'ADMIN' && (
        <section className="activity-panel glass">
          <div className="activity-header">
            <History size={18} />
            <h3>Activity Log</h3>
          </div>
          {activities.length === 0 ? (
            <p className="activity-empty">No activity yet.</p>
          ) : (
            <div className="activity-list">
              {activities.slice(0, 12).map((activity) => (
                <div key={activity.id} className="activity-item">
                  <strong>{activity.actor?.name || 'System'}</strong>
                  <span>{activity.detail || activity.action}</span>
                  <small>{new Date(activity.createdAt).toLocaleString()}</small>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content glass">
            <h2>Create New Task</h2>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Task Title</label>
                <input 
                  type="text" 
                  value={newTask.title} 
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  value={newTask.description} 
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} 
                  rows="3"
                ></textarea>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  value={newTask.dueDate} 
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} 
                />
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Assign To</label>
                <select 
                  value={newTask.assignedToId} 
                  onChange={(e) => setNewTask({ ...newTask, assignedToId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="primary-btn">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
