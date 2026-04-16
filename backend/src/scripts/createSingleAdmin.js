import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { ROLES } from '../constants/roles.js'
import { getSingleAdminAccount } from '../config/adminAccount.js'

dotenv.config()

async function createSingleAdmin() {
  try {
    await connectDB()
    console.log('Connected to DB')

    const singleAdmin = getSingleAdminAccount()

    // Sync the single admin account from backend config.
    const existingAdmin = await User.findOne({ email: singleAdmin.email }).select('+password')
    if (existingAdmin) {
      existingAdmin.name = singleAdmin.name
      existingAdmin.password = singleAdmin.password
      existingAdmin.role = ROLES.ADMIN
      existingAdmin.userType = 'individual'
      existingAdmin.vendorApprovalStatus = 'approved'
      await existingAdmin.save()

      console.log(`Single admin synced: ${singleAdmin.email}`)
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

    console.log('Single admin created successfully')
    console.log(`Admin email: ${singleAdmin.email}`)
    console.log('Login at: http://localhost:5173/login')
    console.log('Admin dashboard: /admin/dashboard')
  } catch (error) {
    console.error('Error creating admin:', error.message)
  } finally {
    await mongoose.disconnect()
    console.log('Disconnected from DB')
  }
}

createSingleAdmin()