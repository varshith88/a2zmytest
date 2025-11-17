from sqlalchemy.orm import Session
from typing import List
from backend import models
from datetime import datetime

def create_exam_for_batch(
    db: Session,
    user_id: int,
    batch_id: int,
    company_id: int,
    title: str,
    start_time: datetime,
    end_time: datetime,
    duration_minutes: int,
    question_ids: List[int],
    passing_percentage: int,
    description: str | None = None,
) -> models.Exam:
    """
    Creates a single exam record for a batch and associates questions with it.
    """
    exam = models.Exam(
        title=title,
        description=description,
        scheduled_at=start_time,
        start_time=start_time,
        end_time=end_time,
        duration_minutes=duration_minutes,
        status="scheduled",
        total_questions=len(question_ids),
        batch_id=batch_id,
        company_id=company_id,
        user_id=user_id,
        passing_percentage=passing_percentage,
    )
    db.add(exam)
    db.flush()

    # Associate questions
    for q_id in question_ids:
        association = models.ExamQuestionAssociation(exam_id=exam.id, question_id=q_id)
        db.add(association)

    db.commit()
    db.refresh(exam)
    return exam

def create_candidate_exam_link(
    db: Session,
    exam_id: int,
    candidate_id: int,
    link_token: str,
    expires_at: datetime,
) -> models.CandidateExamLink:
    """
    Creates a unique exam link for a specific candidate.
    """
    link = models.CandidateExamLink(
        exam_id=exam_id,
        candidate_id=candidate_id,
        link_token=link_token,
        expires_at=expires_at,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return link

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()
