import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from '../middleware/errorHandler.js'

function createSession(user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })
  return {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role }
  }
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student' } = req.body
  if (!name || !email || !password) throw createError('Vui lòng nhập họ tên, email và mật khẩu.')
  if (password.length < 8) throw createError('Mật khẩu cần có ít nhất 8 ký tự.')
  if (!['student', 'teacher'].includes(role)) throw createError('Vai trò đăng ký không hợp lệ.')

  const normalizedEmail = email.trim().toLowerCase()
  if (await User.exists({ email: normalizedEmail })) throw createError('Email này đã được sử dụng.', 409)
  const user = await User.create({ name, email: normalizedEmail, password: await bcrypt.hash(password, 12), role })
  res.status(201).json(createSession(user))
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) throw createError('Vui lòng nhập email và mật khẩu.')
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
  if (!user || !user.active || !(await bcrypt.compare(password, user.password))) {
    throw createError('Email hoặc mật khẩu không chính xác.', 401)
  }
  res.json(createSession(user))
})

export const currentUser = asyncHandler(async (req, res) => {
  res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role } })
})