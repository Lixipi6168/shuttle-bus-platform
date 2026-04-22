const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { auth } = require('../middleware/auth');
const validate = require('../middleware/validate');

// 内存回退数据
const memoryUsers = [];
let memoryInitialized = false;

const ensureMemoryInit = async () => {
  if (!memoryInitialized) {
    memoryInitialized = true;
    const hash = await bcrypt.hash('admin123', 10);
    memoryUsers.push({
      _id: '1', username: 'admin', password: hash,
      name: '系统管理员', role: 'admin',
      email: 'admin@shuttlebus.com', phone: '13800138000',
      companyId: null, status: 'active'
    });
    const hash2 = await bcrypt.hash('company123', 10);
    memoryUsers.push({
      _id: '2', username: 'company_admin', password: hash2,
      name: '腾讯行政', role: 'company_admin',
      email: 'admin@tencent.com', phone: '13800138001',
      companyId: '1', status: 'active'
    });
  }
};

const JWT_SECRET = () => process.env.JWT_SECRET || 'shuttle-bus-platform-secret-key-2026';

// 登录
router.post('/login', validate({
  username: { required: true, label: '用户名', minLength: 3 },
  password: { required: true, label: '密码', minLength: 6 }
}), async (req, res) => {
  try {
    const { username, password } = req.body;
    
    let user;
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      await ensureMemoryInit();
      user = memoryUsers.find(u => u.username === username);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ success: false, message: '用户名或密码错误' });
      }
    } else {
      const User = require('../models/User');
      user = await User.findOne({ username });
      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ success: false, message: '用户名或密码错误' });
      }
    }
    
    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: '账号已被禁用' });
    }
    
    const token = jwt.sign(
      { userId: user._id, username: user.username, role: user.role, companyId: user.companyId },
      JWT_SECRET(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
    
    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          name: user.name,
          role: user.role,
          email: user.email,
          companyId: user.companyId
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '登录失败', error: error.message });
  }
});

// 注册
router.post('/register', validate({
  username: { required: true, label: '用户名', minLength: 3, maxLength: 30 },
  password: { required: true, label: '密码', minLength: 6 },
  name: { required: true, label: '姓名' },
  phone: { required: true, label: '手机号', pattern: /^1[3-9]\d{9}$/ }
}), async (req, res) => {
  try {
    const { username, password, name, email, phone, role, companyId } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      await ensureMemoryInit();
      if (memoryUsers.find(u => u.username === username)) {
        return res.status(400).json({ success: false, message: '用户名已存在' });
      }
      const hash = await bcrypt.hash(password, 10);
      const newUser = {
        _id: String(memoryUsers.length + 1), username, password: hash,
        name, role: role || 'company_admin', email, phone,
        companyId: companyId || null, status: 'active'
      };
      memoryUsers.push(newUser);
      return res.status(201).json({
        success: true, message: '注册成功',
        data: { id: newUser._id, username, name, role: newUser.role }
      });
    }
    
    const User = require('../models/User');
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ success: false, message: '用户名已存在' });
    }
    
    const user = new User({ username, password, name, email, phone, role: role || 'company_admin', companyId });
    await user.save();
    
    res.status(201).json({
      success: true, message: '注册成功',
      data: { id: user._id, username: user.username, name: user.name, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '注册失败', error: error.message });
  }
});

// 获取当前用户信息（需要认证）
router.get('/me', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      await ensureMemoryInit();
      const user = memoryUsers.find(u => u._id === req.user.userId);
      if (!user) return res.status(404).json({ success: false, message: '用户不存在' });
      return res.json({
        success: true,
        data: { id: user._id, username: user.username, name: user.name, role: user.role, email: user.email }
      });
    }
    
    const User = require('../models/User');
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) return res.status(404).json({ success: false, message: '用户不存在' });
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取用户信息失败' });
  }
});

// 修改密码（需要认证）
router.post('/change-password', auth, validate({
  oldPassword: { required: true, label: '旧密码' },
  newPassword: { required: true, label: '新密码', minLength: 6 }
}), async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      await ensureMemoryInit();
      const user = memoryUsers.find(u => u._id === req.user.userId);
      if (!user || !(await bcrypt.compare(oldPassword, user.password))) {
        return res.status(400).json({ success: false, message: '旧密码不正确' });
      }
      user.password = await bcrypt.hash(newPassword, 10);
      return res.json({ success: true, message: '密码修改成功' });
    }
    
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    if (!(await user.comparePassword(oldPassword))) {
      return res.status(400).json({ success: false, message: '旧密码不正确' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: '密码修改成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '修改密码失败' });
  }
});

module.exports = router;
