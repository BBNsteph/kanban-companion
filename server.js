const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'board.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Default Initial Board Seed for New Users
const DEFAULT_BOARD_SEED = {
  columns: [
    {
      id: 'to-do',
      title: 'TO DO',
      color: 'grey',
      badgeClass: 'badge-todo',
      tasks: [
        {
          id: 'task-1',
          title: 'Contact Page',
          description: 'Standard contact page with interactive form and responsive validation.',
          dueDate: '30 September',
          estimate: '2h',
          column: 'to-do',
          commentsCount: 1,
          attachmentsCount: 2,
          assignees: ['Robert Fox', 'Alex M']
        },
        {
          id: 'task-2',
          title: 'About Page',
          description: "About page that tells the project's story with supporting images and illustrations.",
          dueDate: '30 September',
          estimate: '4h',
          column: 'to-do',
          commentsCount: 1,
          attachmentsCount: 1,
          assignees: ['Sarah C', 'Robert Fox']
        },
        {
          id: 'task-3',
          title: 'Style Guide',
          description: 'Color palette, typography scale, component library, and reusable glass tokens.',
          dueDate: '30 September',
          estimate: '3h',
          column: 'to-do',
          commentsCount: 0,
          attachmentsCount: 1,
          assignees: ['Robert Fox']
        }
      ]
    },
    {
      id: 'in-progress',
      title: 'IN PROGRESS',
      color: 'yellow',
      badgeClass: 'badge-progress',
      tasks: [
        {
          id: 'task-4',
          title: 'Register Flow',
          description: 'Standard register page flow with email verification after the data input.',
          dueDate: '30 September',
          estimate: '6h',
          column: 'in-progress',
          commentsCount: 1,
          attachmentsCount: 0,
          assignees: ['Alex M', 'Sarah C']
        },
        {
          id: 'task-5',
          title: 'Sign In Page',
          description: 'Standard sign in page with email and password, and options to login via Google, Facebook, and Apple accounts.',
          dueDate: '30 September',
          estimate: '5h',
          column: 'in-progress',
          commentsCount: 0,
          attachmentsCount: 0,
          assignees: ['Robert Fox']
        }
      ]
    },
    {
      id: 'in-review',
      title: 'IN REVIEW',
      color: 'orange',
      badgeClass: 'badge-review',
      tasks: [
        {
          id: 'task-6',
          title: 'Landing Page',
          description: 'The landing page for the project includes the description, features, pricing, email subscription. Please see the brand guidelines attached.',
          dueDate: '30 September',
          estimate: '8h',
          column: 'in-review',
          commentsCount: 8,
          attachmentsCount: 1,
          assignees: ['Robert Fox', 'Alex M', 'Sarah C']
        }
      ]
    },
    {
      id: 'complete',
      title: 'COMPLETED',
      color: 'green',
      badgeClass: 'badge-completed',
      tasks: [
        {
          id: 'task-7',
          title: 'Wireframes',
          description: 'Wireframes for all the pages, content is attached on the board.',
          dueDate: '22 September',
          estimate: '12h',
          column: 'complete',
          commentsCount: 1,
          attachmentsCount: 3,
          assignees: ['Robert Fox', 'Sarah C']
        },
        {
          id: 'task-8',
          title: 'Privacy Page',
          description: 'GDPR compliant privacy policy and user data disclosures.',
          dueDate: '30 September',
          estimate: '2h',
          column: 'complete',
          commentsCount: 3,
          attachmentsCount: 1,
          assignees: ['Alex M']
        }
      ]
    }
  ]
};

// Demo Account
const DEMO_USER = {
  id: 'user-demo',
  name: 'Robert Fox',
  email: 'robert@projecthex.com',
  password: 'password123'
};

// Database Persistence Helpers
function loadDatabase() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && parsed.boards) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Self-Healing Engine] Initializing database structure.');
  }

  const initialDb = {
    users: [DEMO_USER],
    boards: {
      'robert@projecthex.com': JSON.parse(JSON.stringify(DEFAULT_BOARD_SEED))
    }
  };
  saveDatabase(initialDb);
  return initialDb;
}

