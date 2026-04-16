import { Category } from '../models/Category.js'

export async function listCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 })
  return res.status(200).json({ categories })
}

export async function createCategory(req, res) {
  const { name, description = '' } = req.body
  const exists = await Category.findOne({ name })
  if (exists) return res.status(409).json({ message: 'Category already exists' })
  const category = await Category.create({ name, description })
  return res.status(201).json({ message: 'Category created', category })
}

export async function updateCategory(req, res) {
  const { name, description } = req.body
  const category = await Category.findById(req.params.id)
  if (!category) return res.status(404).json({ message: 'Category not found' })
  if (typeof name === 'string') category.name = name
  if (typeof description === 'string') category.description = description
  await category.save()
  return res.status(200).json({ message: 'Category updated', category })
}

export async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id)
  if (!category) return res.status(404).json({ message: 'Category not found' })
  await category.deleteOne()
  return res.status(200).json({ message: 'Category deleted' })
}

