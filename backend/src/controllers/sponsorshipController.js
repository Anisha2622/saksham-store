import { Product } from '../models/Product.js'
import { Sponsorship } from '../models/Sponsorship.js'

export async function createSponsorship(req, res) {
  const { productId, beneficiaryName, amount, note } = req.body
  const product = await Product.findById(productId)
  if (!product) return res.status(404).json({ message: 'Product not found' })

  const sponsorship = await Sponsorship.create({
    sponsor: req.user._id,
    product: product._id,
    beneficiaryName,
    amount,
    note,
  })

  return res.status(201).json({ message: 'Sponsorship recorded', sponsorship })
}