function saveDatabase(db) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB Write Error]:', err);
  }
}

function getUserEmail(req) {
  const emailHeader = req.headers['x-user-email'];
  if (emailHeader) return emailHeader.toLowerCase().trim();
  return 'robert@projecthex.com';
}

function getUserBoard(db, email) {
  const cleanEmail = email.toLowerCase().trim();
  if (!db.boards[cleanEmail]) {
    db.boards[cleanEmail] = JSON.parse(JSON.stringify(DEFAULT_BOARD_SEED));
    saveDatabase(db);
  }
  return db.boards[cleanEmail];
}

// --------------------------------------------------
// AUTHENTICATION ENDPOINTS
// --------------------------------------------------

// POST Sign Up
app.post('/api/auth/signup', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: 'All fields (name, email, password) are required.' });
  }

  const db = loadDatabase();
  const cleanEmail = email.toLowerCase().trim();

  const existing = db.users.find(u => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return res.status(400).json({ success: false, error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: 'user-' + Date.now(),
    name: name.trim(),
    email: cleanEmail,
    password: password.trim()
  };

  db.users.push(newUser);
  db.boards[cleanEmail] = JSON.parse(JSON.stringify(DEFAULT_BOARD_SEED));
  saveDatabase(db);

  res.json({
    success: true,
    user: { id: newUser.id, name: newUser.name, email: newUser.email },
    token: newUser.email
  });
});

// POST Log In
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required.' });
  }

  const db = loadDatabase();
  const cleanEmail = email.toLowerCase().trim();

  const user = db.users.find(u => u.email.toLowerCase() === cleanEmail);
  if (!user || user.password !== password.trim()) {
    return res.status(401).json({ success: false, error: 'Invalid email or password.' });
  }

  res.json({
    success: true,
    user: { id: user.id, name: user.name, email: user.email },
    token: user.email
  });
});

// --------------------------------------------------
// BOARD & TASK ENDPOINTS (Isolated per User)
// --------------------------------------------------

// GET Board State
app.get('/api/board', (req, res) => {
  const db = loadDatabase();
  const email = getUserEmail(req);
  const board = getUserBoard(db, email);
  res.json({ success: true, board });
});

// POST Create Task
app.post('/api/tasks', (req, res) => {
  const { title, description, dueDate, estimate, column } = req.body;
  if (!title) {
    return res.status(400).json({ success: false, error: 'Task title is required.' });
  }

  const db = loadDatabase();
  const email = getUserEmail(req);
  const board = getUserBoard(db, email);
  const targetColId = column || 'to-do';
  const targetCol = board.columns.find(c => c.id === targetColId) || board.columns[0];

  const newTask = {
    id: 'task-' + Date.now(),
    title: title.trim(),
    description: description ? description.trim() : 'No description provided.',
    dueDate: dueDate || '30 September',
    estimate: estimate || '2h',
    column: targetCol.id,
    commentsCount: 0,
    attachmentsCount: 0,
    assignees: ['User']
  };

  targetCol.tasks.push(newTask);
  saveDatabase(db);

  res.json({ success: true, task: newTask, board });
});

// PUT Update / Move Task
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const db = loadDatabase();
  const email = getUserEmail(req);
  const board = getUserBoard(db, email);

  let foundTask = null;
  for (const col of board.columns) {
    const idx = col.tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
      foundTask = col.tasks[idx];
      if (updates.targetColumn && updates.targetColumn !== col.id) {
        col.tasks.splice(idx, 1);
        const destCol = board.columns.find(c => c.id === updates.targetColumn);
        if (destCol) {
          foundTask.column = destCol.id;
          destCol.tasks.push(foundTask);
        } else {
          col.tasks.push(foundTask);
        }
      }
      break;
    }
  }

  if (!foundTask) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  if (updates.title) foundTask.title = updates.title.trim();
  if (updates.description) foundTask.description = updates.description.trim();
  if (updates.dueDate) foundTask.dueDate = updates.dueDate;
  if (updates.estimate) foundTask.estimate = updates.estimate;

  saveDatabase(db);
  res.json({ success: true, task: foundTask, board });
});

