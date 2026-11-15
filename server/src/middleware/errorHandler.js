export function notFound(req, _res, next) {
  const error = new Error(`Không tìm thấy API: ${req.method} ${req.originalUrl}`)
  error.statusCode = 404
  next(error)
}

export function errorHandler(error, _req, res, _next) {
  let status = error.statusCode || 500
  let message = error.message || 'Đã xảy ra lỗi hệ thống.'

  if (error.name === 'ValidationError') {
    status = 400
    message = Object.values(error.errors).map((item) => item.message).join(', ')
  } else if (error.code === 11000) {
    status = 409
    message = 'Dữ liệu đã tồn tại.'
  } else if (error.name === 'CastError') {
    status = 400
    message = 'Định danh không hợp lệ.'
  }

  res.status(status).json({ message, ...(process.env.NODE_ENV === 'development' && { stack: error.stack }) })
}

export function createError(message, statusCode = 400) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}