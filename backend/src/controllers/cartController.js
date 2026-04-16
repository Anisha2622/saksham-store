import { Cart } from '../models/Cart.js'
import { Product } from '../models/Product.js'

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId })
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] })
  }
  return cart
}

export async function getCart(req, res) {
  const cart = await getOrCreateCart(req.user._id)
  await cart.populate('items.product')
  return res.status(200).json({ cart })
}

export async function addToCart(req, res) {
  const { productId, quantity = 1 } = req.body
  const product = await Product.findById(productId)
  if (!product || !product.isApproved) {
    return res.status(404).json({ message: 'Product not available' })
  }

  const cart = await getOrCreateCart(req.user._id)
  const existingItem = cart.items.find((item) => item.product.toString() === productId)

  if (existingItem) {
    existingItem.quantity += quantity
  } else {
    cart.items.push({ product: productId, quantity })
  }

  await cart.save()
  await cart.populate('items.product')
  return res.status(200).json({ message: 'Item added to cart', cart })
}

export async function updateCartItem(req, res) {
  const { productId, quantity } = req.body
  const cart = await getOrCreateCart(req.user._id)
  const item = cart.items.find((cartItem) => cartItem.product.toString() === productId)

  if (!item) return res.status(404).json({ message: 'Item not found in cart' })

  if (quantity <= 0) {
    cart.items = cart.items.filter((cartItem) => cartItem.product.toString() !== productId)
  } else {
    item.quantity = quantity
  }

  await cart.save()
  await cart.populate('items.product')
  return res.status(200).json({ message: 'Cart updated', cart })
}

export async function removeFromCart(req, res) {
  const { productId } = req.params
  const cart = await getOrCreateCart(req.user._id)
  cart.items = cart.items.filter((item) => item.product.toString() !== productId)
  await cart.save()
  await cart.populate('items.product')
  return res.status(200).json({ message: 'Item removed from cart', cart })
}
