import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { Category } from '../models/Category.js'
import { ROLES } from '../constants/roles.js'

dotenv.config()

async function seedDemo() {
  await connectDB()

  const force = process.env.FORCE_SEED === 'true'
  const existingCount = await Product.countDocuments()
  if (existingCount > 0 && !force) {
    // eslint-disable-next-line no-console
    console.log(`Seed skipped: ${existingCount} products already exist. Set FORCE_SEED=true to reseed.`)
    return
  }

  if (force) {
    await Product.deleteMany({})
    await Category.deleteMany({})
  }

  const baseCategories = [
    { name: 'Mobility', description: 'Wheelchairs, walkers, crutches and mobility support.' },
    { name: 'Hearing', description: 'Hearing support devices and alert systems.' },
    { name: 'Vision', description: 'Low-vision and blind assistive tools including braille.' },
    { name: 'Therapy', description: 'Rehabilitation and physiotherapy tools.' },
    { name: 'Daily Living', description: 'Home and daily routine assistive devices.' },
  ]

  for (const cat of baseCategories) {
    await Category.updateOne({ name: cat.name }, { $setOnInsert: cat }, { upsert: true })
  }

  const demoVendorEmail = process.env.DEMO_VENDOR_EMAIL || 'vendor@sakshamstore.com'
  const demoVendorPassword = process.env.DEMO_VENDOR_PASSWORD || 'Vendor123'

  let vendor = await User.findOne({ email: demoVendorEmail })
  if (!vendor) {
    vendor = await User.create({
      name: 'Demo Vendor',
      email: demoVendorEmail,
      password: demoVendorPassword,
      role: ROLES.VENDOR,
      userType: 'customer',
      vendorApprovalStatus: 'approved',
    })
  } else {
    vendor.role = ROLES.VENDOR
    vendor.vendorApprovalStatus = 'approved'
    await vendor.save()
  }

  const products = [
    {
      name: 'Lightweight Foldable Wheelchair',
      description: 'Comfortable foldable wheelchair for daily mobility with sturdy frame and easy storage.',
      category: 'Mobility',
      disabilityTags: ['legs', 'mobility', 'accident recovery'],
      price: 8999,
      stock: 12,
      imageUrl: 'https://images.unsplash.com/photo-1580281657521-5d3db7b1f9f0?auto=format&fit=crop&w=1200&q=60',
      rating: 4.6,
      totalReviews: 128,
    },
    {
      name: 'Ergonomic Walking Stick (Adjustable)',
      description: 'Adjustable walking stick with ergonomic grip and anti-slip base for stability.',
      category: 'Mobility',
      disabilityTags: ['legs', 'balance', 'support'],
      price: 499,
      stock: 50,
      imageUrl: 'https://images.unsplash.com/photo-1599058917765-78f5e0f8a6d7?auto=format&fit=crop&w=1200&q=60',
      rating: 4.4,
      totalReviews: 89,
    },
    {
      name: 'Digital Hearing Amplifier',
      description: 'Compact hearing support device with noise reduction and volume control.',
      category: 'Hearing',
      disabilityTags: ['ears', 'hearing'],
      price: 1599,
      stock: 30,
      imageUrl: 'https://images.unsplash.com/photo-1582719478185-219d4f6a48b2?auto=format&fit=crop&w=1200&q=60',
      rating: 4.3,
      totalReviews: 64,
    },
    {
      name: 'Braille Learning Starter Kit',
      description: 'Braille slate, stylus, practice sheets and basic guide for beginners.',
      category: 'Vision',
      disabilityTags: ['eyes', 'vision', 'braille'],
      price: 1199,
      stock: 25,
      imageUrl: 'https://images.unsplash.com/photo-1457694716743-eb419114c894?auto=format&fit=crop&w=1200&q=60',
      rating: 4.7,
      totalReviews: 52,
    },
    {
      name: 'Hand Therapy Grip Strengthener Set',
      description: 'Multiple resistance levels for hand/finger rehab and daily therapy routines.',
      category: 'Therapy',
      disabilityTags: ['hands', 'rehab', 'therapy', 'accident recovery'],
      price: 799,
      stock: 40,
      imageUrl: 'https://images.unsplash.com/photo-1599058917212-d750089bc07b?auto=format&fit=crop&w=1200&q=60',
      rating: 4.5,
      totalReviews: 101,
    },
    {
      name: 'One-Hand Assistive Cutting Board',
      description: 'Stabilized cutting board with spikes and raised edges for one-hand use.',
      category: 'Daily Living',
      disabilityTags: ['hands', 'daily living'],
      price: 999,
      stock: 18,
      imageUrl: 'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&w=1200&q=60',
      rating: 4.6,
      totalReviews: 47,
    },
    {
      name: 'Smart Medication Reminder Box',
      description: 'Daily pill organizer with reminder alerts to support routine and independence.',
      category: 'Daily Living',
      disabilityTags: ['daily living', 'memory support'],
      price: 1499,
      stock: 22,
      imageUrl: 'https://images.unsplash.com/photo-1587370560942-ad2a04eabb6d?auto=format&fit=crop&w=1200&q=60',
      rating: 4.2,
      totalReviews: 33,
    },
    {
      name: 'Large-Print Talking Alarm Clock',
      description: 'High-visibility display with voice time announcement for low-vision users.',
      category: 'Vision',
      disabilityTags: ['eyes', 'vision'],
      price: 1299,
      stock: 16,
      imageUrl: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1200&q=60',
      rating: 4.4,
      totalReviews: 58,
    },
  ].map((p) => ({ ...p, vendor: vendor._id, isApproved: true }))

  await Product.insertMany(products)

  // eslint-disable-next-line no-console
  console.log(`Seeded ${products.length} demo products for vendor ${demoVendorEmail}`)
}

seedDemo()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })

