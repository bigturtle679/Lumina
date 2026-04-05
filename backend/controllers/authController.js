// Auth Controller - using sql.js helpers
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { runStatement, getRow, getLastInsertId } = require('../db/database');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// @route POST /api/auth/signup
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    if (!/\S+@\S+\.\S+/.test(email))
      return res.status(400).json({ success: false, message: 'Invalid email format.' });

    const existing = getRow('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing) return res.status(409).json({ success: false, message: 'User with this email already exists.' });

    const hashedPassword = await bcrypt.hash(password, 12);
    runStatement('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name.trim(), email.toLowerCase(), hashedPassword]);
    const newId = getLastInsertId();
    const newUser = { id: newId, name: name.trim(), email: email.toLowerCase() };
    const token = generateToken(newUser);

    res.status(201).json({ success: true, message: 'Account created successfully!', token, user: newUser });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ success: false, message: 'Server error during signup.' });
  }
};

// @route POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const user = getRow('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = generateToken(user);
    res.json({ success: true, message: 'Login successful!', token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

// @route GET /api/auth/me  
const getMe = (req, res) => {
  const user = getRow('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, user });
};

module.exports = { signup, login, getMe };
