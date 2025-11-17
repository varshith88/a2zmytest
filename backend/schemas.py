import json
from pydantic import BaseModel, EmailStr, Field, constr, ConfigDict, field_serializer, field_validator
from typing import Optional, List, Dict, Any, Union
from datetime import datetime, date, timezone

# A more robust helper to format datetime to UTC ISO string
def to_utc_iso(dt: Optional[datetime]) -> Optional[str]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str
    company_id: Optional[int] = None

class UserCreate(UserBase):
    password: str
    role: str # Add role to the base user creation
    company_id: Optional[int] = None

class UserCreateHR(BaseModel):
    email: EmailStr
    name: str
    password: str
    phone_number: Optional[str] = None

class CandidateRegister(BaseModel):
    email: EmailStr
    name: str
    password: str
    phone_number: Optional[str] = None

class User(UserBase):
    id: int
    email: constr(strip_whitespace=True)
    name: str
    role: str
    company_id: Optional[int] = None
    phone_number: Optional[str] = None
    reg_id: Optional[str] = None
    is_active: bool
    unique_test_link: Optional[str] = None
    company: Optional['Company'] = None

    class Config:
        from_attributes = True # Changed from orm_mode = True for SQLAlchemy 2.0 

class Token(BaseModel):
    access_token: str
    token_type: str
    phone_number: Optional[str] = None
    logo_url: Optional[str] = None

class TokenData(BaseModel):
    email: Optional[str] = None
    roles: Optional[list[str]] = None # Added roles for authorization 

# --- Company Schemas ---
class CompanyBase(BaseModel):
    name: str
    address: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    logo_url: Optional[str] = None

class CompanyCreate(CompanyBase):
    contact_email: EmailStr # Make contact_email required for creation
    initial_user_password: str = Field(min_length=6) # Password for the initial HR user

class Company(CompanyBase):
    id: int
    
    class Config:
        from_attributes = True 


class CompanyEmailSettings(BaseModel):
    mail_server: Optional[str] = None
    mail_port: Optional[Union[int, str]] = None
    mail_username: Optional[str] = None
    mail_from: Optional[EmailStr] = None
    mail_starttls: Optional[bool] = True
    mail_ssl_tls: Optional[bool] = False

    class Config:
        from_attributes = True


class CompanyEmailSettingsUpdate(CompanyEmailSettings):
    # Password is only accepted on update, never sent back to the client
    mail_password: Optional[str] = None 

# New Pydantic schema for password change (moved from main.py to centralize schemas)
class PasswordChange(BaseModel):
    old_password: str
    new_password: str 

class DashboardStats(BaseModel):
    active_batches: int
    total_candidates: int
    exams_conducted: int
    average_score: float
    batches_created_last_7_days: int | None = None
    new_candidates_last_7_days: int | None = None
    completed_attempts_last_7_days: int | None = None
    average_score_last_7_days: float | None = None
    questions_bank: Optional[int] = Field(None, description="Number of questions in the question bank (optional)")
    pass_rate: Optional[float] = Field(None, description="Overall pass rate percentage (optional)")

    class Config:
        from_attributes = True

# --- Batch Schemas ---
class BatchBase(BaseModel):
    title: str
    description: Optional[str] = None

class BatchCreate(BatchBase):
    batch_password: Optional[str] = None # New field for batch password
    
    class Config:
        from_attributes = True

class Batch(BatchBase):
    id: int
    created_at: datetime
    company_id: int
    candidates: List[User] = []
    exams: List['Exam'] = [] # Add this line to include associated exams

    class Config:
        from_attributes = True

# --- Question Schemas ---
class QuestionBase(BaseModel):
    text: str
    question_type: str = Field(..., examples=["multiple_choice", "short_answer", "true_false"])
    category: str = Field(..., examples=["IT", "Non-IT"])
    subject: Optional[str] = None
    difficulty: Optional[str] = "Easy"
    options: Optional[List[str]] = None # List of strings for multiple choice options
    correct_answer: Optional[str] = None

    @field_validator('options', mode='before')
    @classmethod
    def parse_options_from_json_string(cls, v: Any) -> Optional[List[str]]:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except json.JSONDecodeError:
                # If it's a string but not valid JSON, return it as a single-item list or None
                # depending on desired behavior. For now, empty list for invalid JSON string.
                return []
        return v


class QuestionCreate(QuestionBase):
    pass


class QuestionUpdate(QuestionBase):
    pass


