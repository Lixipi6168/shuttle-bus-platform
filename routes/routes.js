const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getPagination, generateId } = require('../utils/helpers');

// 内存回退数据
const memoryRoutes = [
  {
    _id: '1', companyId: '1', name: '科技园线', type: 'commute',
    startPoint: { name: '腾讯大厦', lat: 22.5431, lng: 113.9465 },
    endPoint: { name: '深圳北站', lat: 22.6095, lng: 114.0323 },
    stops: [
      { name: '腾讯大厦', lat: 22.5431, lng: 113.9465, time: '08:00' },
      { name: '科技园', lat: 22.5489, lng: 113.9512, time: '08:15' },
      { name: '深圳北站', lat: 22.6095, lng: 114.0323, time: '08:45' }
    ],
    schedule: { morning: '08:00', evening: '18:30', frequency: 'daily' },
    vehicleType: '大巴', capacity: 50, price: 15000, status: 'active'
  },
  {
    _id: '2', companyId: '1', name: '福田线', type: 'commute',
    startPoint: { name: '腾讯大厦', lat: 22.5431, lng: 113.9465 },
    endPoint: { name: '福田口岸', lat: 22.5155, lng: 114.0708 },
    stops: [
      { name: '腾讯大厦', lat: 22.5431, lng: 113.9465, time: '08:00' },
      { name: '车公庙', lat: 22.5385, lng: 114.0256, time: '08:20' },
      { name: '福田口岸', lat: 22.5155, lng: 114.0708, time: '08:50' }
    ],
    schedule: { morning: '08:00', evening: '18:30', frequency: 'daily' },
    vehicleType: '中巴', capacity: 30, price: 12000, status: 'active'
  }
];

// 获取所有线路
router.get('/', auth, async (req, res) => {
  try {
    const { companyId, type } = req.query;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      let result = [...memoryRoutes];
      if (companyId) result = result.filter(r => r.companyId === companyId);
      if (type) result = result.filter(r => r.type === type);
      return res.json({ success: true, data: result, total: result.length });
    }
    
    const Route = require('../models/Route');
    const filter = {};
    if (companyId) filter.companyId = companyId;
    if (type) filter.type = type;
    if (req.query.status) filter.status = req.query.status;
    
    const data = await Route.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取线路列表失败' });
  }
});

// 获取单个线路
router.get('/:id', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const route = memoryRoutes.find(r => r._id === req.params.id);
      if (!route) return res.status(404).json({ success: false, message: '线路不存在' });
      return res.json({ success: true, data: route });
    }
    
    const Route = require('../models/Route');
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: '线路不存在' });
    res.json({ success: true, data: route });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取线路详情失败' });
  }
});

// 创建线路
router.post('/', auth, checkRole('admin', 'operator'), validate({
  name: { required: true, label: '线路名称' },
  companyId: { required: true, label: '所属企业' },
  type: { required: true, label: '线路类型', enum: ['commute', 'tour'] }
}), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const newRoute = { _id: String(generateId()), ...req.body, status: 'active' };
      memoryRoutes.push(newRoute);
      return res.status(201).json({ success: true, message: '线路创建成功', data: newRoute });
    }
    
    const Route = require('../models/Route');
    const route = new Route(req.body);
    await route.save();
    res.status(201).json({ success: true, message: '线路创建成功', data: route });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建线路失败', error: error.message });
  }
});

// 更新线路
router.put('/:id', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryRoutes.findIndex(r => r._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '线路不存在' });
      memoryRoutes[index] = { ...memoryRoutes[index], ...req.body };
      return res.json({ success: true, message: '线路更新成功', data: memoryRoutes[index] });
    }
    
    const Route = require('../models/Route');
    const route = await Route.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!route) return res.status(404).json({ success: false, message: '线路不存在' });
    res.json({ success: true, message: '线路更新成功', data: route });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新线路失败', error: error.message });
  }
});

// 删除线路
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryRoutes.findIndex(r => r._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '线路不存在' });
      memoryRoutes.splice(index, 1);
      return res.json({ success: true, message: '线路删除成功' });
    }
    
    const Route = require('../models/Route');
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: '线路不存在' });
    res.json({ success: true, message: '线路删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除线路失败' });
  }
});

module.exports = router;
