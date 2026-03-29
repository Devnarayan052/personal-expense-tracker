const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'emerald_ledger_secret_key';
const DATA_DIR = path.join(__dirname, '../data');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if we are connected to DB
    const useDB = req.app.locals.useDB; 
    let user;

    if (useDB) {
      user = await User.findById(decoded.id);
    } else {
      const usersFile = path.join(DATA_DIR, 'users.json');
      if (fs.existsSync(usersFile)) {
        const users = JSON.parse(fs.readFileSync(usersFile, 'utf-8'));
        user = users.find(u => u.id === decoded.id);
      }
    }

    if (!user) {
      throw new Error();
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Please authenticate.' });
  }
};

module.exports = authMiddleware;
