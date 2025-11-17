from sqlalchemy import (
    Boolean, Column, Integer, String, ForeignKey, DateTime, Date, Float, JSON,
    func
)
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
import pytz
from datetime import datetime
import os
from sqlalchemy_utils import EncryptedType

from .database import Base

# IMPORTANT: This key should be moved to a secure environment variable in production.
# It is placed here temporarily for development.
SECRET_KEY = os.getenv("MODEL_SECRET_KEY", "a-very-secret-key-that-you-should-change")

# Force a reload by adding a comment
def get_ist_time():
    return datetime.now(pytz.timezone('Asia/Kolkata')).replace(tzinfo=None)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False) # e.g., 'admin', 'hr', 'candidate'
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    phone_number = Column(String(50), nullable=True)
    reg_id = Column(String(255), unique=True, index=True, nullable=True) # New field for Registration ID
    is_active = Column(Boolean, default=True)

    company = relationship("Company", back_populates="users")
    batches_as_candidate = relationship("Batch", secondary="batch_candidates_association", back_populates="candidates")
    exams_as_candidate = relationship("Exam", back_populates="user")
    candidate_exam_links = relationship("CandidateExamLink", back_populates="candidate", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan")

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True, nullable=False)
    address = Column(String(255), nullable=True)
    contact_email = Column(String(255), nullable=True)
    phone_number = Column(String(50), nullable=True)
    logo_url = Column(String(255), nullable=True)

    # Encrypted fields for company-specific email settings
    mail_server = Column(EncryptedType(String, SECRET_KEY), nullable=True)
    mail_port = Column(Integer, nullable=True)
    mail_username = Column(EncryptedType(String, SECRET_KEY), nullable=True)
    mail_password = Column(EncryptedType(String, SECRET_KEY), nullable=True)
    mail_from = Column(EncryptedType(String, SECRET_KEY), nullable=True)
    mail_starttls = Column(Boolean, nullable=True)
    mail_ssl_tls = Column(Boolean, nullable=True)

    users = relationship("User", back_populates="company", cascade="all, delete-orphan")
    batches = relationship("Batch", back_populates="company", cascade="all, delete-orphan")
    exams = relationship("Exam", back_populates="company", cascade="all, delete-orphan")
    questions = relationship("Question", back_populates="company", cascade="all, delete-orphan")

class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)
    batch_password = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=get_ist_time)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)

    company = relationship("Company", back_populates="batches")
    candidates = relationship("User", secondary="batch_candidates_association", back_populates="batches_as_candidate")
    exams = relationship("Exam", back_populates="batch", cascade="all, delete-orphan")

# Association table for Many-to-Many relationship between Batch and User (as candidates)
class BatchCandidateAssociation(Base):
    __tablename__ = 'batch_candidates_association'
    batch_id = Column(Integer, ForeignKey('batches.id'), primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), primary_key=True)

class Exam(Base):
    __tablename__ = "exams"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)
    scheduled_at = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    # The status of the exam itself, not an individual's attempt
    status = Column(String(50), nullable=False, default="scheduled") # e.g., 'scheduled', 'archived'
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    total_questions = Column(Integer, nullable=True, default=0)
    passing_percentage = Column(Integer, nullable=False, default=70) # New field for passing percentage
    created_at = Column(DateTime, default=get_ist_time)
    updated_at = Column(DateTime, default=get_ist_time, onupdate=get_ist_time)
    
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True)

    user = relationship("User", back_populates="exams_as_candidate")
    company = relationship("Company", back_populates="exams")
    batch = relationship("Batch", back_populates="exams")
    questions = relationship("Question", secondary="exam_questions_association", back_populates="exams")
    candidate_links = relationship("CandidateExamLink", back_populates="exam", cascade="all, delete-orphan")

class CandidateExamLink(Base):
    __tablename__ = 'candidate_exam_links'
    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey('exams.id'), nullable=False)
    candidate_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    link_token = Column(String(255), unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=get_ist_time)

    # Fields to track individual attempt status
    score = Column(Float, nullable=True)
    status = Column(String(50), default="pending") # e.g., pending, started, completed
    submitted_at = Column(DateTime, nullable=True)
    candidate_answers = Column(JSON, nullable=True)

    exam = relationship("Exam", back_populates="candidate_links")
    candidate = relationship("User", back_populates="candidate_exam_links")

class ExamQuestionAssociation(Base):
    __tablename__ = 'exam_questions_association'
    exam_id = Column(Integer, ForeignKey('exams.id'), primary_key=True)
    question_id = Column(Integer, ForeignKey('questions.id'), primary_key=True)

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    message = Column(String(500), nullable=False)
    type = Column(String(50), nullable=False) # e.g., 'success', 'info', 'warning', 'error'
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, nullable=False)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    user = relationship("User")

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    text = Column(String(1000), nullable=False)
    question_type = Column(String(50), nullable=False, default="multiple_choice")
    subject = Column(String(255), nullable=True)
    options = Column(JSON, nullable=True)
    correct_answer = Column(String(1000), nullable=True)
    difficulty = Column(String(50), nullable=True)
    category = Column(String(100), nullable=False)
    created_at = Column(DateTime, server_default=func.now(), default=get_ist_time)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=get_ist_time, default=get_ist_time)

    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)

    owner = relationship("User")
    company = relationship("Company")
    exams = relationship("Exam", secondary="exam_questions_association", back_populates="questions")

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    action = Column(String(255), nullable=False) # e.g., 'company_created', 'batch_created'
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=get_ist_time)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    user = relationship("User") 