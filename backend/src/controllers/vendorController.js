import { ROLES } from '../constants/roles.js'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'

export async function sendVendorRequest(req, res) {
  if (req.user.role !== ROLES.VENDOR) {
    return res.status(400).json({ message: 'Only vendor accounts can request approval' })
  }

  req.user.vendorApprovalStatus = 'pending'
  if (req.body.shopName) req.user.shopName = req.body.shopName
  await req.user.save()

  return res.status(200).json({
    message: 'Vendor approval request submitted',
    user: {
      id: req.user._id,
      role: req.user.role,
      vendorApprovalStatus: req.user.vendorApprovalStatus,
      shopName: req.user.shopName,
    },
  })
}

export async function getVendorOrders(req, res) {
  const vendorProducts = await Product.find({ vendor: req.user._id }).select('_id')
  const productIds = vendorProducts.map((p) => p._id)

  if (productIds.length === 0) {
    return res.status(200).json({ orders: [] })
  }

  const orders = await Order.find({ 'items.product': { $in: productIds } })
    .populate('customer', 'name email')
    .sort({ createdAt: -1 })

  return res.status(200).json({ orders })
}

