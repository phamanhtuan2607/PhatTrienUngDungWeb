import { Router } from 'express'
import { createAssignment, gradeSubmission, listForCourse, listSubmissions, myAssignments, submitAssignment } from '../controllers/assignmentController.js'
import { allowRoles, protect } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()
router.use(protect)
router.get('/mine', allowRoles('student'), myAssignments)
router.get('/course/:courseId', listForCourse)
router.post('/course/:courseId', allowRoles('teacher', 'admin'), createAssignment)
router.post('/:assignmentId/submissions', allowRoles('student'), upload.single('file'), submitAssignment)
router.get('/:assignmentId/submissions', allowRoles('teacher', 'admin'), listSubmissions)
router.patch('/submissions/:submissionId/grade', allowRoles('teacher', 'admin'), gradeSubmission)
export default router