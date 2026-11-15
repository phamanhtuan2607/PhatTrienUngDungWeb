import mongoose from 'mongoose'

const assignmentSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, maxlength: 5000 },
  dueDate: { type: Date, required: true },
  maxScore: { type: Number, min: 1, default: 10 }
}, { timestamps: true })

assignmentSchema.index({ course: 1, dueDate: 1 })
export default mongoose.model('Assignment', assignmentSchema)