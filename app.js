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
      // Fallback for static client (GitHub Pages)
      currentUser = { name: name || 'Robert Fox', email: email || 'robert@projecthex.com' };
      localStorage.setItem('kanban_companion_user', JSON.stringify(currentUser));
      showApp();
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

  // Default seed board for offline static GitHub Pages
  const DEFAULT_SEED_BOARD = {
    columns: [
      {
        id: 'to-do', title: 'TO DO', color: 'grey', badgeClass: 'badge-todo',
        tasks: [
          { id: 't1', title: 'Contact Page', description: 'Standard contact page.', dueDate: '30 September', estimate: '2h', column: 'to-do', assignees: ['Robert Fox'] },
          { id: 't2', title: 'About Page', description: 'About page with story and illustrations.', dueDate: '30 September', estimate: '4h', column: 'to-do', assignees: ['Sarah C'] },
          { id: 't3', title: 'Style Guide', description: 'Color palette and typography rules.', dueDate: '30 September', estimate: '3h', column: 'to-do', assignees: ['Robert Fox'] }
        ]
      },
      {
        id: 'in-progress', title: 'IN PROGRESS', color: 'yellow', badgeClass: 'badge-progress',
        tasks: [
          { id: 't4', title: 'Register Flow', description: 'Standard register page flow.', dueDate: '30 September', estimate: '6h', column: 'in-progress', assignees: ['Alex M'] },
          { id: 't5', title: 'Sign In Page', description: 'Sign in with options.', dueDate: '30 September', estimate: '5h', column: 'in-progress', assignees: ['Robert Fox'] }
        ]
      },
      {
        id: 'in-review', title: 'IN REVIEW', color: 'orange', badgeClass: 'badge-review',
        tasks: [
          { id: 't6', title: 'Landing Page', description: 'The landing page for the project.', dueDate: '30 September', estimate: '8h', column: 'in-review', assignees: ['Robert Fox'] }
        ]
      },
      {
        id: 'complete', title: 'COMPLETED', color: 'green', badgeClass: 'badge-completed',
        tasks: [
          { id: 't7', title: 'Wireframes', description: 'Wireframes for all pages.', dueDate: '22 September', estimate: '12h', column: 'complete', assignees: ['Sarah C'] },
          { id: 't8', title: 'Privacy Page', description: 'GDPR privacy policy.', dueDate: '30 September', estimate: '2h', column: 'complete', assignees: ['Alex M'] }
        ]
      }
    ]
  };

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
        return;
      }
    } catch (err) {
      console.warn('[Static / Offline Mode] Loading board from LocalStorage');
    }

    const localKey = 'kanban_companion_state_' + currentUser.email;
    const local = localStorage.getItem(localKey);
    if (local) {
      boardState = JSON.parse(local);
    } else {
      boardState = JSON.parse(JSON.stringify(DEFAULT_SEED_BOARD));
    }
    renderBoard(globalSearchInput.value);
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
        console.log('Saved move locally');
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
      let found = false;
      boardState.columns.forEach(col => {
        const t = col.tasks.find(x => x.id === id);
        if (t) {
          t.title = title;
          t.description = description;
          t.dueDate = dueDate;
          t.estimate = estimate;
          if (t.column !== column) {
            const idx = col.tasks.indexOf(t);
            col.tasks.splice(idx, 1);
            t.column = column;
            const dest = boardState.columns.find(c => c.id === column);
            if (dest) dest.tasks.push(t);
          }
          found = true;
        }
      });
      renderBoard(globalSearchInput.value);

      try {
        await fetch(`/api/tasks/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ title, description, targetColumn: column, dueDate, estimate })
        });
      } catch (err) {}
    } else {
      const newTask = {
        id: 'task-' + Date.now(),
        title, description, column, dueDate, estimate,
        assignees: [currentUser ? currentUser.name : 'Robert Fox']
      };
      const destCol = boardState.columns.find(c => c.id === column) || boardState.columns[0];
      destCol.tasks.push(newTask);
      renderBoard(globalSearchInput.value);

      try {
        await fetch('/api/tasks', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ title, description, column, dueDate, estimate })
        });
      } catch (err) {}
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

      // Client-side AI parser fallback for static GitHub Pages!
      const p = prompt.toLowerCase();
      let reply = '';
      if (p.includes('add task')) {
        const title = prompt.match(/['"]([^'"]+)['"]/)?.[1] || 'New AI Task';
        const newTask = { id: 'task-' + Date.now(), title, description: 'Created by AI', dueDate: '30 September', estimate: '3h', column: 'to-do', assignees: ['AI Bot'] };
        boardState.columns[0].tasks.push(newTask);
        renderBoard(globalSearchInput.value);
        reply = `✅ Added task **"${title}"** to **TO DO**.`;
      } else if (p.includes('clear complete')) {
        const c = boardState.columns.find(x => x.id === 'complete');
        if (c) c.tasks = [];
        renderBoard(globalSearchInput.value);
        reply = `🧹 Cleared completed tasks.`;
      } else {
        let total = 0;
        boardState.columns.forEach(c => total += c.tasks.length);
        reply = `📊 **Board Executive Summary**:\n• Total Tasks: **${total}**\n• Columns: TO DO, IN PROGRESS, IN REVIEW, COMPLETED.`;
      }
      appendChatMessage('AI Co-Pilot', reply, 'ai-msg');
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
