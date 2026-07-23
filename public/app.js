// Kanban Companion Client Application with Authentication & Multi-User Support
document.addEventListener('DOMContentLoaded', () => {
  
  // State Store
  let boardState = { columns: [] };
  let draggedTaskId = null;
  let sourceColumnId = null;
  let currentUser = null;

  // DOM Elements - Auth Screen
  const authScreen = document.getElementById('auth-screen');
  const appLayout = document.getElementById('app-layout');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const groupName = document.getElementById('group-name');
  const authForm = document.getElementById('auth-form');
  const authNameInput = document.getElementById('auth-name-input');
  const authEmailInput = document.getElementById('auth-email-input');
  const authPasswordInput = document.getElementById('auth-password-input');
  const btnAuthSubmit = document.getElementById('btn-auth-submit');
  const authError = document.getElementById('auth-error');
  const btnDemoLogin = document.getElementById('btn-demo-login');

  // DOM Elements - App Header & Profile
  const headerUserName = document.getElementById('header-user-name');
  const headerUserAvatar = document.getElementById('header-user-avatar');
  const btnLogout = document.getElementById('btn-logout');

  // DOM Elements - Canvas & Modals
  const kanbanCanvas = document.getElementById('kanban-canvas');
  const btnAddTask = document.getElementById('btn-add-task');
  const railAdd = document.getElementById('rail-add');
  const taskModal = document.getElementById('task-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const btnCancelModal = document.getElementById('btn-cancel-modal');
  const taskForm = document.getElementById('task-form');
  const globalSearchInput = document.getElementById('global-search');

  // AI Assistant Elements
  const btnAiToggle = document.getElementById('btn-ai-toggle');
  const aiSidebar = document.getElementById('ai-sidebar');
  const aiCloseBtn = document.getElementById('ai-close-btn');
  const aiInputForm = document.getElementById('ai-input-form');
  const aiPromptInput = document.getElementById('ai-prompt-input');
  const aiChatMessages = document.getElementById('ai-chat-messages');

  let isSignUpMode = false;

  // Initial Auth Session Check
  checkSession();

  // ----------------------------------------------------
  // 1. AUTHENTICATION & SESSION ENGINE
  // ----------------------------------------------------
  function checkSession() {
    const stored = localStorage.getItem('kanban_companion_user');
    if (stored) {
      try {
        currentUser = JSON.parse(stored);
        if (currentUser && currentUser.email) {
          showApp();
          return;
        }
      } catch (err) {
        console.warn('Invalid user session');
      }
    }
    showAuth();
  }

  function showAuth() {
    currentUser = null;
    localStorage.removeItem('kanban_companion_user');
    authScreen.classList.remove('hidden');
    appLayout.classList.add('hidden');
    authError.classList.add('hidden');
  }

  function showApp() {
    authScreen.classList.add('hidden');
    appLayout.classList.remove('hidden');
    headerUserName.textContent = currentUser.name || currentUser.email.split('@')[0];
    fetchBoardState();
  }

  // Auth Tab Toggles
  tabLogin.addEventListener('click', () => {
    isSignUpMode = false;
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    groupName.classList.add('hidden');
    btnAuthSubmit.textContent = 'Sign In to Workspace';
    authError.classList.add('hidden');
  });

  tabSignup.addEventListener('click', () => {
    isSignUpMode = true;
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
    groupName.classList.remove('hidden');
    btnAuthSubmit.textContent = 'Create Account';
    authError.classList.add('hidden');
  });

  // Auth Form Submission
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value.trim();
    const name = authNameInput.value.trim();

    const endpoint = isSignUpMode ? '/api/auth/signup' : '/api/auth/login';
    const payload = isSignUpMode ? { name, email, password } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        currentUser = data.user;
        localStorage.setItem('kanban_companion_user', JSON.stringify(currentUser));
        showApp();
      } else {
        authError.textContent = data.error || 'Authentication failed.';
        authError.classList.remove('hidden');
      }
    } catch (err) {
      authError.textContent = 'Server error. Please ensure the backend is running.';
      authError.classList.remove('hidden');
    }
  });

  // Demo Login Button
  btnDemoLogin.addEventListener('click', () => {
    authEmailInput.value = 'robert@projecthex.com';
    authPasswordInput.value = 'password123';
    isSignUpMode = false;
    authForm.dispatchEvent(new Event('submit'));
  });

  // Log Out Handler
  btnLogout.addEventListener('click', () => {
    showAuth();
  });

  // ----------------------------------------------------
  // 2. STATE & SERVER FETCH ENGINE (User-Isolated)
  // ----------------------------------------------------
  function getAuthHeaders() {
    return {
      'Content-Type': 'application/json',
      'x-user-email': currentUser ? currentUser.email : 'robert@projecthex.com'
    };
  }

  async function fetchBoardState() {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/board', {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.board) {
        boardState = data.board;
        renderBoard(globalSearchInput.value);
      }
    } catch (err) {
      console.warn('[Offline Mode] Falling back to local storage');
      const local = localStorage.getItem('kanban_companion_state_' + currentUser.email);
      if (local) {
        boardState = JSON.parse(local);
      }
      renderBoard(globalSearchInput.value);
    }
  }

  function saveLocalBackup() {
    if (currentUser && currentUser.email) {
      localStorage.setItem('kanban_companion_state_' + currentUser.email, JSON.stringify(boardState));
    }
  }

  // ----------------------------------------------------
  // 3. DOM RENDERING ENGINE
  // ----------------------------------------------------
  function renderBoard(filterTerm = '') {
    kanbanCanvas.innerHTML = '';
    const term = filterTerm.trim().toLowerCase();

    boardState.columns.forEach(col => {
      const tasksToRender = col.tasks.filter(t => 
        !term || t.title.toLowerCase().includes(term) || t.description.toLowerCase().includes(term)
      );

      const colEl = document.createElement('div');
      colEl.className = 'kanban-column';
      colEl.dataset.colId = col.id;

      colEl.innerHTML = `
        <div class="column-header">
          <div class="column-title-pill ${col.badgeClass || 'badge-todo'}">
            <span>${col.title}</span>
            <span class="column-count-badge">${tasksToRender.length}</span>
          </div>
          <button class="column-options-btn" title="Column Options">• • •</button>
        </div>
        <div class="column-cards" id="cards-${col.id}"></div>
      `;

      const cardsContainer = colEl.querySelector('.column-cards');

      tasksToRender.forEach(task => {
        const cardEl = createCardElement(task);
        cardsContainer.appendChild(cardEl);
      });

      colEl.addEventListener('dragover', handleDragOver);
      colEl.addEventListener('dragleave', handleDragLeave);
      colEl.addEventListener('drop', (e) => handleDrop(e, col.id));

      kanbanCanvas.appendChild(colEl);
    });

    saveLocalBackup();
  }

  function createCardElement(task) {
    const card = document.createElement('div');
    card.className = 'kanban-card';
    card.draggable = true;
    card.dataset.taskId = task.id;

    const avatarsHtml = (task.assignees || [currentUser ? currentUser.name : 'Robert Fox']).map(a => {
      const initials = a.split(' ').map(n=>n[0]).join('');
      return `<img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&q=80" title="${a}" class="card-avatar" alt="${initials}" />`;
    }).join('');

    card.innerHTML = `
      <div class="card-header-row">
        <h4 class="card-title">${escapeHtml(task.title)}</h4>
        <button class="card-actions-btn" data-id="${task.id}" title="Task Actions">• • •</button>
      </div>
      <p class="card-desc">${escapeHtml(task.description)}</p>
      <div class="card-meta-footer">
        <div class="card-due-badge">
          🕒 <span>${task.dueDate || '30 September'}</span>
          <span style="margin-left: 6px; opacity:0.8;">(${task.estimate || '2h'})</span>
        </div>
        <div class="card-stats">
          ${task.attachmentsCount ? `<span class="stat-icon-item" title="Attachments">📎 ${task.attachmentsCount}</span>` : ''}
          ${task.commentsCount ? `<span class="stat-icon-item" title="Comments">💬 ${task.commentsCount}</span>` : ''}
          <div class="card-assignees">
            ${avatarsHtml}
          </div>
        </div>
      </div>
    `;

    card.addEventListener('dragstart', (e) => handleDragStart(e, task));
    card.addEventListener('dragend', handleDragEnd);

    card.addEventListener('click', (e) => {
      if (!e.target.classList.contains('card-actions-btn')) {
        openEditModal(task);
      }
    });

    return card;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
  }

  // ----------------------------------------------------
  // 4. HTML5 DRAG AND DROP ENGINE + CONFETTI TRIGGER
  // ----------------------------------------------------
  function handleDragStart(e, task) {
    draggedTaskId = task.id;
    sourceColumnId = task.column;
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.target.classList.add('dragging');
  }

  function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.kanban-column').forEach(c => c.classList.remove('drag-over'));
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drag-over');
  }

  function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  async function handleDrop(e, targetColumnId) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');

    if (!draggedTaskId || sourceColumnId === targetColumnId) return;

    let movedTask = null;
    boardState.columns.forEach(col => {
      const idx = col.tasks.findIndex(t => t.id === draggedTaskId);
      if (idx !== -1) {
        movedTask = col.tasks.splice(idx, 1)[0];
      }
    });

    if (movedTask) {
      movedTask.column = targetColumnId;
      const targetCol = boardState.columns.find(c => c.id === targetColumnId);
      if (targetCol) targetCol.tasks.push(movedTask);

      renderBoard(globalSearchInput.value);

      if (targetColumnId === 'complete' && typeof window.confetti === 'function') {
        const dropX = e.clientX || window.innerWidth / 2;
        const dropY = e.clientY || window.innerHeight / 2;
        window.confetti({
          particleCount: 120,
          spread: 80,
          startVelocity: 50,
          origin: { x: dropX / window.innerWidth, y: dropY / window.innerHeight }
        });
      }

      try {
        await fetch(`/api/tasks/${draggedTaskId}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ targetColumn: targetColumnId })
        });
      } catch (err) {
        console.error('Failed to sync move with server:', err);
      }
    }

    draggedTaskId = null;
    sourceColumnId = null;
  }

  // ----------------------------------------------------
  // 5. TASK MODAL & CRUD
  // ----------------------------------------------------
  function openAddModal() {
    document.getElementById('modal-title-heading').textContent = 'Add New Task';
    document.getElementById('task-id-field').value = '';
    document.getElementById('task-title-input').value = '';
    document.getElementById('task-desc-input').value = '';
    document.getElementById('task-col-select').value = 'to-do';
    document.getElementById('task-date-input').value = '30 September';
    document.getElementById('task-estimate-input').value = '4h';
    taskModal.classList.remove('hidden');
  }

  function openEditModal(task) {
    document.getElementById('modal-title-heading').textContent = 'Edit Task';
    document.getElementById('task-id-field').value = task.id;
    document.getElementById('task-title-input').value = task.title;
    document.getElementById('task-desc-input').value = task.description;
    document.getElementById('task-col-select').value = task.column;
    document.getElementById('task-date-input').value = task.dueDate || '30 September';
    document.getElementById('task-estimate-input').value = task.estimate || '4h';
    taskModal.classList.remove('hidden');
  }

  function closeModal() {
    taskModal.classList.add('hidden');
  }

  btnAddTask.addEventListener('click', openAddModal);
  railAdd.addEventListener('click', openAddModal);
  modalCloseBtn.addEventListener('click', closeModal);
  btnCancelModal.addEventListener('click', closeModal);

  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('task-id-field').value;
    const title = document.getElementById('task-title-input').value;
    const description = document.getElementById('task-desc-input').value;
    const column = document.getElementById('task-col-select').value;
    const dueDate = document.getElementById('task-date-input').value;
    const estimate = document.getElementById('task-estimate-input').value;

    closeModal();

    if (id) {
      try {
        const res = await fetch(`/api/tasks/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ title, description, targetColumn: column, dueDate, estimate })
        });
        const data = await res.json();
        if (data.success) {
          boardState = data.board;
          renderBoard(globalSearchInput.value);
        }
      } catch (err) {
        console.error('Update failed:', err);
      }
    } else {
      try {
        const res = await fetch('/api/tasks', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ title, description, column, dueDate, estimate })
        });
        const data = await res.json();
        if (data.success) {
          boardState = data.board;
          renderBoard(globalSearchInput.value);
        }
      } catch (err) {
        console.error('Create failed:', err);
      }
    }
  });

  globalSearchInput.addEventListener('input', (e) => {
    renderBoard(e.target.value);
  });

  // ----------------------------------------------------
  // 6. EMBEDDED AI ASSISTANT CHAT ENGINE
  // ----------------------------------------------------
  btnAiToggle.addEventListener('click', () => {
    aiSidebar.classList.toggle('hidden');
  });

  aiCloseBtn.addEventListener('click', () => {
    aiSidebar.classList.add('hidden');
  });

  document.querySelectorAll('.chip-action').forEach(chip => {
    chip.addEventListener('click', () => {
      const cmd = chip.dataset.cmd;
      aiPromptInput.value = cmd;
      sendAiPrompt(cmd);
    });
  });

  aiInputForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const prompt = aiPromptInput.value.trim();
    if (!prompt) return;
    sendAiPrompt(prompt);
  });

  async function sendAiPrompt(prompt) {
    appendChatMessage('You', prompt, 'user-msg');
    aiPromptInput.value = '';

    const thinkId = 'think-' + Date.now();
    appendChatMessage('AI Co-Pilot', 'Analyzing board state...', 'ai-msg', thinkId);

    try {
      const res = await fetch('/api/ai/command', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();

      const thinkEl = document.getElementById(thinkId);
      if (thinkEl) thinkEl.remove();

      if (data.success) {
        appendChatMessage('AI Co-Pilot', data.reply, 'ai-msg');
        if (data.updated && data.board) {
          boardState = data.board;
          renderBoard(globalSearchInput.value);

          if (prompt.toLowerCase().includes('complete') && typeof window.confetti === 'function') {
            window.confetti({ particleCount: 150, spread: 90 });
          }
        }
      } else {
        appendChatMessage('AI Co-Pilot', '⚠️ Could not execute command: ' + (data.error || 'Unknown error'), 'ai-msg');
      }
    } catch (err) {
      const thinkEl = document.getElementById(thinkId);
      if (thinkEl) thinkEl.remove();
      appendChatMessage('AI Co-Pilot', '⚠️ Server connection error. Please try again.', 'ai-msg');
    }
  }

  function appendChatMessage(author, text, msgClass, elementId) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${msgClass}`;
    if (elementId) msgDiv.id = elementId;

    const formattedText = escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    msgDiv.innerHTML = `
      <div class="msg-author">${author}</div>
      <div class="msg-content">${formattedText}</div>
    `;

    aiChatMessages.appendChild(msgDiv);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  }
});
