import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from './errorHandler.js'

export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null
  if (!token) throw createError('Vui lòng đăng nhập để tiếp tục.', 401)

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(payload.id)
    if (!user || !user.active) throw createError('Tài khoản không tồn tại hoặc đã bị khóa.', 401)
    req.user = user
    next()
  } catch (error) {
    if (error.statusCode) throw error
    throw createError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401)
  }
})

export function allowRoles(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) return next(createError('Bạn không có quyền thực hiện thao tác này.', 403))
    next()
  }
}