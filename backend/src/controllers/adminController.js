import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { Order } from '../models/Order.js'
import { ROLES } from '../constants/roles.js'

export async function getPendingVendors(req, res) {
  const vendors = await User.find({
    role: ROLES.VENDOR,
    vendorApprovalStatus: 'pending',
  }).select('-password')

  return res.status(200).json({ vendors })
}

export async function updateVendorApproval(req, res) {
  const { status } = req.body
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" })
  }

  const vendor = await User.findOne({
    _id: req.params.id,
    role: ROLES.VENDOR,
  })

  if (!vendor) {
    return res.status(404).json({ message: 'Vendor not found' })
  }

  vendor.vendorApprovalStatus = status
  await vendor.save()

  return res.status(200).json({ message: `Vendor ${status}`, vendor })
}

export async function getPendingProducts(req, res) {
  const products = await Product.find({ isApproved: false })
    .populate('vendor', 'name email')
    .sort({ createdAt: -1 })

  return res.status(200).json({ products })
}

export async function getAnalytics(req, res) {
  const [totalUsers, totalVendors, totalProducts, totalOrders, revenueResult] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: ROLES.VENDOR }),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { paymentStatus: { $in: ['paid', 'created'] } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
  ])

  const totalRevenue = revenueResult?.[0]?.totalRevenue || 0

  return res.status(200).json({
    analytics: {
      totalUsers,
      totalVendors,
      totalProducts,
      totalOrders,
      totalRevenue,
    },
  })
}

export async function getRecentOrders(req, res) {
  const orders = await Order.find()
    .select('customer totalAmount paymentStatus orderStatus createdAt')
    .populate('customer', 'name email')
    .sort({ createdAt: -1 })
    .limit(10)

  return res.status(200).json({ orders })
}
