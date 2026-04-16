import { Router } from 'express'
import { getVendorOrders, sendVendorRequest } from '../controllers/vendorController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.post('/request', protect, authorize(ROLES.VENDOR), sendVendorRequest)
router.get('/orders', protect, authorize(ROLES.VENDOR), getVendorOrders)

export default router

