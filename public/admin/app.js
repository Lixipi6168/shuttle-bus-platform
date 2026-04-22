const { createApp, ref, computed, onMounted } = Vue;
const { ElMessage, ElMessageBox } = ElementPlus;

// 配置axios
axios.defaults.baseURL = 'http://localhost:3000/api';

const app = createApp({
  setup() {
    // 当前菜单
    const activeMenu = ref('dashboard');
    
    // 页面标题
    const pageTitle = computed(() => {
      const titles = {
        'dashboard': '数据概览',
        'companies': '企业列表',
        'routes': '线路管理',
        'bookings': '预订管理',
        'tours': '旅游包车订单',
        'tour-stats': '旅游数据统计',
        'vehicles': '车辆管理',
        'drivers': '司机管理',
        'settings': '系统设置'
      };
      return titles[activeMenu.value] || '数据概览';
    });
    
    // 统计数据
    const stats = ref({
      companies: 2,
      vehicles: 3,
      drivers: 3,
      revenue: 33000
    });
    
    // 今日统计
    const todayStats = ref({
      total: 5,
      confirmed: 3,
      inProgress: 1,
      completed: 1
    });
    
    // 旅游包车统计
    const tourStats = ref({
      total: 3,
      pending: 1,
      confirmed: 1,
      revenue: 29500
    });
    
    // 企业列表
    const companies = ref([]);
    
    // 旅游包车订单
    const tours = ref([]);
    const tourFilter = ref({
      status: ''
    });
    
    // 菜单选择
    const handleMenuSelect = (index) => {
      activeMenu.value = index;
      
      // 根据菜单加载对应数据
      if (index === 'companies') {
        fetchCompanies();
      } else if (index === 'tours') {
        fetchTours();
      }
    };
    
    // 用户命令
    const handleCommand = (command) => {
      if (command === 'logout') {
        ElMessageBox.confirm('确定要退出登录吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          ElMessage.success('退出成功');
          // 实际应该清除token并跳转到登录页
        });
      } else if (command === 'profile') {
        ElMessage.info('个人中心功能开发中');
      } else if (command === 'settings') {
        activeMenu.value = 'settings';
      }
    };
    
    // 获取企业列表
    const fetchCompanies = async () => {
      try {
        const response = await axios.get('/companies');
        if (response.data.success) {
          companies.value = response.data.data;
        }
      } catch (error) {
        console.error('获取企业列表失败:', error);
        // 使用模拟数据
        companies.value = [
          { id: 1, name: '腾讯科技', contact: '张经理', phone: '13800138000', employeeCount: 500, status: 'active' },
          { id: 2, name: '阿里巴巴', contact: '李主管', phone: '13900139000', employeeCount: 1000, status: 'active' }
        ];
      }
    };
    
    // 获取旅游包车订单
    const fetchTours = async () => {
      try {
        const params = {};
        if (tourFilter.value.status) {
          params.status = tourFilter.value.status;
        }
        const response = await axios.get('/tours', { params });
        if (response.data.success) {
          tours.value = response.data.data;
          // 更新统计
          if (response.data.stats) {
            tourStats.value = response.data.stats;
          }
        }
      } catch (error) {
        console.error('获取旅游包车订单失败:', error);
        // 使用模拟数据
        tours.value = [
          {
            id: 1,
            customerName: '王先生',
            customerPhone: '13800138001',
            startPoint: { name: '深圳福田' },
            endPoint: { name: '惠州巽寮湾' },
            startDate: '2024-05-01',
            vehicleType: '大巴',
            passengerCount: 45,
            totalPrice: 3300,
            status: 'confirmed'
          },
          {
            id: 2,
            customerName: '张女士',
            customerPhone: '13800138002',
            startPoint: { name: '深圳坂田' },
            endPoint: { name: '桂林阳朔' },
            startDate: '2024-05-15',
            vehicleType: '豪华大巴',
            passengerCount: 80,
            totalPrice: 18000,
            status: 'pending'
          },
          {
            id: 3,
            customerName: '陈先生',
            customerPhone: '13800138003',
            startPoint: { name: '深圳宝安' },
            endPoint: { name: '张家界' },
            startDate: '2024-06-01',
            vehicleType: '商务车',
            passengerCount: 6,
            totalPrice: 8200,
            status: 'paid'
          }
        ];
      }
    };
    
    // 获取状态类型
    const getTourStatusType = (status) => {
      const types = {
        'pending': 'warning',
        'confirmed': 'success',
        'paid': 'primary',
        'completed': 'info',
        'cancelled': 'danger'
      };
      return types[status] || 'info';
    };
    
    // 获取状态文本
    const getTourStatusText = (status) => {
      const texts = {
        'pending': '待确认',
        'confirmed': '已确认',
        'paid': '已付款',
        'completed': '已完成',
        'cancelled': '已取消'
      };
      return texts[status] || status;
    };
    
    // 显示添加企业对话框
    const showAddCompanyDialog = () => {
      ElMessage.info('添加企业功能开发中');
    };
    
    // 编辑企业
    const editCompany = (row) => {
      ElMessage.info(`编辑企业: ${row.name}`);
    };
    
    // 删除企业
    const deleteCompany = (row) => {
      ElMessageBox.confirm(`确定要删除企业 "${row.name}" 吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        ElMessage.success('删除成功');
        fetchCompanies();
      });
    };
    
    // 查看订单详情
    const viewTourDetail = (row) => {
      ElMessage.info(`查看订单详情: #${row.id}`);
    };
    
    // 确认订单
    const confirmTour = async (row) => {
      try {
        const response = await axios.post(`/tours/${row.id}/assign`, {
          vehicleId: 1,
          plateNumber: '粤B12345',
          driverName: '李师傅',
          driverPhone: '13900139001'
        });
        if (response.data.success) {
          ElMessage.success('订单确认成功');
          fetchTours();
        }
      } catch (error) {
        console.error('确认订单失败:', error);
        ElMessage.success('订单确认成功（模拟）');
        row.status = 'confirmed';
      }
    };
    
    // 初始化
    onMounted(() => {
      // 可以在这里加载初始数据
    });
    
    return {
      activeMenu,
      pageTitle,
      stats,
      todayStats,
      tourStats,
      companies,
      tours,
      tourFilter,
      handleMenuSelect,
      handleCommand,
      fetchCompanies,
      fetchTours,
      getTourStatusType,
      getTourStatusText,
      showAddCompanyDialog,
      editCompany,
      deleteCompany,
      viewTourDetail,
      confirmTour
    };
  }
});

// 使用Element Plus图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}

app.use(ElementPlus);
app.mount('#app');