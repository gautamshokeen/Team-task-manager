import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { AlertCircle, CheckCircle, Clock, ListTodo, Mail, User } from 'lucide-react';
import './Profile.css';

const Profile = () => {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get('/auth/profile');
        setProfile(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchProfile();
  }, []);

  if (!profile) return <div className="loading">Loading profile...</div>;

  const cards = [
    { label: 'Total Tasks', value: profile.totalTasks, icon: <ListTodo size={24} color="var(--accent-primary)" /> },
    { label: 'Pending', value: profile.pendingTasks, icon: <Clock size={24} color="var(--warning)" /> },
    { label: 'Completed', value: profile.completedTasks, icon: <CheckCircle size={24} color="var(--success)" /> },
    { label: 'Overdue', value: profile.overdueTasks, icon: <AlertCircle size={24} color="var(--danger)" /> }
  ];

  const formatDate = (value) => {
    if (!value) return 'No due date';
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatStatus = (status) => status.replace('_', ' ').toLowerCase();

  return (
    <div className="profile-page animate-fade-in">
      <header className="profile-header glass">
        <div className="profile-avatar">{profile.name.charAt(0).toUpperCase()}</div>
        <div>
          <h1>{profile.name}</h1>
          <div className="profile-meta">
            <span><Mail size={15} /> {profile.email}</span>
            <span><User size={15} /> {profile.role}</span>
          </div>
        </div>
      </header>

      <div className="profile-stats">
        {cards.map((card) => (
          <div key={card.label} className="profile-stat glass">
            <div>{card.icon}</div>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </div>
        ))}
      </div>

      <section className="profile-tasks glass">
        <div className="profile-section-title">
          <h2>Assigned Tasks</h2>
          <p>Your current task list and progress.</p>
        </div>

        {profile.tasks.length === 0 ? (
          <p className="profile-empty">No tasks assigned yet.</p>
        ) : (
          <div className="profile-task-list">
            {profile.tasks.map((task) => (
              <div key={task.id} className="profile-task">
                <div>
                  <h3>{task.title}</h3>
                  <p>{task.description || 'No description'}</p>
                </div>
                <div className="profile-task-meta">
                  <span>{task.projectName}</span>
                  <span>{formatStatus(task.status)}</span>
                  <span>{formatDate(task.dueDate)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Profile;
