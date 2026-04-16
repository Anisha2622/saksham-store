import { User } from '../models/User.js'
import { signToken } from '../utils/jwt.js'
import { ROLES } from '../constants/roles.js'
import { getSingleAdminAccount } from '../config/adminAccount.js'

export async function register(req, res) {
  const { name, email, password, role, userType, disabilityType, shopName } = req.body
  const normalizedEmail = email?.trim().toLowerCase()

  const existingUser = await User.findOne({ email: normalizedEmail })
  if (existingUser) {
    return res.status(409).json({ message: 'Email already in use' })
  }

  if (role === ROLES.ADMIN) {
    return res.status(403).json({ message: 'Admin registration is disabled' })
  }

  const selectedRole = role || ROLES.CUSTOMER
  const vendorApprovalStatus = selectedRole === ROLES.VENDOR ? 'pending' : 'approved'
  const normalizedUserType = userType || 'individual'

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: selectedRole,
    userType: normalizedUserType,
    disabilityType,
    shopName: selectedRole === ROLES.VENDOR ? shopName : undefined,
    vendorApprovalStatus,
  })

  const token = signToken({ id: user._id, role: user.role })

  return res.status(201).json({
    message: 'Registration successful',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      userType: user.userType,
      disabilityType: user.disabilityType,
      shopName: user.shopName,
      vendorApprovalStatus: user.vendorApprovalStatus,
    },
  })
}

export async function login(req, res) {
  const { email, password } = req.body
  const normalizedEmail = email?.trim().toLowerCase()
  const singleAdmin = getSingleAdminAccount()

  const user = await User.findOne({ email: normalizedEmail }).select('+password')
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  if (user.role === ROLES.ADMIN && user.email !== singleAdmin.email) {
    return res.status(403).json({ message: 'Only the primary admin account can sign in as admin' })
  }

  const isMatch = await user.comparePassword(password)
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const token = signToken({ id: user._id, role: user.role })

  return res.status(200).json({
    message: 'Login successful',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      userType: user.userType,
      disabilityType: user.disabilityType,
      shopName: user.shopName,
      vendorApprovalStatus: user.vendorApprovalStatus,
    },
  })
}

export async function getMe(req, res) {
  return res.status(200).json({
    user: req.user,
  })
}
