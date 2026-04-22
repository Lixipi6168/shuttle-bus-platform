# 企业通勤班车 & 旅游包车服务平台

## 项目简介
一个面向企业通勤班车和旅游包车服务的综合平台。

## 核心服务
1. **企业通勤班车** - 固定路线、固定时间的员工通勤服务
2. **旅游包车** - 灵活的旅游、团建、活动包车服务

## 技术栈
- **后端**: Node.js + Express + MongoDB
- **前端**: Vue.js 3 + Element Plus
- **实时通信**: Socket.io
- **地图服务**: 高德地图 API

## 项目结构
```
shuttle-bus-platform/
├── server.js              # 主服务器入口
├── config/                # 配置文件
├── models/                # 数据模型
├── routes/                # API路由
├── middleware/            # 中间件
├── utils/                 # 工具函数
├── client/                # 前端项目
│   ├── admin/            # 企业端管理后台
│   ├── driver/           # 司机端App
│   └── passenger/        # 乘客端小程序/H5
└── public/               # 静态资源
```

## 快速开始

### 安装依赖
```bash
npm install
```

### 配置环境变量
复制 `.env.example` 到 `.env` 并填写配置

### 启动开发服务器
```bash
npm run dev
```

### 访问地址
- 企业端管理后台: http://localhost:3000/admin
- API文档: http://localhost:3000/api/docs

## 功能模块

### 企业通勤班车
- [x] 企业管理
- [x] 线路管理
- [x] 车辆调度
- [x] 员工乘车
- [x] 实时追踪
- [x] 数据报表

### 旅游包车
- [x] 包车预约
- [x] 车型选择
- [x] 路线规划
- [x] 价格估算
- [x] 订单管理

## License
MIT