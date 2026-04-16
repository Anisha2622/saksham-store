import { Router } from 'express'
import {
  approveProduct,
  createProduct,
  deleteProduct,
  getProductById,
  getMyProducts,
  getProducts,
  getRecommendedProducts,
  updateProduct,
} from '../controllers/productController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.get('/', getProducts)
router.get('/recommended', protect, getRecommendedProducts)
router.get('/recommendations', protect, getRecommendedProducts)
router.get('/mine/list', protect, authorize(ROLES.VENDOR, ROLES.ADMIN), getMyProducts)
router.get('/:id', getProductById)
router.post('/', protect, authorize(ROLES.VENDOR, ROLES.ADMIN), createProduct)
router.patch('/:id', protect, authorize(ROLES.VENDOR, ROLES.ADMIN), updateProduct)
router.delete('/:id', protect, authorize(ROLES.VENDOR, ROLES.ADMIN), deleteProduct)
router.patch('/:id/approval', protect, authorize(ROLES.ADMIN), approveProduct)

export default router
