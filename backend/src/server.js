import dotenv from 'dotenv'
import app from './app.js'
import { connectDB } from './config/db.js'
import { seedDefaultAdmin } from './utils/seedAdmin.js'

dotenv.config()

const port = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDB()
    await seedDefaultAdmin()
    app.listen(port, () => {
      // eslint-disable-next-line no-console
      console.log(`Backend running on http://localhost:${port}`)
    })
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', error.message)
    process.exit(1)
  }
}

startServer()
