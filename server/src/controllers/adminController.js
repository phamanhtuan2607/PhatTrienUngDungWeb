import User from '../models/User.js'
import Category from '../models/Category.js'
import Course from '../models/Course.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from '../middleware/errorHandler.js'

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.role) filter.role = req.query.role
  if (req.query.q) filter.$or = [
    { name: { $regex: req.query.q, $options: 'i' } },
    { email: { $regex: req.query.q, $options: 'i' } }
  ]
  const users = await User.find(filter).select('name email role active createdAt').sort({ createdAt: -1 }).limit(200)
  res.json({ users })
})

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId)
  if (!user) throw createError('Không tìm thấy người dùng.', 404)
  if (String(user._id) === String(req.user._id) && req.body.active === false) throw createError('Bạn không thể khóa tài khoản hiện tại.')
  if (req.body.active !== undefined) user.active = Boolean(req.body.active)
  if (req.body.role && ['admin', 'teacher', 'student'].includes(req.body.role)) user.role = req.body.role
  await user.save()
  res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role, active: user.active } })
})

export const listCategories = asyncHandler(async (_req, res) => {
  res.json({ categories: await Category.find().sort({ name: 1 }) })
})

export const createCategory = asyncHandler(async (req, res) => {
  if (!req.body.name?.trim()) throw createError('Vui lòng nhập tên danh mục.')
  const category = await Category.create({ name: req.body.name, description: req.body.description || '' })
  res.status(201).json({ category })
})

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.categoryId, {
    name: req.body.name,
    description: req.body.description || ''
  }, { new: true, runValidators: true })
  if (!category) throw createError('Không tìm thấy danh mục.', 404)
  res.json({ category })
})

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.categoryId)
  if (!category) throw createError('Không tìm thấy danh mục.', 404)
  await Course.updateMany({ category: category._id }, { $set: { category: null } })
  await category.deleteOne()
  res.json({ message: 'Đã xóa danh mục.' })
})