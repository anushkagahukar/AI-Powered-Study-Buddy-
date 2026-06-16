"""
Study Planner routes
"""
import json
import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.database import db, StudyPlan, StudyTask
from utils.gemini_client import gemini_generate

planner_bp = Blueprint('planner', __name__)


@planner_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_plan():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    subject = data.get('subject', '').strip()
    exam_date = data.get('exam_date', '').strip()
    current_level = data.get('current_level', 'beginner')
    hours_per_day = data.get('hours_per_day', 2)
    language = data.get('language', 'english').lower()

    if not subject or not exam_date:
        return jsonify({'error': 'Subject and exam date are required'}), 400

    lang_map = {'hindi': 'Hindi', 'marathi': 'Marathi', 'english': 'English'}
    lang = lang_map.get(language, 'English')

    prompt = f"""Create a personalized study plan in {lang}.
Subject: {subject}
Exam Date: {exam_date}
Current Level: {current_level}
Available Study Hours per Day: {hours_per_day}

Return ONLY a valid JSON object (no markdown):
{{
  "overview": "Brief overview of the study strategy",
  "topics": ["Topic 1", "Topic 2", "..."],
  "weekly_schedule": [
    {{
      "week": 1,
      "theme": "Week theme",
      "tasks": [
        {{"day": "Monday", "task": "Study task", "duration": "2 hours"}},
        {{"day": "Tuesday", "task": "Study task", "duration": "2 hours"}}
      ]
    }}
  ],
  "tips": ["Study tip 1", "Study tip 2"],
  "resources": ["Resource 1", "Resource 2"]
}}"""

    try:
        response = gemini_generate(prompt)
        match = re.search(r'\{.*\}', response, re.DOTALL)
        plan_data = json.loads(match.group() if match else response)

        plan = StudyPlan(
            user_id=user_id,
            subject=subject,
            exam_date=exam_date,
            plan_data=json.dumps(plan_data)
        )
        db.session.add(plan)
        db.session.flush()

        # Create initial tasks from week 1
        if plan_data.get('weekly_schedule'):
            week1 = plan_data['weekly_schedule'][0]
            for task_item in week1.get('tasks', []):
                task = StudyTask(
                    plan_id=plan.id,
                    task_date=task_item.get('day', ''),
                    description=f"{task_item.get('task', '')} ({task_item.get('duration', '')})",
                    completed=False
                )
                db.session.add(task)

        db.session.commit()

        return jsonify({
            'plan_id': plan.id,
            'subject': subject,
            'exam_date': exam_date,
            'plan': plan_data
        }), 200
    except Exception as e:
        return jsonify({'error': f'Failed to generate study plan: {str(e)}'}), 500


@planner_bp.route('/plans', methods=['GET'])
@jwt_required()
def get_plans():
    user_id = int(get_jwt_identity())
    plans = StudyPlan.query.filter_by(user_id=user_id).order_by(StudyPlan.created_at.desc()).all()
    result = []
    for p in plans:
        d = p.to_dict()
        d['tasks'] = [t.to_dict() for t in p.tasks]
        result.append(d)
    return jsonify({'plans': result}), 200


@planner_bp.route('/tasks/<int:task_id>/toggle', methods=['PUT'])
@jwt_required()
def toggle_task(task_id):
    user_id = int(get_jwt_identity())
    task = StudyTask.query.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404

    # Verify ownership
    plan = StudyPlan.query.filter_by(id=task.plan_id, user_id=user_id).first()
    if not plan:
        return jsonify({'error': 'Unauthorized'}), 403

    task.completed = not task.completed
    db.session.commit()
    return jsonify({'task': task.to_dict()}), 200
