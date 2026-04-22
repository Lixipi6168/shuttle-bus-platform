const express = require('express');
const router = express.Router();
const { auth, checkRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getPagination, generateId } = require('../utils/helpers');

// 内存回退数据
const memoryBookings = [
  {
    _id: '1', type: 'commute', companyId: '1', routeId: '1',
    bookingDate: '2024-05-01', passengerCount: 45,
    passengerList: [
      { name: '张三', phone: '13800138001', employeeId: 'T001' },
      { name: '李四', phone: '13800138002', employeeId: 'T002' }
    ],
    vehicleId: '1', driverId: '1',
    status: 'confirmed',
    scheduledPickupTime: '08:00', actualPickupTime: '08:02',
    scheduledArrivalTime: '08:45', actualArrivalTime: '08:43',
    price: 500,
    rating: 5, feedback: '司机准时，车况很好',
    createdAt: new Date('2024-04-25T10:00:00Z')
  }
];

// 获取所有预订
router.get('/', auth, async (req, res) => {
  try {
    const { companyId, status, type, date } = req.query;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      let result = [...memoryBookings];
      if (companyId) result = result.filter(b => b.companyId === companyId);
      if (status) result = result.filter(b => b.status === status);
      if (type) result = result.filter(b => b.type === type);
      if (date) result = result.filter(b => b.bookingDate === date);
      return res.json({ success: true, data: result, total: result.length });
    }
    
    const Booking = require('../models/Booking');
    const filter = {};
    if (companyId) filter.companyId = companyId;
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (date) filter.date = date;
    
    const data = await Booking.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取预订列表失败' });
  }
});

// 获取今日统计
router.get('/stats/today', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const todayList = memoryBookings.filter(b => b.bookingDate === today);
      const stats = {
        total: todayList.length,
        pending: todayList.filter(b => b.status === 'pending').length,
        confirmed: todayList.filter(b => b.status === 'confirmed').length,
        inProgress: todayList.filter(b => b.status === 'in_progress').length,
        completed: todayList.filter(b => b.status === 'completed').length,
        totalPassengers: todayList.reduce((sum, b) => sum + b.passengerCount, 0)
      };
      return res.json({ success: true, data: stats });
    }
    
    const Booking = require('../models/Booking');
    const stats = {
      total: await Booking.countDocuments({ date: today }),
      pending: await Booking.countDocuments({ date: today, status: 'pending' }),
      confirmed: await Booking.countDocuments({ date: today, status: 'confirmed' }),
      completed: await Booking.countDocuments({ date: today, status: 'completed' })
    };
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计失败' });
  }
});

// 获取单个预订
router.get('/:id', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const booking = memoryBookings.find(b => b._id === req.params.id);
      if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
      return res.json({ success: true, data: booking });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取预订详情失败' });
  }
});

// 创建预订
router.post('/', auth, validate({
  companyId: { required: true, label: '企业' },
  routeId: { required: true, label: '线路' },
  passengerName: { required: true, label: '乘客姓名' },
  passengerPhone: { required: true, label: '乘客手机' },
  date: { required: true, label: '乘车日期' }
}), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const newBooking = { _id: String(generateId()), ...req.body, status: 'pending', createdAt: new Date() };
      memoryBookings.push(newBooking);
      return res.status(201).json({ success: true, message: '预订创建成功', data: newBooking });
    }
    
    const Booking = require('../models/Booking');
    const booking = new Booking(req.body);
    await booking.save();
    res.status(201).json({ success: true, message: '预订创建成功', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建预订失败', error: error.message });
  }
});

// 更新预订
router.put('/:id', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index] = { ...memoryBookings[index], ...req.body };
      return res.json({ success: true, message: '预订更新成功', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '预订更新成功', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新预订失败', error: error.message });
  }
});

// 分配车辆和司机
router.post('/:id/assign', auth, checkRole('admin', 'operator'), async (req, res) => {
  try {
    const { vehicleId, driverId } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index].vehicleId = vehicleId;
      memoryBookings[index].driverId = driverId;
      memoryBookings[index].status = 'confirmed';
      return res.json({ success: true, message: '分配成功', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, { vehicleId, driverId, status: 'confirmed' }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '分配成功', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '分配失败' });
  }
});

// 开始行程
router.post('/:id/start', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index].status = 'in_progress';
      memoryBookings[index].actualPickupTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      return res.json({ success: true, message: '行程开始', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, { status: 'in_progress' }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '行程开始', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

// 完成行程
router.post('/:id/complete', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index].status = 'completed';
      memoryBookings[index].actualArrivalTime = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      return res.json({ success: true, message: '行程完成', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, { status: 'completed' }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '行程完成', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

// 取消预订
router.post('/:id/cancel', auth, async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index].status = 'cancelled';
      return res.json({ success: true, message: '预订已取消', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '预订已取消', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '操作失败' });
  }
});

// 添加评价
router.post('/:id/rating', auth, validate({
  rating: { required: true, label: '评分', type: 'number', min: 1, max: 5 }
}), async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings[index].rating = rating;
      memoryBookings[index].feedback = feedback;
      return res.json({ success: true, message: '评价提交成功', data: memoryBookings[index] });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndUpdate(req.params.id, { rating, feedback }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '评价提交成功', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: '评价失败' });
  }
});

// 删除预订
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    if (global.USE_MEMORY || !global.mongoose?.connection?.readyState) {
      const index = memoryBookings.findIndex(b => b._id === req.params.id);
      if (index === -1) return res.status(404).json({ success: false, message: '预订不存在' });
      memoryBookings.splice(index, 1);
      return res.json({ success: true, message: '预订删除成功' });
    }
    
    const Booking = require('../models/Booking');
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: '预订不存在' });
    res.json({ success: true, message: '预订删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除失败' });
  }
});

module.exports = router;
