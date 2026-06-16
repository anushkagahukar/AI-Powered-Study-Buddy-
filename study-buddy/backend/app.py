"""
AI-Powered Study Buddy - Flask Backend
Main application entry point
"""
import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from dotenv import load_dotenv
from models.database import db
from routes.auth import auth_bp
from routes.ai_features import ai_bp
from routes.quiz import quiz_bp
from routes.flashcard import flashcard_bp
from routes.notes import notes_bp
from routes.planner import planner_bp
from routes.progress import progress_bp
from routes.chatbot import chatbot_bp

load_dotenv()

def create_app():
    app = Flask(__name__)

    # Configuration
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'dev-jwt-secret')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///study_buddy.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB max upload

    # Extensions
    db.init_app(app)
    JWTManager(app)
    Bcrypt(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    app.register_blueprint(quiz_bp, url_prefix='/api/quiz')
    app.register_blueprint(flashcard_bp, url_prefix='/api/flashcard')
    app.register_blueprint(notes_bp, url_prefix='/api/notes')
    app.register_blueprint(planner_bp, url_prefix='/api/planner')
    app.register_blueprint(progress_bp, url_prefix='/api/progress')
    app.register_blueprint(chatbot_bp, url_prefix='/api/chatbot')

    # Create tables
    with app.app_context():
        db.create_all()

    @app.route('/api/health')
    def health():
        return {'status': 'ok', 'message': 'Study Buddy API running'}

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=os.getenv('FLASK_DEBUG', 'True') == 'True', port=5000)
