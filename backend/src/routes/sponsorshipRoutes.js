import { Router } from 'express'
import { createSponsorship } from '../controllers/sponsorshipController.js'
import { authorize, protect } from '../middleware/auth.js'
import { ROLES } from '../constants/roles.js'

const router = Router()

router.post('/', protect, authorize(ROLES.CUSTOMER), createSponsorship)

export default router

