// 生成唯一ID
let counter = Date.now();
const generateId = () => {
  counter += 1;
  return counter;
};

// 分页参数处理
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// 格式化分页响应
const paginateResponse = (data, total, page, limit) => ({
  success: true,
  data,
  pagination: {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit)
  }
});

// 安全的JSON解析
const safeJsonParse = (str, defaultValue = null) => {
  try {
    return JSON.parse(str);
  } catch {
    return defaultValue;
  }
};

module.exports = { generateId, getPagination, paginateResponse, safeJsonParse };
