"""
Flashcard Generator routes
"""
import json
import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, FlashcardSet
from utils.gemini_client import gemini_generate

flashcard_bp = Blueprint('flashcard', __name__)


@flashcard_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_flashcards():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    topic = data.get('topic', '').strip()
    notes_text = data.get('notes_text', '').strip()
    num_cards = min(int(data.get('num_cards', 10)), 30)
    language = data.get('language', 'english').lower()

    if not topic and not notes_text:
        return jsonify({'error': 'Topic or notes text is required'}), 400

    lang_map = {'hindi': 'Hindi', 'marathi': 'Marathi', 'english': 'English'}
    lang = lang_map.get(language, 'English')
    source = f"Topic: {topic}" if topic else f"From notes:\n{notes_text[:3000]}"

    prompt = f"""Generate exactly {num_cards} flashcards in {lang} for: {source}

Return ONLY a valid JSON array (no markdown, no extra text):
[
  {{
    "question": "What is...?",
    "answer": "Clear, concise answer here",
    "hint": "Optional memory hint"
  }}
]
Generate exactly {num_cards} flashcards covering key concepts."""

    try:
        response = gemini_generate(prompt)
        match = re.search(r'\[.*\]', response, re.DOTALL)
        cards = json.loads(match.group() if match else response)

        title = topic if topic else f"Notes - {notes_text[:30]}..."
        card_set = FlashcardSet(
            user_id=user_id,
            title=title,
            topic=topic,
            cards_data=json.dumps(cards)
        )
        db.session.add(card_set)
        db.session.commit()

        return jsonify({
            'set_id': card_set.id,
            'title': title,
            'cards': cards
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to generate flashcards: {str(e)}'}), 500


@flashcard_bp.route('/sets', methods=['GET'])
@jwt_required()
def get_flashcard_sets():
    user_id = int(get_jwt_identity())
    sets = FlashcardSet.query.filter_by(user_id=user_id).order_by(FlashcardSet.created_at.desc()).all()
    return jsonify({'sets': [s.to_dict() for s in sets]}), 200


@flashcard_bp.route('/sets/<int:set_id>', methods=['GET'])
@jwt_required()
def get_flashcard_set(set_id):
    user_id = int(get_jwt_identity())
    card_set = FlashcardSet.query.filter_by(id=set_id, user_id=user_id).first()
    if not card_set:
        return jsonify({'error': 'Flashcard set not found'}), 404

    result = card_set.to_dict()
    result['cards'] = json.loads(card_set.cards_data)
    return jsonify({'set': result}), 200


@flashcard_bp.route('/sets/<int:set_id>', methods=['DELETE'])
@jwt_required()
def delete_flashcard_set(set_id):
    user_id = int(get_jwt_identity())
    card_set = FlashcardSet.query.filter_by(id=set_id, user_id=user_id).first()
    if not card_set:
        return jsonify({'error': 'Flashcard set not found'}), 404
    db.session.delete(card_set)
    db.session.commit()
    return jsonify({'message': 'Flashcard set deleted'}), 200
