import { User } from '../models/User.js'
import { ROLES } from '../constants/roles.js'
import { getSingleAdminAccount } from '../config/adminAccount.js'

export async function seedDefaultAdmin() {
  const singleAdmin = getSingleAdminAccount()

  if (!singleAdmin.email || !singleAdmin.password) return

  const existing = await User.findOne({ email: singleAdmin.email }).select('+password')

  if (existing) {
    existing.name = singleAdmin.name
    existing.password = singleAdmin.password
    existing.role = ROLES.ADMIN
    existing.userType = 'individual'
    existing.vendorApprovalStatus = 'approved'
    await existing.save()

    // eslint-disable-next-line no-console
    console.log(`Primary admin synced: ${singleAdmin.email}`)
    return
  }

  await User.create({
    name: singleAdmin.name,
    email: singleAdmin.email,
    password: singleAdmin.password,
    role: ROLES.ADMIN,
    userType: 'individual',
    vendorApprovalStatus: 'approved',
  })

  // eslint-disable-next-line no-console
  console.log(`Primary admin created: ${singleAdmin.email}`)
}
