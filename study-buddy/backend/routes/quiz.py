"""
Quiz Generator routes
"""
import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, QuizResult
from utils.gemini_client import gemini_generate

quiz_bp = Blueprint('quiz', __name__)


def parse_quiz_json(text: str) -> list:
    """Robustly extract JSON array from Gemini response"""
    import re
    # Try to extract JSON array
    match = re.search(r'\[.*\]', text, re.DOTALL)
    if match:
        return json.loads(match.group())
    return json.loads(text)


@quiz_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_quiz():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    topic = data.get('topic', '').strip()
    notes_text = data.get('notes_text', '').strip()
    difficulty = data.get('difficulty', 'medium').lower()
    num_questions = min(int(data.get('num_questions', 10)), 20)
    language = data.get('language', 'english').lower()

    if not topic and not notes_text:
        return jsonify({'error': 'Topic or notes text is required'}), 400

    difficulty_instructions = {
        'easy': 'Create straightforward questions testing basic recall and simple understanding.',
        'medium': 'Create questions testing understanding, application, and analysis.',
        'hard': 'Create challenging questions testing deep understanding, critical thinking, and complex application.'
    }

    lang_map = {'hindi': 'Hindi', 'marathi': 'Marathi', 'english': 'English'}
    lang = lang_map.get(language, 'English')

    source = f"Topic: {topic}" if topic else f"Based on these notes:\n{notes_text[:3000]}"
    diff_inst = difficulty_instructions.get(difficulty, difficulty_instructions['medium'])

    prompt = f"""Generate exactly {num_questions} multiple-choice questions in {lang}.
{source}
Difficulty: {difficulty.upper()} - {diff_inst}

Return ONLY a valid JSON array with this exact structure (no markdown, no extra text):
[
  {{
    "question": "Question text here?",
    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
    "correct_answer": "A) Option 1",
    "explanation": "Brief explanation of the correct answer"
  }}
]
Generate exactly {num_questions} questions."""

    try:
        response = gemini_generate(prompt)
        questions = parse_quiz_json(response)
        return jsonify({
            'topic': topic or 'From Notes',
            'difficulty': difficulty,
            'questions': questions
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to generate quiz: {str(e)}'}), 500


@quiz_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit_quiz():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    topic = data.get('topic', 'Unknown')
    difficulty = data.get('difficulty', 'medium')
    score = int(data.get('score', 0))
    total = int(data.get('total_questions', 10))
    questions_data = json.dumps(data.get('questions', []))
    percentage = round((score / total) * 100, 2) if total > 0 else 0

    result = QuizResult(
        user_id=user_id,
        topic=topic,
        difficulty=difficulty,
        score=score,
        total_questions=total,
        percentage=percentage,
        questions_data=questions_data
    )
    db.session.add(result)
    db.session.commit()

    feedback = 'Excellent! Keep it up!' if percentage >= 80 else \
               'Good job! Review the topics you missed.' if percentage >= 60 else \
               'Keep practicing! Focus on weak areas.'

    return jsonify({
        'message': 'Quiz submitted',
        'score': score,
        'total': total,
        'percentage': percentage,
        'feedback': feedback
    }), 200


@quiz_bp.route('/history', methods=['GET'])
@jwt_required()
def quiz_history():
    user_id = int(get_jwt_identity())
    results = QuizResult.query.filter_by(user_id=user_id).order_by(QuizResult.taken_at.desc()).limit(20).all()
    return jsonify({'history': [r.to_dict() for r in results]}), 200
