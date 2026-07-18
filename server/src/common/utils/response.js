
export const sendSuccess = (res, statusCode, message, data = null, meta = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta
    },
    errors: null
  });
};

export const sendError = (res, statusCode, message, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    meta: {
      timestamp: new Date().toISOString()
    },
    errors
  });
};

export const sendPaginated = (res, message, data, page, limit, totalRecords) => {
  const totalPages = Math.ceil(totalRecords / limit);

  return sendSuccess(res, 200, message, data, {
    pagination: {
      page: Number(page),
      limit: Number(limit),
      totalRecords: Number(totalRecords),
      totalPages
    }
  });
};
