import { Router } from 'express'
import { getUserProfile, updateUserProfile } from '../controllers/userController.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.get('/profile', protect, getUserProfile)
router.patch('/profile', protect, updateUserProfile)

export default router

