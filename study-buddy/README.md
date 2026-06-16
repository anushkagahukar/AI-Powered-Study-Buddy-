# 🎓 AI-Powered Study Buddy

A full-stack AI educational assistant that helps students understand concepts, summarize notes, generate quizzes, create flashcards, solve doubts, and track learning progress.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 Authentication | Register/Login with JWT + bcrypt password hashing |
| 🧠 AI Topic Explainer | Simple, Detailed, Exam modes with voice input |
| 📄 Notes Summarizer | Upload PDF, DOCX, TXT → AI summary + revision notes |
| 📝 Quiz Generator | MCQs with Easy/Medium/Hard difficulty + scoring |
| 🃏 Flashcards | AI-generated Q&A cards with flip animation |
| 💬 AI Chatbot | ChatGPT-style doubt solver with session history |
| 📅 Study Planner | Personalized schedule with task tracking |
| 📊 Progress Dashboard | Charts, weak topic detection, AI improvement advice |
| 🎤 Voice Input | Speech-to-text for topic questions |
| 🌐 Multi-Language | English, Hindi, Marathi support |
| 🌙 Dark/Light Mode | System-wide theme toggle |

---

## 🛠️ Tech Stack

**Frontend:** React 18, Tailwind CSS, React Router v6, Axios, Chart.js, React Markdown

**Backend:** Python Flask, Flask-JWT-Extended, SQLAlchemy, Flask-Bcrypt, Flask-CORS

**Database:** SQLite (production-ready upgrade path to PostgreSQL)

**AI:** Google Gemini 1.5 Flash API

**File Processing:** PyPDF2, python-docx

---

## 📁 Project Structure

```
study-buddy/
├── backend/
│   ├── app.py                  # Flask app entry point
│   ├── requirements.txt        # Python dependencies
│   ├── models/
│   │   └── database.py         # SQLAlchemy models
│   ├── routes/
│   │   ├── auth.py             # Authentication endpoints
│   │   ├── ai_features.py      # Topic explanation
│   │   ├── quiz.py             # Quiz generation & submission
│   │   ├── flashcard.py        # Flashcard management
│   │   ├── notes.py            # Notes upload & summarization
│   │   ├── planner.py          # Study planner
│   │   ├── progress.py         # Progress analytics
│   │   └── chatbot.py          # AI chatbot sessions
│   └── utils/
│       ├── gemini_client.py    # Google Gemini API client
│       └── file_processor.py   # PDF/DOCX/TXT extraction
├── frontend/
│   ├── package.json
│   ├── tailwind.config.js
│   ├── public/index.html
│   └── src/
│       ├── App.jsx             # Routes & providers
│       ├── index.js / index.css
│       ├── context/
│       │   └── AuthContext.jsx # Global auth & settings state
│       ├── utils/api.js        # Axios instance
│       └── pages/
│           ├── Login.jsx
│           ├── Register.jsx
│           ├── Dashboard.jsx
│           ├── Explain.jsx
│           ├── Notes.jsx
│           ├── Quiz.jsx
│           ├── Flashcards.jsx
│           ├── Chatbot.jsx
│           ├── Planner.jsx
│           └── Progress.jsx
├── .env.example
└── README.md
```

---

## 🚀 Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- Google Gemini API key ([get one free](https://aistudio.google.com/))

---

### Step 1: Clone / Extract the project

```bash
cd study-buddy
```

### Step 2: Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

```bash
# Copy the example file
cp ../.env.example .env

# Edit .env and add your Gemini API key:
# GEMINI_API_KEY=your-actual-gemini-api-key-here
```

### Step 4: Start the Backend

```bash
python app.py
# Backend runs on http://localhost:5000
```

### Step 5: Frontend Setup (new terminal)

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
# Frontend runs on http://localhost:3000
```

### Step 6: Open in browser

Navigate to **http://localhost:3000** — register an account and start studying!

---

## 🔑 Environment Variables

| Variable | Description | Required |
|---|---|---|
| `SECRET_KEY` | Flask secret key | Yes |
| `JWT_SECRET_KEY` | JWT signing key | Yes |
| `GEMINI_API_KEY` | Google Gemini API key | Yes |
| `DATABASE_URL` | Database URI | No (defaults to SQLite) |
| `FLASK_DEBUG` | Enable debug mode | No |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/profile` | Get user profile |
| PUT | `/api/auth/profile` | Update profile |

### AI Features
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/explain` | Explain a topic |
| POST | `/api/ai/voice-question` | Answer voice question |

### Quiz
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/quiz/generate` | Generate MCQ quiz |
| POST | `/api/quiz/submit` | Submit quiz results |
| GET | `/api/quiz/history` | Get quiz history |

### Notes
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/notes/summarize` | Upload & summarize notes |
| GET | `/api/notes/` | Get all notes |
| DELETE | `/api/notes/<id>` | Delete note |

### Flashcards
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/flashcard/generate` | Generate flashcards |
| GET | `/api/flashcard/sets` | Get all sets |
| GET | `/api/flashcard/sets/<id>` | Get specific set |
| DELETE | `/api/flashcard/sets/<id>` | Delete set |

### Chatbot
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chatbot/sessions` | Create chat session |
| GET | `/api/chatbot/sessions` | List sessions |
| GET | `/api/chatbot/sessions/<id>/messages` | Get messages |
| POST | `/api/chatbot/sessions/<id>/send` | Send message |
| DELETE | `/api/chatbot/sessions/<id>` | Delete session |

### Planner
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/planner/generate` | Generate study plan |
| GET | `/api/planner/plans` | Get all plans |
| PUT | `/api/planner/tasks/<id>/toggle` | Toggle task completion |

### Progress
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/progress/dashboard` | Get all stats |
| GET | `/api/progress/weak-topics-advice` | Get AI improvement advice |

---

## 🧪 Testing Instructions

### Test Backend API (with curl)
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# Health check
curl http://localhost:5000/api/health
```

### Test Frontend
1. Open http://localhost:3000
2. Register a new account
3. Try each feature: Explain a topic, upload a PDF, generate a quiz, etc.

---

## 🌐 Language Support

Set your preferred language in the sidebar dropdown:
- **English** — Default
- **हिंदी (Hindi)** — Full AI response support
- **मराठी (Marathi)** — Full AI response support

Voice input also switches recognition language automatically.

---

## 📦 Production Deployment

```bash
# Backend with Gunicorn
cd backend
gunicorn -w 4 -b 0.0.0.0:5000 app:create_app()

# Frontend build
cd frontend
npm run build
# Serve the build/ folder with nginx or any static host
```

---

## 🙏 Credits

Built with Google Gemini AI, Flask, React, and ❤️ for students everywhere.
