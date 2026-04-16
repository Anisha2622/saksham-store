import { Router } from 'express'
import { approveProduct } from '../controllers/productController.js'
import {
  getAnalytics,
  getPendingProducts,
  getPendingVendors,
  getRecentOrders,
  updateVendorApproval,
} from '../controllers/adminController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.use(protect, authorize(ROLES.ADMIN))

router.get('/analytics', getAnalytics)
router.get('/orders/recent', getRecentOrders)
router.get('/vendors/pending', getPendingVendors)
router.patch('/vendors/:id/approval', updateVendorApproval)
router.get('/products/pending', getPendingProducts)
router.patch('/products/:id/approval', approveProduct)

export default router
