const express = require('express');
const router = express.Router();

// 模拟旅游包车数据
let tours = [
  {
    id: 1,
    customerName: '王先生',
    customerPhone: '13800138001',
    customerType: 'personal', // personal: 个人, company: 企业
    companyName: null,
    
    // 行程信息
    tripType: 'one-way', // one-way: 单程, round-trip: 往返, multi-day: 多日
    startDate: '2024-05-01',
    endDate: '2024-05-01',
    
    // 路线信息
    startPoint: { name: '深圳福田', lat: 22.5431, lng: 114.0579, address: '福田区中心' },
    endPoint: { name: '惠州巽寮湾', lat: 22.7385, lng: 114.8497, address: '巽寮湾景区' },
    waypoints: [
      { name: '大梅沙', lat: 22.5952, lng: 114.3064 }
    ],
    
    // 车辆需求
    vehicleType: '大巴',
    vehicleCount: 1,
    passengerCount: 45,
    
    // 服务需求
    services: ['导游', '保险', '矿泉水'],
    specialRequirements: '需要配备经验丰富的导游',
    
    // 价格信息
    basePrice: 2800,
    extraServicesPrice: 500,
    totalPrice: 3300,
    
    // 订单状态
    status: 'confirmed', // pending: 待确认, confirmed: 已确认, paid: 已付款, completed: 已完成, cancelled: 已取消
    
    // 分配信息
    assignedVehicle: { id: 1, plateNumber: '粤B12345', driverName: '李师傅', driverPhone: '13900139001' },
    
    createdAt: '2024-04-15T10:30:00Z',
    updatedAt: '2024-04-15T14:20:00Z'
  },
  {
    id: 2,
    customerName: '张女士',
    customerPhone: '13800138002',
    customerType: 'company',
    companyName: '华为技术有限公司',
    
    tripType: 'round-trip',
    startDate: '2024-05-15',
    endDate: '2024-05-17',
    
    startPoint: { name: '深圳坂田', lat: 22.6553, lng: 114.0627, address: '华为基地' },
    endPoint: { name: '桂林阳朔', lat: 24.7785, lng: 110.4966, address: '阳朔西街' },
    waypoints: [],
    
    vehicleType: '豪华大巴',
    vehicleCount: 2,
    passengerCount: 80,
    
    services: ['导游', '保险', '矿泉水', '午餐', '酒店接送'],
    specialRequirements: '团建活动，需要车上配备音响设备',
    
    basePrice: 15000,
    extraServicesPrice: 3000,
    totalPrice: 18000,
    
    status: 'pending',
    assignedVehicle: null,
    
    createdAt: '2024-04-20T09:15:00Z',
    updatedAt: '2024-04-20T09:15:00Z'
  },
  {
    id: 3,
    customerName: '陈先生',
    customerPhone: '13800138003',
    customerType: 'personal',
    companyName: null,
    
    tripType: 'multi-day',
    startDate: '2024-06-01',
    endDate: '2024-06-05',
    
    startPoint: { name: '深圳宝安', lat: 22.5533, lng: 113.8831, address: '宝安中心' },
    endPoint: { name: '张家界', lat: 29.1171, lng: 110.4792, address: '张家界国家森林公园' },
    waypoints: [
      { name: '凤凰古城', lat: 27.9481, lng: 109.5996 }
    ],
    
    vehicleType: '商务车',
    vehicleCount: 1,
    passengerCount: 6,
    
    services: ['保险', '矿泉水'],
    specialRequirements: '希望司机熟悉山路',
    
    basePrice: 8000,
    extraServicesPrice: 200,
    totalPrice: 8200,
    
    status: 'paid',
    assignedVehicle: { id: 3, plateNumber: '粤B67890', driverName: '张师傅', driverPhone: '13900139002' },
    
    createdAt: '2024-04-25T16:45:00Z',
    updatedAt: '2024-04-26T10:30:00Z'
  }
];

// 获取所有旅游包车订单
router.get('/', (req, res) => {
  const { status, customerType, tripType, startDate } = req.query;
  let result = tours;
  
  if (status) {
    result = result.filter(t => t.status === status);
  }
  
  if (customerType) {
    result = result.filter(t => t.customerType === customerType);
  }
  
  if (tripType) {
    result = result.filter(t => t.tripType === tripType);
  }
  
  if (startDate) {
    result = result.filter(t => t.startDate === startDate);
  }
  
  // 统计信息
  const stats = {
    total: tours.length,
    pending: tours.filter(t => t.status === 'pending').length,
    confirmed: tours.filter(t => t.status === 'confirmed').length,
    paid: tours.filter(t => t.status === 'paid').length,
    completed: tours.filter(t => t.status === 'completed').length,
    totalRevenue: tours.filter(t => t.status !== 'cancelled').reduce((sum, t) => sum + t.totalPrice, 0)
  };
  
  res.json({
    success: true,
    data: result,
    stats,
    total: result.length
  });
});

