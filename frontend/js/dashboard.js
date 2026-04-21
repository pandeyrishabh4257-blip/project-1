document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const greetingEl = document.getElementById('user-greeting');
  const logoutBtn = document.getElementById('logout-btn');
  const tasksGrid = document.getElementById('tasks-grid');
  const emptyState = document.getElementById('empty-state');
  
  const searchInput = document.getElementById('search-input');
  const filterPriority = document.getElementById('filter-priority');
  const filterStatus = document.getElementById('filter-status');
  const sortBy = document.getElementById('sort-by');
  
  const addTaskBtn = document.getElementById('add-task-btn');
  const modal = document.getElementById('task-modal');
  const closeBtns = document.querySelectorAll('.close-modal');
  const taskForm = document.getElementById('task-form');
  const modalTitle = document.getElementById('modal-title');
  
  let currentTasks = [];

  // Initialize Dashboard
  await loadUserProfile();
  await loadTasks();

  // Load User Profile
  async function loadUserProfile() {
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const user = await res.json();
        greetingEl.textContent = `Hello, ${user.name.split(' ')[0]}`;
      } else {
        removeToken();
        window.location.href = 'login.html';
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Load Tasks Configuration
  async function loadTasks() {
    // Build query params
    const params = new URLSearchParams();
    if (searchInput.value) params.append('search', searchInput.value);
    if (filterPriority.value) params.append('priority', filterPriority.value);
    if (filterStatus.value) params.append('completed', filterStatus.value);
    if (sortBy.value) params.append('sort', sortBy.value);

    try {
      const res = await fetch(`${API_URL}/todos?${params.toString()}`, {
        headers: authHeaders(),
      });
      
      if (res.ok) {
        currentTasks = await res.json();
        renderTasks();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Render Tasks
  function renderTasks() {
    tasksGrid.innerHTML = '';
    
    if (currentTasks.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }
    
    emptyState.classList.add('hidden');

    currentTasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `task-card ${task.completed ? 'completed' : ''}`;
      
      const fileExt = task.attachment ? task.attachment.split('.').pop().toLowerCase() : '';
      const isImage = ['jpg', 'jpeg', 'png', 'gif'].includes(fileExt);
      
      const attachmentHTML = task.attachment 
        ? `<div class="task-attachment">
            <a href="http://localhost:5000${task.attachment}" target="_blank">
              ${isImage ? '🖼️ View Image' : '📎 View Attachment'}
            </a>
           </div>` 
        : '';
        
      const dateString = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No Due Date';

      card.innerHTML = `
        <div class="task-header">
          <div class="task-title">${task.title}</div>
          <div class="task-actions">
            <button class="btn btn-icon-only edit-btn" data-id="${task._id}">✏️</button>
            <button class="btn btn-icon-only btn-danger delete-btn" data-id="${task._id}">🗑️</button>
          </div>
        </div>
        
        <div class="task-badges">
          <span class="badge priority-${task.priority}">${task.priority} Priority</span>
          <span class="badge date-badge">📅 ${dateString}</span>
        </div>
        
        <div class="task-desc">${task.description || ''}</div>
        
        ${attachmentHTML}
        
        <div class="task-footer">
          <label class="task-status">
            <input type="checkbox" class="status-toggle" data-id="${task._id}" ${task.completed ? 'checked' : ''}>
            <span>${task.completed ? 'Completed' : 'Mark as Done'}</span>
          </label>
        </div>
      `;
      
      tasksGrid.appendChild(card);
    });

    // Attach Event Listeners to rendered buttons
    document.querySelectorAll('.edit-btn').forEach(btn => 
      btn.addEventListener('click', (e) => openEditModal(e.target.closest('.edit-btn').dataset.id))
    );
    document.querySelectorAll('.delete-btn').forEach(btn => 
      btn.addEventListener('click', (e) => deleteTodo(e.target.closest('.delete-btn').dataset.id))
    );
    document.querySelectorAll('.status-toggle').forEach(btn => 
      btn.addEventListener('change', (e) => toggleStatus(e.target.dataset.id))
    );
  }

  // Handle Event Listeners for Controls
  searchInput.addEventListener('input', debounce(loadTasks, 500));
  filterPriority.addEventListener('change', loadTasks);
  filterStatus.addEventListener('change', loadTasks);
  sortBy.addEventListener('change', loadTasks);
  
  logoutBtn.addEventListener('click', () => {
    removeToken();
    window.location.href = 'index.html';
  });

  // Modal Setup
  addTaskBtn.addEventListener('click', () => {
    taskForm.reset();
    document.getElementById('task-id').value = '';
    modalTitle.textContent = 'Create Task';
    modal.classList.remove('hidden');
  });

  closeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
  });

  // Toggle Complete Status
  async function toggleStatus(id) {
    try {
      await fetch(`${API_URL}/todos/${id}`, {
        method: 'PATCH',
        headers: authHeaders()
      });
      loadTasks(); // reload
    } catch (err) {
      console.error(err);
    }
  }

  // Delete Todo
  async function deleteTodo(id) {
    if(confirm('Are you sure you want to delete this task?')) {
      try {
        await fetch(`${API_URL}/todos/${id}`, {
          method: 'DELETE',
          headers: authHeaders()
        });
        loadTasks(); // reload
      } catch (err) {
        console.error(err);
      }
    }
  }

  // Open Edit Modal
  function openEditModal(id) {
    const task = currentTasks.find(t => t._id === id);
    if (!task) return;
    
    document.getElementById('task-id').value = task._id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.description || '';
    document.getElementById('task-priority').value = task.priority;
    
    if (task.dueDate) {
      document.getElementById('task-date').value = task.dueDate.split('T')[0];
    } else {
      document.getElementById('task-date').value = '';
    }
    
    modalTitle.textContent = 'Edit Task';
    modal.classList.remove('hidden');
  }

  // Form Submission
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('task-id').value;
    const isEdit = !!id;
    
    const formData = new FormData();
    formData.append('title', document.getElementById('task-title').value);
    formData.append('description', document.getElementById('task-desc').value);
    formData.append('priority', document.getElementById('task-priority').value);
    
    const dueDate = document.getElementById('task-date').value;
    if (dueDate) formData.append('dueDate', dueDate);
    
    const file = document.getElementById('task-file').files[0];
    if (file) formData.append('attachment', file);

    const url = isEdit ? `${API_URL}/todos/${id}` : `${API_URL}/todos`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const headers = authHeaders();
      // Don't set Content-Type header on FormData; browser does it
      const res = await fetch(url, {
        method,
        headers,
        body: formData
      });
      
      if (res.ok) {
        modal.classList.add('hidden');
        loadTasks();
      } else {
        const err = await res.json();
        alert(err.message || 'Error occurred while saving');
      }
    } catch (err) {
      console.error(err);
      alert('Network Error');
    }
  });

  // Utilities
  function debounce(func, delay) {
    let timeout;
    return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), delay);
    };
  }
});
