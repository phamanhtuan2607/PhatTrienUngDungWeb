import mongoose from 'mongoose'

const submissionSchema = new mongoose.Schema({
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, default: '', maxlength: 10000 },
  fileUrl: { type: String, default: '' },
  originalFileName: { type: String, default: '' },
  score: { type: Number, min: 0, default: null },
  feedback: { type: String, default: '', maxlength: 2000 },
  submittedAt: { type: Date, default: Date.now },
  gradedAt: { type: Date, default: null }
}, { timestamps: true })

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true })
export default mongoose.model('Submission', submissionSchema)