// 获取单个订单
router.get('/:id', (req, res) => {
  const tour = tours.find(t => t.id === parseInt(req.params.id));
  if (!tour) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  res.json({ success: true, data: tour });
});

// 创建旅游包车订单
router.post('/', (req, res) => {
  const {
    customerName,
    customerPhone,
    customerType,
    companyName,
    tripType,
    startDate,
    endDate,
    startPoint,
    endPoint,
    waypoints,
    vehicleType,
    vehicleCount,
    passengerCount,
    services,
    specialRequirements,
    basePrice,
    extraServicesPrice
  } = req.body;
  
  const newTour = {
    id: tours.length + 1,
    customerName,
    customerPhone,
    customerType: customerType || 'personal',
    companyName: companyName || null,
    tripType: tripType || 'one-way',
    startDate,
    endDate,
    startPoint,
    endPoint,
    waypoints: waypoints || [],
    vehicleType,
    vehicleCount: vehicleCount || 1,
    passengerCount,
    services: services || [],
    specialRequirements: specialRequirements || '',
    basePrice,
    extraServicesPrice: extraServicesPrice || 0,
    totalPrice: basePrice + (extraServicesPrice || 0),
    status: 'pending',
    assignedVehicle: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  tours.push(newTour);
  
  res.status(201).json({
    success: true,
    message: '旅游包车订单创建成功',
    data: newTour
  });
});

// 更新订单
router.put('/:id', (req, res) => {
  const index = tours.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  tours[index] = { 
    ...tours[index], 
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  
  // 如果更新了价格，重新计算总价
  if (req.body.basePrice !== undefined || req.body.extraServicesPrice !== undefined) {
    tours[index].totalPrice = tours[index].basePrice + tours[index].extraServicesPrice;
  }
  
  res.json({
    success: true,
    message: '订单更新成功',
    data: tours[index]
  });
});

// 分配车辆和司机
router.post('/:id/assign', (req, res) => {
  const index = tours.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  const { vehicleId, plateNumber, driverName, driverPhone } = req.body;
  
  tours[index].assignedVehicle = {
    id: vehicleId,
    plateNumber,
    driverName,
    driverPhone
  };
  tours[index].status = 'confirmed';
  tours[index].updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '车辆和司机分配成功',
    data: tours[index]
  });
});

// 取消订单
router.post('/:id/cancel', (req, res) => {
  const index = tours.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  tours[index].status = 'cancelled';
  tours[index].updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: '订单已取消',
    data: tours[index]
  });
});

// 删除订单
router.delete('/:id', (req, res) => {
  const index = tours.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  
  tours.splice(index, 1);
  
  res.json({
    success: true,
    message: '订单删除成功'
  });
});

// 价格估算
router.post('/estimate', (req, res) => {
  const { tripType, vehicleType, vehicleCount, passengerCount, distance, services } = req.body;
  
  // 基础价格计算（简化版）
  const basePrices = {
    '轿车': 500,
    '商务车': 800,
    '中巴': 1500,
    '大巴': 2500,
    '豪华大巴': 3500
  };
  
  const distanceFactor = distance ? distance * 3 : 0; // 每公里3元
  const basePrice = (basePrices[vehicleType] || 1000) * vehicleCount + distanceFactor;
  
  // 服务费计算
  const servicePrices = {
    '导游': 300,
    '保险': 20,
    '矿泉水': 50,
    '午餐': 50,
    '酒店接送': 100
  };
  
  let extraServicesPrice = 0;
  if (services && services.length > 0) {
    extraServicesPrice = services.reduce((sum, service) => {
      return sum + (servicePrices[service] || 0) * passengerCount;
    }, 0);
  }
  
  // 往返和多日折扣
  let discount = 0;
  if (tripType === 'round-trip') discount = 0.1;
  if (tripType === 'multi-day') discount = 0.15;
  
  const totalPrice = Math.round((basePrice + extraServicesPrice) * (1 - discount));
  
  res.json({
    success: true,
    data: {
      basePrice,
      extraServicesPrice,
      discount: Math.round((basePrice + extraServicesPrice) * discount),
      totalPrice,
      breakdown: {
        vehicle: basePrice,
        services: extraServicesPrice
      }
    }
  });
});

module.exports = router;