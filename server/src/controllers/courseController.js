import mongoose from 'mongoose'
import Course from '../models/Course.js'
import Enrollment from '../models/Enrollment.js'
import Assignment from '../models/Assignment.js'
import Submission from '../models/Submission.js'
import Category from '../models/Category.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from '../middleware/errorHandler.js'

function requireOwner(course, user) {
  if (user.role !== 'admin' && String(course.teacher) !== String(user._id)) {
    throw createError('Bạn không có quyền quản lý lớp học này.', 403)
  }
}

export const listCourses = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.mine === 'true') {
    if (!req.user) throw createError('Vui lòng đăng nhập.', 401)
    filter.teacher = req.user._id
  } else {
    filter.status = 'open'
  }
  if (req.query.category) filter.category = req.query.category
  if (req.query.q) filter.$or = [
    { title: { $regex: req.query.q, $options: 'i' } },
    { code: { $regex: req.query.q, $options: 'i' } }
  ]

  const courses = await Course.find(filter).populate('teacher', 'name').populate('category', 'name').sort({ createdAt: -1 }).lean()
  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: courses.map((course) => course._id) }, status: 'active' } },
    { $group: { _id: '$course', count: { $sum: 1 } } }
  ])
  const countByCourse = new Map(counts.map((item) => [String(item._id), item.count]))
  res.json({ courses: courses.map((course) => ({ ...course, studentCount: countByCourse.get(String(course._id)) || 0 })) })
})

export const getCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId).populate('teacher', 'name email').populate('category', 'name')
  if (!course) throw createError('Không tìm thấy lớp học.', 404)

  let canViewContent = false
  if (req.user) {
    canViewContent = req.user.role === 'admin' || String(course.teacher._id) === String(req.user._id)
    if (!canViewContent && req.user.role === 'student') {
      canViewContent = Boolean(await Enrollment.exists({ course: course._id, student: req.user._id }))
    }
  }
  const result = course.toObject()
  if (!canViewContent) result.lessons = []
  res.json({ course: result, enrolled: req.user?.role === 'student' ? canViewContent : false })
})

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create({ ...req.body, teacher: req.user._id })
  res.status(201).json({ course })
})

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)

  for (const field of ['title', 'code', 'description', 'category', 'status', 'coverColor']) {
    if (req.body[field] !== undefined) course[field] = req.body[field]
  }
  await course.save()
  res.json({ course })
})

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)
  const assignments = await Assignment.find({ course: course._id }).select('_id')
  await Submission.deleteMany({ assignment: { $in: assignments.map((item) => item._id) } })
  await Assignment.deleteMany({ course: course._id })
  await Enrollment.deleteMany({ course: course._id })
  await course.deleteOne()
  res.json({ message: 'Đã xóa lớp học.' })
})

export const addLesson = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)
  const { title, type = 'reading', content = '' } = req.body
  if (!title) throw createError('Vui lòng nhập tên bài học.')
  const lesson = course.lessons.create({
    title, type, content,
    fileUrl: req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl || '',
    order: course.lessons.length
  })
  course.lessons.push(lesson)
  await course.save()
  res.status(201).json({ lesson })
})

export const updateLesson = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)
  const lesson = course.lessons.id(req.params.lessonId)
  if (!lesson) throw createError('Không tìm thấy bài học.', 404)
  for (const field of ['title', 'type', 'content', 'order', 'fileUrl']) {
    if (req.body[field] !== undefined) lesson[field] = req.body[field]
  }
  if (req.file) lesson.fileUrl = `/uploads/${req.file.filename}`
  await course.save()
  res.json({ lesson })
})

export const deleteLesson = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)
  const lesson = course.lessons.id(req.params.lessonId)
  if (!lesson) throw createError('Không tìm thấy bài học.', 404)
  lesson.deleteOne()
  await course.save()
  res.json({ message: 'Đã xóa bài học.' })
})

export const courseStudents = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  requireOwner(course, req.user)
  const enrollments = await Enrollment.find({ course: course._id }).populate('student', 'name email').sort({ createdAt: 1 })
  res.json({ students: enrollments })
})

export const getCategories = asyncHandler(async (_req, res) => {
  res.json({ categories: await Category.find().sort({ name: 1 }) })
})

export const optionalUser = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null
  if (token) {
    try {
      const { default: jwt } = await import('jsonwebtoken')
      const { id } = jwt.verify(token, process.env.JWT_SECRET)
      const { default: User } = await import('../models/User.js')
      const user = await User.findById(id)
      if (user?.active) req.user = user
    } catch {
      req.user = null
    }
  }
  next()
})

export function isValidObjectId(value) {
  return mongoose.isValidObjectId(value)
}