const moment = require('moment');

module.exports = {
  // Date formatting
  formatDate: (date, format) => {
    return moment(date).format(format || 'YYYY-MM-DD HH:mm:ss');
  },

  // Check if value equals another value
  eq: (v1, v2) => v1 === v2,

  // Check if value not equals another value
  ne: (v1, v2) => v1 !== v2,

  // Greater than
  gt: (v1, v2) => v1 > v2,

  // Less than
  lt: (v1, v2) => v1 < v2,

  // Greater than or equal
  gte: (v1, v2) => v1 >= v2,

  // Less than or equal
  lte: (v1, v2) => v1 <= v2,

  // And
  and: (...args) => {
    const params = args.slice(0, -1);
    return params.every(Boolean);
  },

  // Or
  or: (...args) => {
    const params = args.slice(0, -1);
    return params.some(Boolean);
  },

  // Not
  not: (value) => !value,

  // Ternary
  ternary: (condition, value1, value2) => condition ? value1 : value2,

  // Format currency
  formatCurrency: (value, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(value);
  },

  // Format number
  formatNumber: (value, decimals = 0) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  },

  // Increment index
  inc: (value) => parseInt(value) + 1,

  // JSON stringify
  json: (obj) => JSON.stringify(obj),

  // Limit string length
  truncate: (str, len) => {
    if (str.length > len) {
      return str.substring(0, len) + '...';
    }
    return str;
  },

  // Check if array includes value
  includes: (array, value) => array.includes(value),

  // Join array elements
  join: (array, separator) => array.join(separator),

  // Get array length
  len: (array) => array.length,
};
