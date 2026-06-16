"""
AI Doubt-Solving Chatbot routes
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, ChatSession, ChatMessage
from utils.gemini_client import gemini_generate

chatbot_bp = Blueprint('chatbot', __name__)

STUDY_BUDDY_SYSTEM = """You are StudyBuddy AI, a friendly and knowledgeable educational assistant.
Your role is to:
- Help students understand concepts clearly
- Solve academic doubts patiently
- Provide examples and analogies
- Break down complex topics into simple parts
- Encourage and motivate students
- Answer questions across all subjects

Always be encouraging, patient, and educational. If asked non-academic questions, 
gently redirect to academic topics."""


@chatbot_bp.route('/sessions', methods=['POST'])
@jwt_required()
def create_session():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    title = data.get('title', 'New Chat')

    session = ChatSession(user_id=user_id, title=title)
    db.session.add(session)
    db.session.commit()
    return jsonify({'session': session.to_dict()}), 201


@chatbot_bp.route('/sessions', methods=['GET'])
@jwt_required()
def get_sessions():
    user_id = int(get_jwt_identity())
    sessions = ChatSession.query.filter_by(user_id=user_id).order_by(ChatSession.created_at.desc()).limit(20).all()
    return jsonify({'sessions': [s.to_dict() for s in sessions]}), 200


@chatbot_bp.route('/sessions/<int:session_id>/messages', methods=['GET'])
@jwt_required()
def get_messages(session_id):
    user_id = int(get_jwt_identity())
    session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    messages = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.created_at).all()
    return jsonify({'messages': [m.to_dict() for m in messages]}), 200


@chatbot_bp.route('/sessions/<int:session_id>/send', methods=['POST'])
@jwt_required()
def send_message(session_id):
    user_id = int(get_jwt_identity())
    session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session not found'}), 404

    data = request.get_json()
    if not data or not data.get('message'):
        return jsonify({'error': 'Message is required'}), 400

    user_message = data['message'].strip()
    language = data.get('language', 'english').lower()

    # Save user message
    user_msg = ChatMessage(session_id=session_id, role='user', content=user_message)
    db.session.add(user_msg)

    # Build conversation history
    history = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.created_at).limit(20).all()

    lang_map = {'hindi': 'Respond in Hindi.', 'marathi': 'Respond in Marathi.', 'english': ''}
    lang_instruction = lang_map.get(language, '')

    prompt = f"""{STUDY_BUDDY_SYSTEM}
{lang_instruction}

Conversation history:
{chr(10).join([f"{m.role.upper()}: {m.content}" for m in history[-10:]])}

USER: {user_message}
ASSISTANT:"""

    try:
        response = gemini_generate(prompt)

        # Save assistant message
        assistant_msg = ChatMessage(session_id=session_id, role='assistant', content=response)
        db.session.add(assistant_msg)

        # Update session title if first message
        if len(history) == 0:
            session.title = user_message[:50] + ('...' if len(user_message) > 50 else '')

        db.session.commit()

        return jsonify({
            'user_message': user_msg.to_dict(),
            'assistant_message': assistant_msg.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@chatbot_bp.route('/sessions/<int:session_id>', methods=['DELETE'])
@jwt_required()
def delete_session(session_id):
    user_id = int(get_jwt_identity())
    session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    db.session.delete(session)
    db.session.commit()
    return jsonify({'message': 'Session deleted'}), 200
