/**
 * Pembantu format respons JSON standar API StokKu:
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
