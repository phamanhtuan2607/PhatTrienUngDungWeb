import Assignment from '../models/Assignment.js'
import Course from '../models/Course.js'
import Enrollment from '../models/Enrollment.js'
import Submission from '../models/Submission.js'
import asyncHandler from '../utils/asyncHandler.js'
import { createError } from '../middleware/errorHandler.js'

async function ensureCourseAccess(courseId, user) {
  const course = await Course.findById(courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  if (user.role === 'admin' || String(course.teacher) === String(user._id)) return course
  if (user.role === 'student' && await Enrollment.exists({ course: course._id, student: user._id })) return course
  throw createError('Bạn chưa có quyền truy cập lớp học này.', 403)
}

export const listForCourse = asyncHandler(async (req, res) => {
  await ensureCourseAccess(req.params.courseId, req.user)
  const assignments = await Assignment.find({ course: req.params.courseId }).sort({ dueDate: 1 }).lean()
  const submissions = await Submission.find({ assignment: { $in: assignments.map((item) => item._id) }, student: req.user._id }).lean()
  const byAssignment = new Map(submissions.map((item) => [String(item.assignment), item]))
  res.json({ assignments: assignments.map((item) => ({ ...item, submission: byAssignment.get(String(item._id)) || null })) })
})

export const myAssignments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id }).select('course')
  const assignments = await Assignment.find({ course: { $in: enrollments.map((item) => item.course) } })
    .populate('course', 'title code').sort({ dueDate: 1 }).lean()
  const submissions = await Submission.find({ student: req.user._id, assignment: { $in: assignments.map((item) => item._id) } }).lean()
  const byAssignment = new Map(submissions.map((item) => [String(item.assignment), item]))
  res.json({ assignments: assignments.map((item) => ({ ...item, submission: byAssignment.get(String(item._id)) || null })) })
})

export const createAssignment = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
  if (!course) throw createError('Không tìm thấy lớp học.', 404)
  if (req.user.role !== 'admin' && String(course.teacher) !== String(req.user._id)) throw createError('Bạn không có quyền tạo bài tập cho lớp này.', 403)
  const assignment = await Assignment.create({ ...req.body, course: course._id, teacher: course.teacher })
  res.status(201).json({ assignment })
})

export const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId)
  if (!assignment) throw createError('Không tìm thấy bài tập.', 404)
  if (!await Enrollment.exists({ course: assignment.course, student: req.user._id })) throw createError('Bạn chưa ghi danh lớp học này.', 403)
  const text = req.body.text?.trim() || ''
  if (!text && !req.file) throw createError('Hãy nhập nội dung hoặc đính kèm tệp bài làm.')
  const submission = await Submission.findOneAndUpdate(
    { assignment: assignment._id, student: req.user._id },
    { $set: { text, fileUrl: req.file ? `/uploads/${req.file.filename}` : '', originalFileName: req.file?.originalname || '', submittedAt: new Date(), score: null, feedback: '', gradedAt: null } },
    { new: true, upsert: true, runValidators: true }
  )
  res.status(201).json({ submission })
})

export const listSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId)
  if (!assignment) throw createError('Không tìm thấy bài tập.', 404)
  if (req.user.role !== 'admin' && String(assignment.teacher) !== String(req.user._id)) throw createError('Bạn không có quyền xem bài nộp này.', 403)
  const submissions = await Submission.find({ assignment: assignment._id }).populate('student', 'name email').sort({ submittedAt: 1 })
  res.json({ submissions })
})

export const gradeSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.submissionId).populate('assignment')
  if (!submission) throw createError('Không tìm thấy bài nộp.', 404)
  if (req.user.role !== 'admin' && String(submission.assignment.teacher) !== String(req.user._id)) throw createError('Bạn không có quyền chấm bài này.', 403)
  const score = Number(req.body.score)
  if (!Number.isFinite(score) || score < 0 || score > submission.assignment.maxScore) throw createError(`Điểm phải nằm trong khoảng 0 đến ${submission.assignment.maxScore}.`)
  submission.score = score
  submission.feedback = req.body.feedback || ''
  submission.gradedAt = new Date()
  await submission.save()
  res.json({ submission })
})