import Razorpay from 'razorpay'
import { Cart } from '../models/Cart.js'
import { Coupon } from '../models/Coupon.js'
import { Order } from '../models/Order.js'

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) return null
  return new Razorpay({ key_id: keyId, key_secret: keySecret })
}

export async function createCheckoutOrder(req, res) {
  const paymentMethod = ['COD', 'UPI', 'CARD'].includes(req.body.paymentMethod)
    ? req.body.paymentMethod
    : 'COD'

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product')
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ message: 'Cart is empty' })
  }

  const items = cart.items.map((item) => ({
    product: item.product._id,
    quantity: item.quantity,
    priceAtPurchase: item.product.price,
  }))

  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.priceAtPurchase, 0)
  let discountAmount = 0
  let appliedCouponCode = null
  if (req.body.couponCode) {
    const coupon = await Coupon.findOne({ code: String(req.body.couponCode).toUpperCase(), active: true })
    const validExpiry = !coupon?.expiresAt || coupon.expiresAt >= new Date()
    if (coupon && validExpiry) {
      discountAmount = (totalAmount * coupon.discountPercent) / 100
      appliedCouponCode = coupon.code
    }
  }
  const finalAmount = Math.max(0, totalAmount - discountAmount)

  const orderRecord = await Order.create({
    customer: req.user._id,
    items,
    totalAmount,
    discountAmount,
    finalAmount,
    couponCode: appliedCouponCode,
    paymentMethod,
    paymentStatus: 'created',
    orderStatus: 'placed',
    shippingAddress: req.body.shippingAddress || '',
  })

  let razorpayOrder = null
  if (paymentMethod !== 'COD') {
    const razorpay = getRazorpayClient()
    if (!razorpay) {
      return res.status(400).json({
        message: 'Online payments are not configured. Please use COD or set Razorpay keys.',
      })
    }

    razorpayOrder = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100),
      currency: 'INR',
      receipt: `saksham_${orderRecord._id}`,
    })
  }

  return res.status(201).json({
    message: 'Checkout order created',
    order: orderRecord,
    razorpayOrder,
  })
}

export async function getMyOrders(req, res) {
  const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 })
  return res.status(200).json({ orders })
}
