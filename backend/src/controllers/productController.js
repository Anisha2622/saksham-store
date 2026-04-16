import { Product } from '../models/Product.js'
import { ROLES } from '../constants/roles.js'

export async function createProduct(req, res) {
  if (req.user.role === ROLES.VENDOR && req.user.vendorApprovalStatus !== 'approved') {
    return res.status(403).json({ message: 'Vendor approval required before adding products' })
  }

  const payload = {
    ...req.body,
    vendor: req.user._id,
    isApproved: req.user.role === ROLES.ADMIN,
  }

  const product = await Product.create(payload)
  return res.status(201).json({ message: 'Product created', product })
}

export async function getProducts(req, res) {
  const { category, search, sortBy = 'createdAt', order = 'desc' } = req.query
  const query = { isApproved: true }

  if (category) query.category = category
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ]
  }

  const sortOrder = order === 'asc' ? 1 : -1
  const products = await Product.find(query).sort({ [sortBy]: sortOrder })

  return res.status(200).json({ products })
}

export async function getRecommendedProducts(req, res) {
  const disabilityType = req.user?.disabilityType?.trim()
  const query = { isApproved: true }

  if (disabilityType) {
    query.$or = [
      { disabilityTags: { $elemMatch: { $regex: disabilityType, $options: 'i' } } },
      { category: { $regex: disabilityType, $options: 'i' } },
      { description: { $regex: disabilityType, $options: 'i' } },
    ]
  }

  const products = await Product.find(query).sort({ createdAt: -1 }).limit(12)
  return res.status(200).json({ products })
}

export async function getMyProducts(req, res) {
  const query = req.user.role === ROLES.ADMIN ? {} : { vendor: req.user._id }
  const products = await Product.find(query).sort({ createdAt: -1 })
  return res.status(200).json({ products })
}

export async function getProductById(req, res) {
  const product = await Product.findById(req.params.id).populate('vendor', 'name email role')
  if (!product) return res.status(404).json({ message: 'Product not found' })
  return res.status(200).json({ product })
}

export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const isAdmin = req.user.role === ROLES.ADMIN
  const isOwnerVendor = req.user.role === ROLES.VENDOR && product.vendor.toString() === req.user.id
  if (!isAdmin && !isOwnerVendor) {
    return res.status(403).json({ message: 'Not authorized to update this product' })
  }

  Object.assign(product, req.body)
  if (isOwnerVendor) product.isApproved = false
  await product.save()

  return res.status(200).json({ message: 'Product updated', product })
}

export async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const isAdmin = req.user.role === ROLES.ADMIN
  const isOwnerVendor = req.user.role === ROLES.VENDOR && product.vendor.toString() === req.user.id
  if (!isAdmin && !isOwnerVendor) {
    return res.status(403).json({ message: 'Not authorized to delete this product' })
  }

  await product.deleteOne()
  return res.status(200).json({ message: 'Product deleted' })
}

export async function approveProduct(req, res) {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  product.isApproved = req.body.isApproved ?? true
  await product.save()
  return res.status(200).json({ message: 'Product approval updated', product })
}