class Question(QuestionBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    owner: Optional[User] = None
    company: Optional[Company] = None

    class Config:
        from_attributes = True

class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)

class QuestionForCandidate(OrmModel):
    id: int
    text: str
    question_type: str
    subject: Optional[str] = None
    options: Optional[Union[List[str], str]] = None
    difficulty: Optional[str] = None
    category: str

    @field_serializer('options')
    def serialize_options(self, options: Optional[Union[List[str], str]], _info):
        if isinstance(options, str):
            try:
                return json.loads(options)
            except json.JSONDecodeError:
                return []
        return options

# --- Exam Schemas ---
class ExamBase(OrmModel):
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    duration_minutes: int

class ExamConductSchema(ExamBase):
    batch_id: int
    question_ids: List[int]
    passing_percentage: int = Field(70, ge=0, le=100, description="Passing percentage for the exam")

class ExamCreateRequest(BaseModel):
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    duration_minutes: int
    question_ids: List[int]
    # candidate_file is handled as UploadFile in the FastAPI endpoint directly
    # No need to declare it in the Pydantic schema for form-data

class Exam(ExamBase):
    id: int
    questions: List[Question] = [] # List of associated questions
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ConductExamPayload(BaseModel):
    batch_id: int
    start_time: datetime
    end_time: datetime
    duration_minutes: int
    question_ids: List[int]

class ExamForCandidate(OrmModel):
    id: int
    title: str
    description: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    status: str
    start_time: datetime
    end_time: datetime
    total_questions: int
    unique_exam_link: Optional[str] = None
    questions: List[QuestionForCandidate]

    @field_serializer('scheduled_at', 'start_time', 'end_time')
    def serialize_dt(self, dt: datetime, _info):
        return to_utc_iso(dt)

class ExamForCandidateWithPasswordCheck(ExamForCandidate):
    password_required: bool = False

    @field_serializer('scheduled_at', 'start_time', 'end_time')
    def serialize_dt(self, dt: datetime, _info):
        return to_utc_iso(dt)

# --- Candidate Exam Link Schemas ---
class CandidateExamLinkBase(BaseModel):
    exam_id: int
    candidate_id: int
    link_token: str
    expires_at: datetime

class CandidateExamLinkCreate(CandidateExamLinkBase):
    pass

class CandidateExamLink(CandidateExamLinkBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- Notification Schemas ---
class NotificationBase(BaseModel):
    title: str
    message: str
    type: str # e.g., 'success', 'info', 'warning', 'error'
    read: bool = False
    created_at: datetime

class Notification(NotificationBase):
    id: int
    created_at: datetime
    user_id: int

    class Config:
        from_attributes = True

# --- Email Schemas ---
class EmailRequest(BaseModel):
    subject: str
    body: str

# Schema for Upload Questions response
class UploadQuestionsResponse(BaseModel):
    message: str
    created_count: int

# Schema for submitting answers
class ExamSubmission(BaseModel):
    answers: Dict[int, str] # { question_id: selected_answer }

class BatchPasswordVerify(BaseModel):
    batch_password: str

# Schema for the result of an exam submission
class ExamResult(BaseModel):
    score: float
    passed: bool
    message: str
    correct_answers: int
    total_questions: int

class SubmittedAnswerDetail(BaseModel):
    question_text: str
    submitted_answer: Optional[str] = None
    correct_answer: Optional[str] = None
    is_correct: bool
    question_id: int

class ActivityLog(BaseModel):
    id: int
    action: str
    details: Optional[Dict[str, Any]] = None
    created_at: datetime
    user_id: Optional[int] = None

    class Config:
        from_attributes = True

class CompanyDashboardStats(BaseModel):
    total_hr_users: int
    total_batches_created: int
    total_exams_conducted: int
    total_questions: int

class CandidateResult(BaseModel):
    name: str
    email: str
    phone_number: Optional[str] = None
    score: Optional[float] = None
    status: str # e.g., 'completed', 'pending'
    submitted_at: Optional[datetime] = None
    candidate_answers: Optional[List[SubmittedAnswerDetail]] = None

    @field_serializer('submitted_at')
    def serialize_dt(self, dt: datetime, _info):
        return to_utc_iso(dt)

class ExamResultsBreakdown(BaseModel):
    passed: List[CandidateResult]
    failed: List[CandidateResult]
    not_attended: List[CandidateResult]

# --- End of file ---