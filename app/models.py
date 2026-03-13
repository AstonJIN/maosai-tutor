from __future__ import annotations
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from datetime import datetime

# -----------------------------------------------------------------------------
# Core View Engine Models
# -----------------------------------------------------------------------------

class ViewSpec(BaseModel):
    """
    Defines what dynamic view to render and with what parameters.
    This is the core contract between Backend (Logic) and Frontend (Renderer).
    """
    view_id: str = Field(..., description="Unique ID of the view template (e.g., 'vector_parallelogram_area')")
    params: Dict[str, Any] = Field(default_factory=dict, description="Parameters to initialize the view with")
    highlights: List[str] = Field(default_factory=list, description="IDs of elements to highlight")

# -----------------------------------------------------------------------------
# Knowledge / Quick Actions Models
# -----------------------------------------------------------------------------

class QuickAction(BaseModel):
    """
    Represents a subject card on the Welcome Screen.
    """
    id: str
    subject: str
    grade: str
    title: str
    tags: List[str]
    view_id: str
    default_params: Dict[str, Any]
    starter_prompt: str

# -----------------------------------------------------------------------------
# Chat Models
# -----------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str
    project_id: Optional[str] = None
    thread_id: Optional[str] = None
    # Client can send current view state so the bot knows what user is looking at
    current_view_state: Optional[Dict[str, Any]] = None

class ChatResponse(BaseModel):
    role: str = "assistant"
    content: str
    view_spec: Optional[ViewSpec] = None
    suggested_actions: List[str] = Field(default_factory=list)

# -----------------------------------------------------------------------------
# Domain Entities (Mock for Prototype)
# -----------------------------------------------------------------------------

class Project(BaseModel):
    id: str
    name: str
    subject: str  # 'Math', 'Physics', 'Chemistry'
    grade: str    # 'Grade 10', 'Grade 11', 'Grade 12'
    created_at: datetime = Field(default_factory=datetime.now)

class Thread(BaseModel):
    id: str
    project_id: str
    title: str
    last_message: str
    updated_at: datetime = Field(default_factory=datetime.now)

# -----------------------------------------------------------------------------
# Wrong Question Models
# -----------------------------------------------------------------------------

class WrongQuestion(BaseModel):
    """
    Represents a wrong question that the user got incorrect.
    Used for tracking mistakes and building personalized review sets.
    """
    id: str = Field(..., description="Unique identifier for the wrong question")
    question_id: Optional[str] = Field(None, description="Original question ID if from question bank")
    question_content: str = Field(..., description="The question text/content")
    wrong_answer: Optional[str] = Field(None, description="The incorrect answer user provided")
    correct_answer: str = Field(..., description="The correct answer")
    knowledge_point: Optional[str] = Field(None, description="Related knowledge point ID (e.g., 'math.C01.S01.P03')")
    topic: Optional[str] = Field(None, description="Topic category (e.g., '集合', '函数')")
    created_at: datetime = Field(default_factory=datetime.now, description="When the mistake was recorded")
    mastered: bool = Field(default=False, description="Whether the user has mastered this question")
    review_count: int = Field(default=0, description="Number of times reviewed")
    last_reviewed: Optional[datetime] = Field(None, description="Last review timestamp")

class WrongQuestionCreate(BaseModel):
    """Request model for creating a new wrong question"""
    question_id: Optional[str] = None
    question_content: str
    wrong_answer: Optional[str] = None
    correct_answer: str
    knowledge_point: Optional[str] = None
    topic: Optional[str] = None

class WrongQuestionUpdate(BaseModel):
    """Request model for updating a wrong question"""
    mastered: Optional[bool] = None
    review_count: Optional[int] = None
    last_reviewed: Optional[datetime] = None

class WrongQuestionList(BaseModel):
    """Response model for list of wrong questions"""
    questions: List[WrongQuestion] = Field(default_factory=list)
    total: int = Field(default=0)
