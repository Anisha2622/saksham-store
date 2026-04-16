import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { roleValues, ROLES } from '../constants/roles.js'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: roleValues, default: ROLES.CUSTOMER },
    userType: {
      type: String,
      enum: ['individual', 'family', 'ngo', 'disabled_individual'],
      default: 'individual',
    },
    disabilityType: { type: String, trim: true },
    shopName: { type: String, trim: true },
    vendorApprovalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true },
)

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 10)
  next()
})

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password)
}

export const User = mongoose.model('User', userSchema)
