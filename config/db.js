const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`📦 MongoDB 已连接: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB 连接失败:', error.message);
    // 开发模式下降级为内存模式
    console.log('⚠️  降级为内存数据模式（数据不会持久化）');
    global.USE_MEMORY = true;
  }
};

module.exports = connectDB;
