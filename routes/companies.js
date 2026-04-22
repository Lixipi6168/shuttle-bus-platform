const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getPagination, paginateResponse, generateId } = require('../utils/helpers');

// 内存回退数据
const memoryCompanies = [
  { _id: '1', name: '腾讯科技', contact: '张经理', phone: '13800138000', email: 'hr@tencent.com', address: '深圳市南山区', status: 'active', employeeCount: 500, createdAt: new Date('2024-01-15') },
  { _id: '2', name: '阿里巴巴', contact: '李主管', phone: '13900139000', email: 'admin@alibaba.com', address: '杭州市余杭区', status: 'active', employeeCount: 1000, createdAt: new Date('2024-02-20') }
];

// 获取所有企业
router.get('/', auth, async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const total = memoryCompanies.length;
      const data = memoryCompanies.slice(skip, skip + limit);
      return res.json({ success: true, data, total });
    }
    
    const Company = require('../models/Company');
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.name) filter.name = new RegExp(req.query.name, 'i');
    
    const total = await Company.countDocuments(filter);
    const data = await Company.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
    res.json({ success: true, data, total });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取企业列表失败' });
  }
});

// 获取单个企业
router.get('/:id', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const company = memoryCompanies.find(c => c._id === req.params.id);
      if (!company) return res.status(404).json({ success: false, message: '企业不存在' });
      return res.json({ success: true, data: company });
    }
    
    const Company = require('../models/Company');
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: '企业不存在' });
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取企业详情失败' });
  }
});

// 创建企业
router.post('/', auth, checkRole('admin', 'operator'), validate({
  name: { required: true, label: '企业名称', minLength: 2, maxLength: 50 },
  contact: { required: true, label: '联系人' },
  phone: { required: true, label: '联系电话', pattern: /^1[3-9]\d{9}$/ }
}), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const newCompany = { _id: String(generateId()), ...req.body, status: 'active', createdAt: new Date() };
      memoryCompanies.push(newCompany);
      return res.status(201).json({ success: true, message: '企业创建成功', data: newCompany });
    }
    
    const Company = require('../models/Company');
    const company = new Company(req.body);
    await company.save();
    res.status(201).json({ success: true, message: '企业创建成功', data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建企业失败', error: error.message });
  }
});

// 更新企业
router.put('/:id', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryCompanies.findIndex(c => c._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '企业不存在' });
      memoryCompanies[index] = { ...memoryCompanies[index], ...req.body };
      return res.json({ success: true, message: '企业信息更新成功', data: memoryCompanies[index] });
    }
    
    const Company = require('../models/Company');
    const company = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!company) return res.status(404).json({ success: false, message: '企业不存在' });
    res.json({ success: true, message: '企业信息更新成功', data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新企业失败', error: error.message });
  }
});

// 删除企业
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryCompanies.findIndex(c => c._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '企业不存在' });
      memoryCompanies.splice(index, 1);
      return res.json({ success: true, message: '企业删除成功' });
    }
    
    const Company = require('../models/Company');
    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: '企业不存在' });
    res.json({ success: true, message: '企业删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除企业失败' });
  }
});

module.exports = router;
