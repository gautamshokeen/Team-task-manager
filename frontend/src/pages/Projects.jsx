import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { Folder, Plus, Trash2 } from 'lucide-react';
import './Projects.css';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', description: '' });

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', newProject);
      setShowModal(false);
      setNewProject({ name: '', description: '' });
      fetchProjects();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault(); // prevent navigation
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await api.delete(`/projects/${id}`);
        fetchProjects();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="projects-page animate-fade-in">
      <div className="page-header flex-between">
        <div>
          <h1>Projects</h1>
          <p>Manage your team's projects</p>
        </div>
        {user.role === 'ADMIN' && (
          <button className="primary-btn btn-small" onClick={() => setShowModal(true)}>
            <Plus size={18} /> New Project
          </button>
        )}
      </div>

      <div className="projects-grid">
        {projects.map((project) => (
          <Link to={`/projects/${project.id}/tasks`} key={project.id} className="project-card glass">
            <div className="card-header">
              <div className="project-icon"><Folder size={24} color="var(--accent-primary)" /></div>
              {user.role === 'ADMIN' && (
                <button className="icon-btn delete" onClick={(e) => handleDelete(project.id, e)}>
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            <h3>{project.name}</h3>
            <p className="desc">{project.description || 'No description provided.'}</p>
            <div className="card-footer">
              <span className="task-count">{project._count?.tasks || 0} tasks</span>
              <span className="date">{new Date(project.createdAt).toLocaleDateString()}</span>
            </div>
          </Link>
        ))}
        {projects.length === 0 && (
          <div className="empty-state">No projects found.</div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content glass">
            <h2>Create New Project</h2>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Project Name</label>
                <input 
                  type="text" 
                  value={newProject.name} 
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  value={newProject.description} 
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} 
                  rows="3"
                ></textarea>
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

export default Projects;
