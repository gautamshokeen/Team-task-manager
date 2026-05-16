import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { AlertCircle, CheckCircle, Clock, Download, Edit2, ListTodo, Trash2, Users } from 'lucide-react';
import './Dashboard.css';

const emptyEditForm = { id: '', name: '', email: '', role: 'MEMBER', password: '' };

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState('');

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/dashboard/stats');
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (!stats) return <div className="loading">Loading dashboard...</div>;

  const statCards = [
    { title: 'Total Tasks', value: stats.totalTasks, icon: <ListTodo color="var(--accent-primary)" size={28} /> },
    { title: 'Active', value: stats.activeTasks, icon: <Clock color="var(--warning)" size={28} /> },
    { title: 'Completed', value: stats.completedTasks, icon: <CheckCircle color="var(--success)" size={28} /> },
    { title: 'Overdue', value: stats.overdueTasks, icon: <AlertCircle color="var(--danger)" size={28} /> }
  ];

  const formatDate = (value) => {
    if (!value) return 'Not set';
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatStatus = (status) => status.replace('_', ' ').toLowerCase();

  const openEdit = (member) => {
    setMessage('');
    setEditForm({
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      password: ''
    });
    setIsEditing(true);
  };

  const closeEdit = () => {
    setIsEditing(false);
    setEditForm(emptyEditForm);
  };

  const handleUpdateMember = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role
      };
      if (editForm.password) payload.password = editForm.password;

      await api.patch(`/auth/users/${editForm.id}`, payload);
      closeEdit();
      setMessage('Member updated successfully.');
      fetchStats();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to update member.');
    }
  };

  const handleDeleteMember = async (member) => {
    if (!window.confirm(`Delete ${member.name}? Their assigned tasks will become unassigned.`)) return;

    try {
      await api.delete(`/auth/users/${member.id}`);
      setMessage('Member deleted successfully.');
      fetchStats();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to delete member.');
    }
  };

  const downloadReport = async (type) => {
    try {
      const response = await api.get(`/dashboard/reports/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setMessage('Unable to download report.');
    }
  };

  return (
    <div className="dashboard animate-fade-in">
      <header className="page-header">
        <h1>Welcome, {user.name.split(' ')[0]}!</h1>
        <p>Here's what's happening with your tasks today.</p>
      </header>

      <div className="stats-grid">
        {statCards.map((stat) => (
          <div key={stat.title} className="stat-card glass">
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-info">
              <h3>{stat.title}</h3>
              <p className="stat-value">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="insights-grid">
        <div className="insight-card glass">
          <span>Completion Rate</span>
          <strong>{stats.completionRate}%</strong>
          <div className="progress-track">
            <div style={{ width: `${stats.completionRate}%` }}></div>
          </div>
        </div>
        <div className="insight-card glass">
          <span>Status Breakdown</span>
          <div className="breakdown-list">
            {stats.statusBreakdown.map((item) => (
              <div key={item.status}>
                <span>{item.status}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {user.role === 'ADMIN' && (
        <>
          <div className="admin-section glass">
            <h3>Workspace Overview</h3>
            <div className="overview-grid">
              <div>
                <span>Total Projects</span>
                <strong>{stats.totalProjects}</strong>
              </div>
              <div>
                <span>Team Members</span>
                <strong>{stats.memberCount}</strong>
              </div>
            </div>
          </div>

          <section className="reports-section glass">
            <div>
              <h3>Admin Reports</h3>
              <p>Download CSV reports for tasks, members, and projects.</p>
            </div>
            <div className="report-actions">
              <button type="button" onClick={() => downloadReport('tasks')}>
                <Download size={16} /> Tasks CSV
              </button>
              <button type="button" onClick={() => downloadReport('members')}>
                <Download size={16} /> Members CSV
              </button>
              <button type="button" onClick={() => downloadReport('projects')}>
                <Download size={16} /> Projects CSV
              </button>
            </div>
          </section>

          <section className="members-section glass">
            <div className="section-title">
              <div>
                <h2>Member Management</h2>
                <p>View, edit, reset passwords, and remove member accounts.</p>
              </div>
              <Users color="var(--accent-primary)" size={26} />
            </div>

            {message && <div className="dashboard-message">{message}</div>}

            {stats.members.length === 0 ? (
              <p className="empty-state">No member accounts found.</p>
            ) : (
              <div className="members-table-wrap">
                <table className="members-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th>Tasks</th>
                      <th>Recent Assigned Tasks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.members.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div className="member-name">{member.name}</div>
                          <span className="member-role">{member.role}</span>
                        </td>
                        <td>{member.email}</td>
                        <td>{formatDate(member.createdAt)}</td>
                        <td>
                          <div className="task-counts">
                            <span>{member.totalTasks} total</span>
                            <span>{member.pendingTasks} pending</span>
                            <span>{member.inProgressTasks} in progress</span>
                            <span>{member.completedTasks} done</span>
                            <span>{member.overdueTasks} overdue</span>
                            <span>{member.completionRate}% complete</span>
                          </div>
                        </td>
                        <td>
                          {member.recentTasks.length === 0 ? (
                            <span className="muted">No tasks assigned</span>
                          ) : (
                            <div className="recent-task-list">
                              {member.recentTasks.map((task) => (
                                <div key={task.id} className="recent-task">
                                  <span>{task.title}</span>
                                  <small>{task.projectName} | {formatStatus(task.status)}</small>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="member-actions">
                            <button type="button" className="icon-btn" onClick={() => openEdit(member)} title="Edit member">
                              <Edit2 size={16} />
                            </button>
                            <button type="button" className="icon-btn delete" onClick={() => handleDeleteMember(member)} title="Delete member">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {isEditing && (
        <div className="modal-overlay">
          <div className="modal-content glass">
            <h2>Edit Member</h2>
            <form onSubmit={handleUpdateMember}>
              <div className="form-group">
                <label>Name</label>
                <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input type="password" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep current password" />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeEdit}>Cancel</button>
                <button type="submit" className="primary-btn">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
