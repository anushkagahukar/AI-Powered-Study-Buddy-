"""
AI Topic Explanation routes
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from utils.gemini_client import gemini_generate

ai_bp = Blueprint('ai', __name__)

LANGUAGE_INSTRUCTIONS = {
    'english': 'Respond in English.',
    'hindi': 'Respond in Hindi (हिंदी में उत्तर दें).',
    'marathi': 'Respond in Marathi (मराठीत उत्तर द्या).'
}

MODE_INSTRUCTIONS = {
    'simple': """Explain the topic in very simple terms that a 10-year-old can understand.
Use analogies, short sentences, and avoid jargon. Use bullet points and examples.""",
    'detailed': """Provide a comprehensive, in-depth explanation of the topic.
Cover all major concepts, subtopics, examples, and real-world applications.
Use clear headings and structured formatting.""",
    'exam': """Explain the topic as exam preparation material.
Include: Key definitions, Important formulas/theorems, Common exam questions, 
Memory tips, Potential trick questions, and Quick revision points."""
}


@ai_bp.route('/explain', methods=['POST'])
@jwt_required()
def explain_topic():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    topic = data.get('topic', '').strip()
    mode = data.get('mode', 'simple').lower()
    language = data.get('language', 'english').lower()

    if not topic:
        return jsonify({'error': 'Topic is required'}), 400
    if mode not in MODE_INSTRUCTIONS:
        return jsonify({'error': 'Invalid mode. Use simple, detailed, or exam'}), 400

    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS['english'])
    mode_instruction = MODE_INSTRUCTIONS[mode]

    prompt = f"""{lang_instruction}
{mode_instruction}

Topic to explain: {topic}

Please provide a well-structured explanation."""

    try:
        explanation = gemini_generate(prompt)
        return jsonify({
            'topic': topic,
            'mode': mode,
            'language': language,
            'explanation': explanation
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ai_bp.route('/voice-question', methods=['POST'])
@jwt_required()
def voice_question():
    """Process text from voice and get AI answer"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    question = data.get('question', '').strip()
    language = data.get('language', 'english').lower()

    if not question:
        return jsonify({'error': 'Question is required'}), 400

    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS['english'])
    prompt = f"""{lang_instruction}
A student asked this question via voice: "{question}"
Provide a clear, concise, and helpful answer."""

    try:
        answer = gemini_generate(prompt)
        return jsonify({'question': question, 'answer': answer}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
