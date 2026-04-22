const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getPagination, generateId } = require('../utils/helpers');

// 内存回退数据
const memoryDrivers = [
  { _id: '1', name: '李师傅', phone: '13900139001', email: 'li@example.com', licenseNumber: '440301198001011234', licenseType: 'A1', licenseExpiry: '2026-05-20', status: 'available', rating: 4.8, totalTrips: 1250, hireDate: '2022-03-15', vehicleId: '1', vehiclePlate: '粤B12345', vehicleType: '大巴', emergencyContact: { name: '李女士', phone: '13800138001', relation: '配偶' }, notes: '经验丰富，服务态度好' },
  { _id: '2', name: '张师傅', phone: '13900139002', email: 'zhang@example.com', licenseNumber: '440301198502023456', licenseType: 'C1', licenseExpiry: '2027-08-15', status: 'available', rating: 4.9, totalTrips: 890, hireDate: '2023-01-10', vehicleId: '2', vehiclePlate: '粤B67890', vehicleType: '商务车', emergencyContact: { name: '张女士', phone: '13800138002', relation: '配偶' }, notes: '商务车专家' },
  { _id: '3', name: '王师傅', phone: '13900139003', email: 'wang@example.com', licenseNumber: '440301199003035678', licenseType: 'A1', licenseExpiry: '2025-12-10', status: 'off_duty', rating: 4.7, totalTrips: 650, hireDate: '2023-06-20', vehicleId: null, vehiclePlate: null, vehicleType: null, emergencyContact: { name: '王女士', phone: '13800138003', relation: '母亲' }, notes: '休假中' }
];

// 获取所有司机
router.get('/', auth, async (req, res) => {
  try {
    const { status } = req.query;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      let result = [...memoryDrivers];
      if (status) result = result.filter(d => d.status === status);
      const stats = {
        total: memoryDrivers.length,
        available: memoryDrivers.filter(d => d.status === 'available').length,
        on_duty: memoryDrivers.filter(d => d.status === 'on_duty').length,
        off_duty: memoryDrivers.filter(d => d.status === 'off_duty').length
      };
      return res.json({ success: true, data: result, stats, total: result.length });
    }
    
    const Driver = require('../models/Driver');
    const filter = {};
    if (status) filter.status = status;
    
    const data = await Driver.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取司机列表失败' });
  }
});

// 获取司机评分排行
router.get('/stats/top-rated', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const top = [...memoryDrivers].sort((a, b) => b.rating - a.rating).slice(0, 10);
      return res.json({ success: true, data: top });
    }
    
    const Driver = require('../models/Driver');
    const data = await Driver.find().sort({ rating: -1 }).limit(10);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取排行失败' });
  }
});

// 获取单个司机
router.get('/:id', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const driver = memoryDrivers.find(d => d._id === req.params.id);
      if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
      return res.json({ success: true, data: driver });
    }
    
    const Driver = require('../models/Driver');
    const driver = await Driver.findById(req.params.id);
    if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
    res.json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取司机详情失败' });
  }
});

// 创建司机
router.post('/', auth, checkRole('admin', 'operator'), validate({
  name: { required: true, label: '姓名' },
  phone: { required: true, label: '手机号', pattern: /^1[3-9]\\d{9}$/ },
  licenseNumber: { required: true, label: '驾驶证号' },
  licenseType: { required: true, label: '驾照类型', enum: ['A1', 'A2', 'A3', 'B1', 'B2', 'C1'] }
}), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const newDriver = { _id: String(generateId()), ...req.body, status: 'available', rating: 5, totalTrips: 0, hireDate: new Date().toISOString().split('T')[0] };
      memoryDrivers.push(newDriver);
      return res.status(201).json({ success: true, message: '司机创建成功', data: newDriver });
    }
    
    const Driver = require('../models/Driver');
    const driver = new Driver(req.body);
    await driver.save();
    res.status(201).json({ success: true, message: '司机创建成功', data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建司机失败', error: error.message });
  }
});

// 更新司机
router.put('/:id', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryDrivers.findIndex(d => d._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '司机不存在' });
      memoryDrivers[index] = { ...memoryDrivers[index], ...req.body };
      return res.json({ success: true, message: '司机信息更新成功', data: memoryDrivers[index] });
    }
    
    const Driver = require('../models/Driver');
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
    res.json({ success: true, message: '司机信息更新成功', data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新司机失败', error: error.message });
  }
});

// 更新工作状态
router.post('/:id/status', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    const { status, reason } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryDrivers.findIndex(d => d._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '司机不存在' });
      memoryDrivers[index].status = status;
      if (reason) memoryDrivers[index].notes = memoryDrivers[index].notes + ' | ' + reason;
      return res.json({ success: true, message: '工作状态更新成功', data: memoryDrivers[index] });
    }
    
    const Driver = require('../models/Driver');
    const driver = await Driver.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
    res.json({ success: true, message: '工作状态更新成功', data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新状态失败' });
  }
});

// 分配车辆
router.post('/:id/assign-vehicle', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    const { vehicleId, plateNumber, type } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryDrivers.findIndex(d => d._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '司机不存在' });
      memoryDrivers[index].vehicleId = vehicleId;
      memoryDrivers[index].vehiclePlate = plateNumber;
      memoryDrivers[index].vehicleType = type;
      return res.json({ success: true, message: '车辆分配成功', data: memoryDrivers[index] });
    }
    
    const Driver = require('../models/Driver');
    const driver = await Driver.findByIdAndUpdate(req.params.id, { vehicleId }, { new: true });
    if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
    res.json({ success: true, message: '车辆分配成功', data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: '分配车辆失败' });
  }
});

// 删除司机
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryDrivers.findIndex(d => d._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '司机不存在' });
      memoryDrivers.splice(index, 1);
      return res.json({ success: true, message: '司机删除成功' });
    }
    
    const Driver = require('../models/Driver');
    const driver = await Driver.findByIdAndDelete(req.params.id);
    if (!driver) return res.status(404).json({ success: false, message: '司机不存在' });
    res.json({ success: true, message: '司机删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除司机失败' });
  }
});

module.exports = router;
