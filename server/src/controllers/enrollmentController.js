import Course from '../models/Course.js'
import Enrollment from '../models/Enrollment.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from '../middleware/errorHandler.js'

export const enroll = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course || course.status !== 'open') throw createError('Lớp học không tồn tại hoặc đã đóng đăng ký.', 404)
  if (String(course.teacher) === String(req.user._id)) throw createError('Giảng viên không thể tự ghi danh vào lớp của mình.')
  const enrollment = await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: course._id },
    { $setOnInsert: { student: req.user._id, course: course._id } },
    { new: true, upsert: true, runValidators: true }
  )
  res.status(201).json({ enrollment })
})

export const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({ path: 'course', populate: { path: 'teacher', select: 'name' } })
    .sort({ createdAt: -1 })
  res.json({ enrollments })
})

export const updateProgress = asyncHandler(async (req, res) => {
  const { lessonId, completed } = req.body
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId })
  if (!enrollment) throw createError('Bạn chưa ghi danh lớp học này.', 403)
  const course = await Course.findById(req.params.courseId)
  if (!course?.lessons.id(lessonId)) throw createError('Không tìm thấy bài học.', 404)

  const exists = enrollment.completedLessons.some((id) => String(id) === String(lessonId))
  if (completed && !exists) enrollment.completedLessons.push(lessonId)
  if (!completed && exists) enrollment.completedLessons = enrollment.completedLessons.filter((id) => String(id) !== String(lessonId))
  enrollment.progress = course.lessons.length ? Math.round(enrollment.completedLessons.length / course.lessons.length * 100) : 0
  if (enrollment.progress === 100) enrollment.status = 'completed'
  else enrollment.status = 'active'
  await enrollment.save()
  res.json({ enrollment })
})