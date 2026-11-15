import { Router } from 'express'
import { enroll, myEnrollments, updateProgress } from '../controllers/enrollmentController.js'
import { allowRoles, protect } from '../middleware/auth.js'

const router = Router()
router.use(protect)
router.get('/mine', allowRoles('student'), myEnrollments)
router.post('/:courseId', allowRoles('student'), enroll)
router.patch('/:courseId/progress', allowRoles('student'), updateProgress)
export default router