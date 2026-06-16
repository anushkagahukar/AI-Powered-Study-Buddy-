#!/bin/bash
echo "🚀 Starting Study Buddy Frontend..."
cd "$(dirname "$0")/frontend"
if [ ! -d "node_modules" ]; then
  echo "📦 Installing npm packages..."
  npm install
fi
echo "✅ Starting React app on http://localhost:3000"
npm start
