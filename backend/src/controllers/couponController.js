import { Coupon } from '../models/Coupon.js'

export async function listCoupons(req, res) {
  const now = new Date()
  const coupons = await Coupon.find({
    active: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gte: now } }],
  }).sort({ createdAt: -1 })
  return res.status(200).json({ coupons })
}

export async function createCoupon(req, res) {
  const { code, discountPercent, expiresAt } = req.body
  const coupon = await Coupon.create({
    code,
    discountPercent,
    expiresAt: expiresAt || null,
  })
  return res.status(201).json({ message: 'Coupon created', coupon })
}

