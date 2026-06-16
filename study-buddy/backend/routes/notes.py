"""
Notes Summarizer routes - PDF, DOCX, TXT file upload and summarization
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, Note
from utils.file_processor import extract_text
from utils.gemini_client import gemini_generate

notes_bp = Blueprint('notes', __name__)


@notes_bp.route('/summarize', methods=['POST'])
@jwt_required()
def summarize_notes():
    user_id = int(get_jwt_identity())

    if 'file' not in request.files and 'text' not in request.form:
        return jsonify({'error': 'File or text content required'}), 400

    language = request.form.get('language', 'english').lower()
    lang_map = {'hindi': 'Hindi', 'marathi': 'Marathi', 'english': 'English'}
    lang = lang_map.get(language, 'English')

    raw_text = ''
    file_type = 'text'
    title = request.form.get('title', 'My Notes')

    if 'file' in request.files:
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        try:
            file_bytes = file.read()
            raw_text, file_type = extract_text(file_bytes, file.filename)
            if not title or title == 'My Notes':
                title = file.filename
        except ValueError as e:
            return jsonify({'error': str(e)}), 400
    else:
        raw_text = request.form.get('text', '').strip()
        if not raw_text:
            return jsonify({'error': 'Text content is empty'}), 400

    if len(raw_text) < 50:
        return jsonify({'error': 'Text is too short to summarize'}), 400

    # Truncate very long text
    truncated = raw_text[:8000] if len(raw_text) > 8000 else raw_text

    summary_prompt = f"""In {lang}, create a concise summary of these notes.
Include: Main topics, Key concepts, Important facts, Core conclusions.
Keep it under 300 words. Format with clear bullet points.

Notes:
{truncated}"""

    revision_prompt = f"""In {lang}, create structured revision notes from these study materials.
Include:
- 📌 Key Terms & Definitions
- 🔑 Core Concepts
- 📊 Important Facts/Formulas
- ✅ Quick Revision Points
- ❓ Likely Exam Topics

Notes:
{truncated}"""

    try:
        summary = gemini_generate(summary_prompt)
        revision_notes = gemini_generate(revision_prompt)

        note = Note(
            user_id=user_id,
            title=title,
            original_text=raw_text[:5000],
            summary=summary,
            revision_notes=revision_notes,
            file_type=file_type
        )
        db.session.add(note)
        db.session.commit()

        return jsonify({
            'note_id': note.id,
            'title': title,
            'summary': summary,
            'revision_notes': revision_notes,
            'word_count': len(raw_text.split()),
            'file_type': file_type
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@notes_bp.route('/', methods=['GET'])
@jwt_required()
def get_notes():
    user_id = int(get_jwt_identity())
    notes = Note.query.filter_by(user_id=user_id).order_by(Note.created_at.desc()).all()
    return jsonify({'notes': [n.to_dict() for n in notes]}), 200


@notes_bp.route('/<int:note_id>', methods=['GET'])
@jwt_required()
def get_note(note_id):
    user_id = int(get_jwt_identity())
    note = Note.query.filter_by(id=note_id, user_id=user_id).first()
    if not note:
        return jsonify({'error': 'Note not found'}), 404
    result = note.to_dict()
    result['original_text'] = note.original_text
    return jsonify({'note': result}), 200


@notes_bp.route('/<int:note_id>', methods=['DELETE'])
@jwt_required()
def delete_note(note_id):
    user_id = int(get_jwt_identity())
    note = Note.query.filter_by(id=note_id, user_id=user_id).first()
    if not note:
        return jsonify({'error': 'Note not found'}), 404
    db.session.delete(note)
    db.session.commit()
    return jsonify({'message': 'Note deleted'}), 200
