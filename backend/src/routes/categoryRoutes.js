import { Router } from 'express'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/categoryController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.get('/', listCategories)
router.post('/', protect, authorize(ROLES.ADMIN), createCategory)
router.patch('/:id', protect, authorize(ROLES.ADMIN), updateCategory)
router.delete('/:id', protect, authorize(ROLES.ADMIN), deleteCategory)

export default router

