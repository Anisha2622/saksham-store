import { Router } from 'express'
import { addToCart, getCart, removeFromCart, updateCartItem } from '../controllers/cartController.js'
import { protect, authorize } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.use(protect, authorize(ROLES.CUSTOMER))
router.get('/', getCart)
router.post('/items', addToCart)
router.patch('/items', updateCartItem)
router.delete('/items/:productId', removeFromCart)

export default router
