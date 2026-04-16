import mongoose from 'mongoose'

const sponsorshipSchema = new mongoose.Schema(
  {
    sponsor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    beneficiaryName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
)

export const Sponsorship = mongoose.model('Sponsorship', sponsorshipSchema)