// DELETE Task
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const email = getUserEmail(req);
  const board = getUserBoard(db, email);

  let deleted = false;
  for (const col of board.columns) {
    const idx = col.tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
      col.tasks.splice(idx, 1);
      deleted = true;
      break;
    }
  }

  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  saveDatabase(db);
  res.json({ success: true, board });
});

// POST AI Assistant Command Engine
app.post('/api/ai/command', (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ success: false, error: 'Prompt string is required.' });
  }

  const p = prompt.trim().toLowerCase();
  const db = loadDatabase();
  const email = getUserEmail(req);
  let board = getUserBoard(db, email);
  let reply = '';
  let updated = false;

  // 1. ADD TASK COMMAND
  if (p.includes('add task') || p.includes('create task') || p.includes('new task')) {
    let title = 'New AI Task';
    const quoteMatch = prompt.match(/['"]([^'"]+)['"]/);
    if (quoteMatch) {
      title = quoteMatch[1];
    } else {
      const match = prompt.match(/(?:add|create|new)\s+task\s+([^to|due|estimate|desc]+)/i);
      if (match && match[1]) title = match[1].trim();
    }

    let targetColId = 'to-do';
    if (p.includes('in progress')) targetColId = 'in-progress';
    else if (p.includes('in review')) targetColId = 'in-review';
    else if (p.includes('complete') || p.includes('completed')) targetColId = 'complete';

    let dueDate = '30 September';
    const dateMatch = prompt.match(/due\s+([0-9]+\s+[A-Za-z]+|tomorrow|today)/i);
    if (dateMatch) dueDate = dateMatch[1];

    let estimate = '3h';
    const estMatch = prompt.match(/([0-9]+h|[0-9]+\s+hours?)/i);
    if (estMatch) estimate = estMatch[1].replace(/\s+hours?/, 'h');

    const destCol = board.columns.find(c => c.id === targetColId) || board.columns[0];
    const newTask = {
      id: 'task-' + Date.now(),
      title: title,
      description: `Created automatically by AI Assistant for ${email}.`,
      dueDate: dueDate,
      estimate: estimate,
      column: destCol.id,
      commentsCount: 0,
      attachmentsCount: 0,
      assignees: ['AI Bot']
    };

    destCol.tasks.push(newTask);
    saveDatabase(db);
    updated = true;
    reply = `✅ Added task **"${title}"** to **${destCol.title}** (Due: ${dueDate}, Est: ${estimate}).`;
  }
  // 2. MOVE TASK COMMAND
  else if (p.includes('move') || p.includes('complete') || p.includes('mark')) {
    let targetColId = 'complete';
    if (p.includes('to in progress') || p.includes('to progress')) targetColId = 'in-progress';
    else if (p.includes('to to-do') || p.includes('to todo')) targetColId = 'to-do';
    else if (p.includes('to in review') || p.includes('to review')) targetColId = 'in-review';
    else if (p.includes('to complete') || p.includes('to completed') || p.includes('complete') || p.includes('mark')) targetColId = 'complete';

    let allTasks = [];
    board.columns.forEach(c => allTasks.push(...c.tasks));

    let matchedTask = null;
    const quoteMatch = prompt.match(/['"]([^'"]+)['"]/);
    if (quoteMatch) {
      const qTitle = quoteMatch[1].toLowerCase();
      matchedTask = allTasks.find(t => t.title.toLowerCase().includes(qTitle));
    } else {
      matchedTask = allTasks.find(t => p.includes(t.title.toLowerCase()));
    }

    if (matchedTask) {
      for (const col of board.columns) {
        const idx = col.tasks.findIndex(t => t.id === matchedTask.id);
        if (idx !== -1) {
          col.tasks.splice(idx, 1);
          break;
        }
      }
      const destCol = board.columns.find(c => c.id === targetColId) || board.columns[3];
      matchedTask.column = destCol.id;
      destCol.tasks.push(matchedTask);
      saveDatabase(db);
      updated = true;
      reply = `🚀 Moved task **"${matchedTask.title}"** to **${destCol.title}**.`;
    } else {
      reply = `⚠️ Couldn't find a task matching your query. Try specifying the title in quotes, e.g., *Move "Contact Page" to Complete*.`;
    }
  }
  // 3. SET ESTIMATE COMMAND
  else if (p.includes('estimate') || p.includes('time')) {
    let allTasks = [];
    board.columns.forEach(c => allTasks.push(...c.tasks));

    const estMatch = prompt.match(/([0-9]+h|[0-9]+\s+hours?)/i);
    const estVal = estMatch ? estMatch[1].replace(/\s+hours?/, 'h') : '5h';

    let matchedTask = null;
    const quoteMatch = prompt.match(/['"]([^'"]+)['"]/);
    if (quoteMatch) {
      const qTitle = quoteMatch[1].toLowerCase();
      matchedTask = allTasks.find(t => t.title.toLowerCase().includes(qTitle));
    } else {
      matchedTask = allTasks.find(t => p.includes(t.title.toLowerCase()));
    }

    if (matchedTask) {
      matchedTask.estimate = estVal;
      saveDatabase(db);
      updated = true;
      reply = `⏱️ Updated estimate for **"${matchedTask.title}"** to **${estVal}**.`;
    } else {
      reply = `⚠️ Task not found. Try: *Set estimate of "Register Flow" to 8h*.`;
    }
  }
  // 4. CLEAR COMPLETED COMMAND
  else if (p.includes('clear complete') || p.includes('delete complete') || p.includes('remove completed')) {
    const compCol = board.columns.find(c => c.id === 'complete');
    if (compCol) {
      const count = compCol.tasks.length;
      compCol.tasks = [];
      saveDatabase(db);
      updated = true;
      reply = `🧹 Cleared ${count} completed task(s) from your board.`;
    }
  }
  // 5. DELETE TASK COMMAND
  else if (p.includes('delete') || p.includes('remove')) {
    let allTasks = [];
    board.columns.forEach(c => allTasks.push(...c.tasks));

    let matchedTask = null;
    const quoteMatch = prompt.match(/['"]([^'"]+)['"]/);
    if (quoteMatch) {
      const qTitle = quoteMatch[1].toLowerCase();
      matchedTask = allTasks.find(t => t.title.toLowerCase().includes(qTitle));
    } else {
      matchedTask = allTasks.find(t => p.includes(t.title.toLowerCase()));
    }

    if (matchedTask) {
      for (const col of board.columns) {
        const idx = col.tasks.findIndex(t => t.id === matchedTask.id);
        if (idx !== -1) {
          col.tasks.splice(idx, 1);
          break;
        }
      }
      saveDatabase(db);
      updated = true;
      reply = `🗑️ Deleted task **"${matchedTask.title}"**.`;
    } else {
      reply = `⚠️ Could not find task to delete. Please use quotes around the task title.`;
    }
  }
  // 6. BOARD SUMMARY COMMAND
  else {
    let totalTasks = 0;
    let summaryParts = [];
    let totalHours = 0;

    board.columns.forEach(col => {
      totalTasks += col.tasks.length;
      summaryParts.push(`**${col.title}**: ${col.tasks.length}`);
      col.tasks.forEach(t => {
        const h = parseInt(t.estimate) || 0;
        totalHours += h;
      });
    });

    reply = `📊 **Board Executive Summary for ${email}**:\n• Total Tasks: **${totalTasks}**\n• Breakdown: ${summaryParts.join(' | ')}\n• Estimated Effort: **${totalHours} hours**\n\n*Tip: Try "Add task 'X' to To-Do", "Move 'Y' to Complete", or "Set estimate of 'Z' to 4h"!*`;
  }

  res.json({
    success: true,
    reply: reply,
    updated: updated,
    board: updated ? board : getUserBoard(db, email)
  });
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Kanban Companion App running on http://localhost:${PORT}`);
  console.log(`====================================================`);
});
