import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 80 },
  description: { type: String, default: '', maxlength: 300 }
}, { timestamps: true })

export default mongoose.model('Category', categorySchema)