#!/usr/bin/env node
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const root = path.join(__dirname, '..')

function step(msg) {
  console.log(`\n\x1b[36m▶ ${msg}\x1b[0m`)
}
function ok(msg) {
  console.log(`  \x1b[32m✓\x1b[0m ${msg}`)
}

// 1. Copy .env
step('Setting up environment files')
const envSrc = path.join(root, 'backend', '.env.example')
const envDest = path.join(root, 'backend', '.env')
if (!fs.existsSync(envDest)) {
  fs.copyFileSync(envSrc, envDest)
  ok('Created backend/.env from .env.example')
  console.log('  \x1b[33m!\x1b[0m  Edit backend/.env and set ADMIN_EMAILS=your@email.com')
} else {
  ok('backend/.env already exists')
}

// 2. Install backend deps
step('Installing backend dependencies')
execSync('npm install', { cwd: path.join(root, 'backend'), stdio: 'inherit' })
ok('Backend deps installed')

// 3. Install frontend deps
step('Installing frontend dependencies')
execSync('npm install', { cwd: path.join(root, 'frontend'), stdio: 'inherit' })
ok('Frontend deps installed')

console.log('\n\x1b[32m✅ Setup complete!\x1b[0m')
console.log('\nNext steps:')
console.log('  1. Edit \x1b[1mbackend/.env\x1b[0m — set ADMIN_EMAILS=your@email.com')
console.log('  2. Run \x1b[1mnpm run dev\x1b[0m to start development')
console.log('     API  → http://localhost:3000')
console.log('     Docs → http://localhost:3000/docs')
console.log('     Web  → http://localhost:5173\n')
