/**
 * Standard JSON API Response helper matching SRS v1.1 contract:
 * { success, message, data, meta }
 */
const sendResponse = (res, statusCode, success, message, data = null, meta = null) => {
  return res.status(statusCode).json({
    success,
    message,
    data,
    meta
  });
};

module.exports = { sendResponse };
