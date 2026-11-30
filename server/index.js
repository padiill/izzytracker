import app from './app.js'

const PORT = process.env.PORT || 3001

app.listen(PORT, () => {
  console.log(`IzzyTracker backend running at http://localhost:${PORT}`)
})
