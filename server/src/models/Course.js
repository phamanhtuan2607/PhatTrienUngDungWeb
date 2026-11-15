import mongoose from 'mongoose'

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: ['reading', 'video', 'file'], default: 'reading' },
  content: { type: String, default: '' },
  fileUrl: { type: String, default: '' },
  order: { type: Number, default: 0 }
}, { timestamps: true })

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, required: true, maxlength: 4000 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  coverColor: { type: String, default: 'green' },
  lessons: [lessonSchema]
}, { timestamps: true })

courseSchema.index({ status: 1, createdAt: -1 })
export default mongoose.model('Course', courseSchema)