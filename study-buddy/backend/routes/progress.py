"""
Progress Dashboard routes - analytics and weak topic detection
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, QuizResult, FlashcardSet, Note, StudyPlan
from utils.gemini_client import gemini_generate

progress_bp = Blueprint('progress', __name__)


@progress_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard():
    user_id = int(get_jwt_identity())

    quizzes = QuizResult.query.filter_by(user_id=user_id).order_by(QuizResult.taken_at.desc()).all()
    notes_count = Note.query.filter_by(user_id=user_id).count()
    flashcard_sets = FlashcardSet.query.filter_by(user_id=user_id).count()
    study_plans = StudyPlan.query.filter_by(user_id=user_id).count()

    avg_score = 0
    topic_performance = {}
    difficulty_breakdown = {'easy': [], 'medium': [], 'hard': []}
    recent_scores = []

    if quizzes:
        total_percentage = sum(q.percentage for q in quizzes)
        avg_score = round(total_percentage / len(quizzes), 2)

        for q in quizzes:
            topic = q.topic
            if topic not in topic_performance:
                topic_performance[topic] = []
            topic_performance[topic].append(q.percentage)

            diff = q.difficulty.lower()
            if diff in difficulty_breakdown:
                difficulty_breakdown[diff].append(q.percentage)

            recent_scores.append({
                'topic': q.topic,
                'score': q.percentage,
                'date': q.taken_at.isoformat()
            })

    # Calculate topic averages
    topic_averages = {
        topic: round(sum(scores) / len(scores), 2)
        for topic, scores in topic_performance.items()
    }

    # Identify weak topics (below 60%)
    weak_topics = [t for t, avg in topic_averages.items() if avg < 60]

    # Difficulty averages
    diff_averages = {
        k: round(sum(v) / len(v), 2) if v else 0
        for k, v in difficulty_breakdown.items()
    }

    return jsonify({
        'summary': {
            'total_quizzes': len(quizzes),
            'average_score': avg_score,
            'notes_count': notes_count,
            'flashcard_sets': flashcard_sets,
            'study_plans': study_plans
        },
        'topic_performance': topic_averages,
        'difficulty_breakdown': diff_averages,
        'weak_topics': weak_topics,
        'recent_scores': recent_scores[:10]
    }), 200


@progress_bp.route('/weak-topics-advice', methods=['GET'])
@jwt_required()
def get_weak_topic_advice():
    user_id = int(get_jwt_identity())
    quizzes = QuizResult.query.filter_by(user_id=user_id).all()

    topic_performance = {}
    for q in quizzes:
        if q.topic not in topic_performance:
            topic_performance[q.topic] = []
        topic_performance[q.topic].append(q.percentage)

    weak_topics = [
        t for t, scores in topic_performance.items()
        if sum(scores) / len(scores) < 60
    ]

    if not weak_topics:
        return jsonify({'advice': 'Great job! No weak topics detected. Keep up the excellent work!'}), 200

    prompt = f"""A student is struggling with these topics: {', '.join(weak_topics)}.
Provide specific, actionable study advice for each topic.
Include: study strategies, resources to use, practice recommendations.
Be encouraging and practical. Format as a structured list."""

    try:
        advice = gemini_generate(prompt)
        return jsonify({'weak_topics': weak_topics, 'advice': advice}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
