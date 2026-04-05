// Seed Data Script - using sql.js
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../database/study_planner.db');

async function seed() {
  const SQL = await initSqlJs();
  let db;

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('✅ Loaded existing database');
  } else {
    db = new SQL.Database();
    console.log('✅ Created new database');
  }

  const persist = () => {
    const data = db.export();
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  };

  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  db.run(`CREATE TABLE IF NOT EXISTS subjects (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, difficulty TEXT DEFAULT 'medium', exam_date DATE NOT NULL, hours_per_day REAL DEFAULT 2, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id))`);
  db.run(`CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, subject_id INTEGER NOT NULL, user_id INTEGER NOT NULL, topic TEXT NOT NULL, deadline DATE NOT NULL, status TEXT DEFAULT 'pending', task_type TEXT DEFAULT 'study', created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (subject_id) REFERENCES subjects(id), FOREIGN KEY (user_id) REFERENCES users(id))`);
  db.run(`CREATE TABLE IF NOT EXISTS study_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, user_id INTEGER NOT NULL, hours REAL NOT NULL, date DATE NOT NULL, notes TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (task_id) REFERENCES tasks(id), FOREIGN KEY (user_id) REFERENCES users(id))`);

  const getRow = (sql, params = []) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    let result = null;
    if (stmt.step()) result = stmt.getAsObject();
    stmt.free();
    return result;
  };

  const getLastId = () => getRow('SELECT last_insert_rowid() as id')?.id;

  // Demo user
  const password = bcrypt.hashSync('demo1234', 12);
  let userId;
  const existingUser = getRow('SELECT id FROM users WHERE email = ?', ['demo@study.com']);
  if (!existingUser) {
    db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', ['Demo Student', 'demo@study.com', password]);
    userId = getLastId();
    console.log('✅ Created demo user: demo@study.com / demo1234');
  } else {
    userId = existingUser.id;
    console.log('⚠️  Demo user already exists.');
  }

  const addDays = (n) => new Date(Date.now() + n * 86400000).toISOString().split('T')[0];

  // Subjects
  const subjectData = [
    { name: 'Mathematics', difficulty: 'hard', exam_date: addDays(30), hours_per_day: 4 },
    { name: 'Physics', difficulty: 'hard', exam_date: addDays(25), hours_per_day: 3 },
    { name: 'Chemistry', difficulty: 'medium', exam_date: addDays(20), hours_per_day: 3 },
    { name: 'English', difficulty: 'easy', exam_date: addDays(15), hours_per_day: 2 },
  ];

  const subjectIds = subjectData.map(s => {
    db.run('INSERT INTO subjects (user_id, name, difficulty, exam_date, hours_per_day) VALUES (?, ?, ?, ?, ?)',
      [userId, s.name, s.difficulty, s.exam_date, s.hours_per_day]);
    return getLastId();
  });
  console.log(`✅ Created ${subjectData.length} subjects`);

  // Tasks
  const taskData = [
    { si: 0, topic: 'Algebra - Quadratic Equations', deadline: addDays(3), status: 'completed', type: 'study' },
    { si: 0, topic: 'Calculus - Differentiation', deadline: addDays(5), status: 'completed', type: 'study' },
    { si: 0, topic: 'Calculus - Integration', deadline: addDays(8), status: 'pending', type: 'study' },
    { si: 0, topic: 'Trigonometry Review', deadline: addDays(10), status: 'missed', type: 'revision' },
    { si: 1, topic: "Mechanics - Newton's Laws", deadline: addDays(4), status: 'completed', type: 'study' },
    { si: 1, topic: 'Thermodynamics Basics', deadline: addDays(7), status: 'pending', type: 'study' },
    { si: 1, topic: 'Physics Revision', deadline: addDays(14), status: 'pending', type: 'revision' },
    { si: 2, topic: 'Organic Chemistry - Basics', deadline: addDays(5), status: 'completed', type: 'study' },
    { si: 2, topic: 'Periodic Table Review', deadline: addDays(8), status: 'pending', type: 'revision' },
    { si: 3, topic: 'Grammar & Comprehension', deadline: addDays(6), status: 'completed', type: 'study' },
    { si: 3, topic: 'Essay Writing Practice', deadline: addDays(9), status: 'pending', type: 'study' },
  ];

  const taskIds = taskData.map(t => {
    db.run('INSERT INTO tasks (subject_id, user_id, topic, deadline, status, task_type) VALUES (?, ?, ?, ?, ?, ?)',
      [subjectIds[t.si], userId, t.topic, t.deadline, t.status, t.type]);
    return getLastId();
  });
  console.log(`✅ Created ${taskData.length} tasks`);

  // Study logs (for completed tasks)
  const completedIds = taskData.map((t, i) => t.status === 'completed' ? taskIds[i] : null).filter(Boolean);
  const logHours = [2.5, 3.0, 1.5, 4.0, 3.5, 2.0, 3.0, 2.5];
  for (let i = 0; i < 8; i++) {
    const taskId = completedIds[i % completedIds.length];
    const date = addDays(i - 7);
    db.run('INSERT INTO study_logs (task_id, user_id, hours, date, notes) VALUES (?, ?, ?, ?, ?)',
      [taskId, userId, logHours[i], date, 'Daily study session']);
  }
  console.log(`✅ Created 8 study log entries`);

  persist();
  console.log('\n🎉 Seed data created! Login: demo@study.com / demo1234\n');
  db.close();
}

seed().catch(console.error);
