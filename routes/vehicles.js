const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getPagination, generateId } = require('../utils/helpers');

// 内存回退数据
const memoryVehicles = [
  { _id: '1', plateNumber: '粤B12345', type: '大巴', brand: '宇通', model: 'ZK6122H9', capacity: 50, color: '白色', year: 2022, status: 'available', currentLocation: { lat: 22.5431, lng: 114.0579, address: '深圳福田' }, driverId: '1', driverName: '李师傅', driverPhone: '13900139001', features: ['空调', 'GPS', 'WiFi', 'USB充电'], insuranceExpiry: '2025-03-15', inspectionExpiry: '2024-09-20', dailyRate: 2500, notes: '车况良好，定期保养' },
  { _id: '2', plateNumber: '粤B67890', type: '商务车', brand: '奔驰', model: 'V260', capacity: 7, color: '黑色', year: 2023, status: 'available', currentLocation: { lat: 22.6553, lng: 114.0627, address: '深圳坂田' }, driverId: '2', driverName: '张师傅', driverPhone: '13900139002', features: ['空调', 'GPS', '真皮座椅', '冰箱'], insuranceExpiry: '2025-06-10', inspectionExpiry: '2024-12-15', dailyRate: 1200, notes: '豪华商务车' },
  { _id: '3', plateNumber: '粤B11111', type: '中巴', brand: '丰田', model: '考斯特', capacity: 20, color: '金色', year: 2021, status: 'maintenance', currentLocation: { lat: 22.5952, lng: 114.3064, address: '维修厂' }, driverId: null, driverName: null, driverPhone: null, features: ['空调', 'GPS'], insuranceExpiry: '2025-01-20', inspectionExpiry: '2024-08-10', dailyRate: 1500, notes: '发动机维修中' }
];

// 获取所有车辆
router.get('/', auth, async (req, res) => {
  try {
    const { status, type } = req.query;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      let result = [...memoryVehicles];
      if (status) result = result.filter(v => v.status === status);
      if (type) result = result.filter(v => v.type === type);
      const stats = {
        total: memoryVehicles.length,
        available: memoryVehicles.filter(v => v.status === 'available').length,
        in_use: memoryVehicles.filter(v => v.status === 'in_use').length,
        maintenance: memoryVehicles.filter(v => v.status === 'maintenance').length
      };
      return res.json({ success: true, data: result, stats, total: result.length });
    }
    
    const Vehicle = require('../models/Vehicle');
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    
    const data = await Vehicle.find(filter).sort({ createdAt: -1 });
    const stats = {
      total: await Vehicle.countDocuments(),
      available: await Vehicle.countDocuments({ status: 'available' }),
      in_use: await Vehicle.countDocuments({ status: 'in_use' }),
      maintenance: await Vehicle.countDocuments({ status: 'maintenance' })
    };
    res.json({ success: true, data, stats, total: data.length });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取车辆列表失败' });
  }
});

// 获取车辆类型列表
router.get('/types/list', auth, async (req, res) => {
  try {
    const types = ['轿车', '商务车', '中巴', '大巴', '豪华大巴'];
    res.json({ success: true, data: types });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取车辆类型失败' });
  }
});

// 获取单个车辆
router.get('/:id', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const vehicle = memoryVehicles.find(v => v._id === req.params.id);
      if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
      return res.json({ success: true, data: vehicle });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
    res.json({ success: true, data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取车辆详情失败' });
  }
});

// 创建车辆
router.post('/', auth, checkRole('admin', 'operator'), validate({
  plateNumber: { required: true, label: '车牌号' },
  type: { required: true, label: '车辆类型', enum: ['轿车', '商务车', '中巴', '大巴', '豪华大巴'] },
  capacity: { required: true, label: '载客量', type: 'number', min: 1 }
}), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const newVehicle = { _id: String(generateId()), ...req.body, status: 'available', currentLocation: null, features: req.body.features || [], createdAt: new Date() };
      memoryVehicles.push(newVehicle);
      return res.status(201).json({ success: true, message: '车辆创建成功', data: newVehicle });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = new Vehicle(req.body);
    await vehicle.save();
    res.status(201).json({ success: true, message: '车辆创建成功', data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建车辆失败', error: error.message });
  }
});

// 更新车辆
router.put('/:id', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryVehicles.findIndex(v => v._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '车辆不存在' });
      memoryVehicles[index] = { ...memoryVehicles[index], ...req.body };
      return res.json({ success: true, message: '车辆更新成功', data: memoryVehicles[index] });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
    res.json({ success: true, message: '车辆更新成功', data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新车辆失败', error: error.message });
  }
});

// 更新车辆位置
router.post('/:id/location', auth, async (req, res) => {
  try {
    const { lat, lng, address } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryVehicles.findIndex(v => v._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '车辆不存在' });
      memoryVehicles[index].currentLocation = { lat, lng, address, updatedAt: new Date() };
      return res.json({ success: true, message: '位置更新成功', data: memoryVehicles[index] });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, {
      currentLocation: { lat, lng, updatedAt: new Date() }
    }, { new: true });
    if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
    res.json({ success: true, message: '位置更新成功', data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新位置失败' });
  }
});

// 分配司机
router.post('/:id/assign-driver', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    const { driverId, driverName, driverPhone } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryVehicles.findIndex(v => v._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '车辆不存在' });
      memoryVehicles[index].driverId = driverId;
      memoryVehicles[index].driverName = driverName;
      memoryVehicles[index].driverPhone = driverPhone;
      return res.json({ success: true, message: '司机分配成功', data: memoryVehicles[index] });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, { driverId }, { new: true });
    if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
    res.json({ success: true, message: '司机分配成功', data: vehicle });
  } catch (error) {
    res.status(500).json({ success: false, message: '分配司机失败' });
  }
});

// 删除车辆
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryVehicles.findIndex(v => v._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '车辆不存在' });
      memoryVehicles.splice(index, 1);
      return res.json({ success: true, message: '车辆删除成功' });
    }
    
    const Vehicle = require('../models/Vehicle');
    const vehicle = await Vehicle.findByIdAndDelete(req.params.id);
    if (!vehicle) return res.status(404).json({ success: false, message: '车辆不存在' });
    res.json({ success: true, message: '车辆删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除车辆失败' });
  }
});

module.exports = router;
