import { Router } from 'express'
import { createCheckoutOrder, getMyOrders } from '../controllers/checkoutController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.use(protect, authorize(ROLES.CUSTOMER))
router.post('/create-order', createCheckoutOrder)
router.get('/orders', getMyOrders)

export default router
