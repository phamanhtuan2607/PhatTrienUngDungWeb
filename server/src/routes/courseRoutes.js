import { Router } from 'express'
import { addLesson, courseStudents, createCourse, deleteCourse, deleteLesson, getCategories, getCourse, listCourses, optionalUser, updateCourse, updateLesson } from '../controllers/courseController.js'
import { allowRoles, protect } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()
router.get('/catalog/categories', getCategories)
router.get('/', optionalUser, listCourses)
router.post('/', protect, allowRoles('teacher', 'admin'), createCourse)
router.get('/:courseId/students', protect, allowRoles('teacher', 'admin'), courseStudents)
router.post('/:courseId/lessons', protect, allowRoles('teacher', 'admin'), upload.single('file'), addLesson)
router.patch('/:courseId/lessons/:lessonId', protect, allowRoles('teacher', 'admin'), upload.single('file'), updateLesson)
router.delete('/:courseId/lessons/:lessonId', protect, allowRoles('teacher', 'admin'), deleteLesson)
router.get('/:courseId', optionalUser, getCourse)
router.patch('/:courseId', protect, allowRoles('teacher', 'admin'), updateCourse)
router.delete('/:courseId', protect, allowRoles('teacher', 'admin'), deleteCourse)
export default router