import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import User from '../models/User.js'

try {
  if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Set MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD in server/.env first.')
  }
  if (process.env.ADMIN_PASSWORD === 'change-this-before-running-the-seed') {
    throw new Error('Replace the example ADMIN_PASSWORD before creating the administrator.')
  }
  if (process.env.ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters.')

  await mongoose.connect(process.env.MONGODB_URI)
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase()
  if (await User.exists({ email })) throw new Error(`An account already exists for ${email}; no account was changed.`)
  await User.create({
    name: process.env.ADMIN_NAME || 'System Administrator',
    email,
    password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
    role: 'admin'
  })
  console.log(`Administrator created: ${email}`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}