import { Router } from 'express'
import { createCoupon, listCoupons } from '../controllers/couponController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.get('/', listCoupons)
router.post('/', protect, authorize(ROLES.ADMIN), createCoupon)

export default router

