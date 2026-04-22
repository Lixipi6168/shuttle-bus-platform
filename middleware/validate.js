// 通用输入校验中间件
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];
    
    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];
      
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${rules.label || field}不能为空`);
        continue;
      }
      
      if (value !== undefined && value !== null) {
        if (rules.type === 'number' && isNaN(Number(value))) {
          errors.push(`${rules.label || field}必须是数字`);
        }
        if (rules.min !== undefined && Number(value) < rules.min) {
          errors.push(`${rules.label || field}不能小于${rules.min}`);
        }
        if (rules.max !== undefined && Number(value) > rules.max) {
          errors.push(`${rules.label || field}不能大于${rules.max}`);
        }
        if (rules.minLength && String(value).length < rules.minLength) {
          errors.push(`${rules.label || field}长度不能少于${rules.minLength}个字符`);
        }
        if (rules.maxLength && String(value).length > rules.maxLength) {
          errors.push(`${rules.label || field}长度不能超过${rules.maxLength}个字符`);
        }
        if (rules.pattern && !rules.pattern.test(String(value))) {
          errors.push(`${rules.label || field}格式不正确`);
        }
        if (rules.enum && !rules.enum.includes(value)) {
          errors.push(`${rules.label || field}必须是: ${rules.enum.join('、')}`);
        }
      }
    }
    
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join('; ') });
    }
    
    next();
  };
};

module.exports = validate;
