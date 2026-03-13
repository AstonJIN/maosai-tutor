import json
import os
from typing import List
from datetime import datetime
from fastapi import APIRouter, HTTPException
from pathlib import Path

from app.models import (
    WrongQuestion,
    WrongQuestionCreate,
    WrongQuestionUpdate,
    WrongQuestionList
)

router = APIRouter()

# Data file path
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR / "data"
WRONG_QUESTIONS_FILE = DATA_DIR / "wrong_questions.json"

# Ensure data directory exists
DATA_DIR.mkdir(exist_ok=True)

# -----------------------------------------------------------------------------
# Helper Functions
# -----------------------------------------------------------------------------

def load_wrong_questions() -> List[WrongQuestion]:
    """Load wrong questions from JSON file"""
    if not WRONG_QUESTIONS_FILE.exists():
        return []

    try:
        with open(WRONG_QUESTIONS_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return [WrongQuestion(**q) for q in data]
    except Exception as e:
        print(f"Error loading wrong questions: {e}")
        return []

def save_wrong_questions(questions: List[WrongQuestion]) -> bool:
    """Save wrong questions to JSON file"""
    try:
        with open(WRONG_QUESTIONS_FILE, 'w', encoding='utf-8') as f:
            data = [q.model_dump(mode='json') for q in questions]
            json.dump(data, f, ensure_ascii=False, indent=2, default=str)
        return True
    except Exception as e:
        print(f"Error saving wrong questions: {e}")
        return False

def generate_id() -> str:
    """Generate a unique ID for wrong question"""
    import uuid
    return f"wq_{uuid.uuid4().hex[:12]}"

# -----------------------------------------------------------------------------
# API Endpoints
# -----------------------------------------------------------------------------

@router.get("/api/user/wrong_questions", response_model=WrongQuestionList)
def get_wrong_questions():
    """
    Get all wrong questions for the current user.
    Returns a list of wrong questions sorted by creation date (newest first).
    """
    questions = load_wrong_questions()
    # Sort by created_at descending
    questions.sort(key=lambda q: q.created_at, reverse=True)

    return WrongQuestionList(
        questions=questions,
        total=len(questions)
    )

@router.post("/api/user/wrong_questions", response_model=WrongQuestion)
def add_wrong_question(question: WrongQuestionCreate):
    """
    Add a new wrong question to the user's collection.
    """
    questions = load_wrong_questions()

    # Create new wrong question with generated ID
    new_question = WrongQuestion(
        id=generate_id(),
        question_id=question.question_id,
        question_content=question.question_content,
        wrong_answer=question.wrong_answer,
        correct_answer=question.correct_answer,
        knowledge_point=question.knowledge_point,
        topic=question.topic,
        created_at=datetime.now(),
        mastered=False,
        review_count=0,
        last_reviewed=None
    )

    questions.append(new_question)

    if not save_wrong_questions(questions):
        raise HTTPException(status_code=500, detail="Failed to save wrong question")

    return new_question

@router.delete("/api/user/wrong_questions/{question_id}")
def delete_wrong_question(question_id: str):
    """
    Delete a wrong question by ID.
    """
    questions = load_wrong_questions()

    # Find and remove the question
    original_count = len(questions)
    questions = [q for q in questions if q.id != question_id]

    if len(questions) == original_count:
        raise HTTPException(status_code=404, detail="Wrong question not found")

    if not save_wrong_questions(questions):
        raise HTTPException(status_code=500, detail="Failed to delete wrong question")

    return {"success": True, "message": "Wrong question deleted successfully"}

@router.put("/api/user/wrong_questions/{question_id}", response_model=WrongQuestion)
def update_wrong_question(question_id: str, update: WrongQuestionUpdate):
    """
    Update a wrong question's status (e.g., mark as mastered, update review count).
    """
    questions = load_wrong_questions()

    # Find the question to update
    question_found = False
    for i, q in enumerate(questions):
        if q.id == question_id:
            question_found = True

            # Update fields if provided
            if update.mastered is not None:
                questions[i].mastered = update.mastered

            if update.review_count is not None:
                questions[i].review_count = update.review_count

            if update.last_reviewed is not None:
                questions[i].last_reviewed = update.last_reviewed
            else:
                # Auto-update last_reviewed when updating
                questions[i].last_reviewed = datetime.now()

            updated_question = questions[i]
            break

    if not question_found:
        raise HTTPException(status_code=404, detail="Wrong question not found")

    if not save_wrong_questions(questions):
        raise HTTPException(status_code=500, detail="Failed to update wrong question")

    return updated_question

@router.get("/api/user/wrong_questions/stats")
def get_wrong_questions_stats():
    """
    Get statistics about wrong questions.
    """
    questions = load_wrong_questions()

    total = len(questions)
    mastered = sum(1 for q in questions if q.mastered)
    unmastered = total - mastered

    # Group by topic
    topics = {}
    for q in questions:
        topic = q.topic or "未分类"
        if topic not in topics:
            topics[topic] = {"total": 0, "mastered": 0}
        topics[topic]["total"] += 1
        if q.mastered:
            topics[topic]["mastered"] += 1

    return {
        "total": total,
        "mastered": mastered,
        "unmastered": unmastered,
        "mastery_rate": round(mastered / total * 100, 1) if total > 0 else 0,
        "topics": topics
    }
