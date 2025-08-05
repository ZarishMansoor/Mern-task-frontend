import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const Task = ({ task, onUpdate, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [category, setCategory] = useState(task.category);
  const [dueDate, setDueDate] = useState(task.dueDate ? task.dueDate.split('T')[0] : '');
  const [priority, setPriority] = useState(task.priority);
  const [progress, setProgress] = useState(task.progress);

  const handleUpdate = async () => {
    await onUpdate(task._id, { title, description, completed: task.completed, category, dueDate, priority, progress });
    setIsEditing(false);
  };

  useEffect(() => {
    if (task.dueDate && new Date(task.dueDate) <= new Date() && !task.completed) {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Task "${task.title}" is due!`);
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }
  }, [task.dueDate, task.completed, task.title]);

  return (
    <div className={`task-container ${task.priority}`}>
      {isEditing ? (
        <div>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" />
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="Work">Work</option>
            <option value="Personal">Personal</option>
            <option value="Urgent">Urgent</option>
            <option value="Other">Other</option>
          </select>
          <label>Due Date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input-field" />
          <label>Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input-field">
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <label>Progress</label>
          <input type="range" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="input-field" />
          <button onClick={handleUpdate} className="button"><i className="fas fa-save"></i> Save</button>
          <button onClick={() => setIsEditing(false)} className="button secondary"><i className="fas fa-times"></i> Cancel</button>
        </div>
      ) : (
        <div>
          <h3 className={task.completed ? 'completed-task' : ''}>{task.title}</h3>
          <p>{task.description}</p>
          <p><strong>Category:</strong> {task.category}</p>
          <p><strong>Due Date:</strong> {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</p>
          <p><strong>Priority:</strong> {task.priority}</p>
          <p><strong>Progress:</strong> {task.progress}%</p>
          <div className="progress-bar">
            <div className="progress" style={{ width: `${task.progress}%` }}></div>
          </div>
          <div>
            <button onClick={() => onUpdate(task._id, { ...task, completed: !task.completed })} className="button">
              <i className={task.completed ? 'fas fa-undo' : 'fas fa-check'}></i> {task.completed ? 'Undo' : 'Complete'}
            </button>
            <button onClick={() => setIsEditing(true)} className="button secondary"><i className="fas fa-edit"></i> Edit</button>
            <button onClick={() => onDelete(task._id)} className="button delete"><i className="fas fa-trash"></i> Delete</button>
          </div>
        </div>
      )}
    </div>
  );
};

const App = () => {
  const [tasks, setTasks] = useState([]);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newTask, setNewTask] = useState({ title: '', description: '', category: 'Other', dueDate: '', priority: 'Medium', progress: 0 });
  const [isRegistering, setIsRegistering] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_BASE_URL}/api/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchTasks();
  }, [token, fetchTasks]);

  const handleAuth = async () => {
    const endpoint = isRegistering ? 'register' : 'login';
    try {
      const res = await axios.post(`${process.env.REACT_APP_BASE_URL}/api/auth/${endpoint}`, { username, password });
      if (res.data.token) {
        setToken(res.data.token);
        localStorage.setItem('token', res.data.token);
        setUsername('');
        setPassword('');
      } else {
        alert(res.data.msg || 'Error');
      }
    } catch (err) {
      alert(err.response?.data?.msg || 'Error');
    }
  };

  const handleCreateTask = async () => {
    try {
      const res = await axios.post(`${process.env.REACT_APP_BASE_URL}/api/tasks`, newTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks([...tasks, res.data]);
      setNewTask({ title: '', description: '', category: 'Other', dueDate: '', priority: 'Medium', progress: 0 });
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  const handleUpdateTask = async (id, updatedTask) => {
    try {
      const res = await axios.put(`${process.env.REACT_APP_BASE_URL}/api/tasks/${id}`, updatedTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(tasks.map((task) => (task._id === id ? res.data : task)));
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await axios.delete(`${process.env.REACT_APP_BASE_URL}/api/tasks/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(tasks.filter((task) => task._id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  if (!token) {
    return (
      <div className="auth-container">
        <h2>{isRegistering ? 'Register' : 'Login'}</h2>
        <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="input-field" />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />
        <button onClick={handleAuth} className="button"><i className="fas fa-sign-in-alt"></i> {isRegistering ? 'Register' : 'Login'}</button>
        <button onClick={() => setIsRegistering(!isRegistering)} className="button secondary"><i className="fas fa-exchange-alt"></i> {isRegistering ? 'Switch to Login' : 'Switch to Register'}</button>
      </div>
    );
  }

  return (
    <>
      <header className="header">
        <h1>TASK MANAGER</h1>
        <button onClick={() => { setToken(''); localStorage.removeItem('token'); }}>
          <i className="fas fa-sign-out-alt"></i> Logout
        </button>
      </header>
      <div className="app-container">
        <div className="task-form">
          <input type="text" placeholder="Task Title" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} className="input-field" />
          <input type="text" placeholder="Task Description" value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} className="input-field" />
          <label>Category</label>
          <select value={newTask.category} onChange={(e) => setNewTask({ ...newTask, category: e.target.value })} className="input-field">
            <option value="Work">Work</option>
            <option value="Personal">Personal</option>
            <option value="Urgent">Urgent</option>
            <option value="Other">Other</option>
          </select>
          <label>Due Date</label>
          <input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} className="input-field" />
          <label>Priority</label>
          <select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })} className="input-field">
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <label>Progress</label>
          <input type="range" min="0" max="100" value={newTask.progress} onChange={(e) => setNewTask({ ...newTask, progress: Number(e.target.value) })} className="input-field" />
          <button onClick={handleCreateTask} className="button"><i className="fas fa-plus"></i> Add Task</button>
        </div>
        <div className="task-list">
          {tasks.map((task) => (
            <Task key={task._id} task={task} onUpdate={handleUpdateTask} onDelete={handleDeleteTask} />
          ))}
        </div>
      </div>
    </>
  );
};

export default App;
