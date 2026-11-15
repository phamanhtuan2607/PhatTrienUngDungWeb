import { Router } from 'express'
import { createCategory, deleteCategory, listCategories, listUsers, updateCategory, updateUser } from '../controllers/adminController.js'
import { allowRoles, protect } from '../middleware/auth.js'

const router = Router()
router.use(protect, allowRoles('admin'))
router.get('/users', listUsers)
router.patch('/users/:userId', updateUser)
router.get('/categories', listCategories)
router.post('/categories', createCategory)
router.patch('/categories/:categoryId', updateCategory)
router.delete('/categories/:categoryId', deleteCategory)
export default router