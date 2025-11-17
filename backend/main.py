import sys
from pathlib import Path

# Add the project root to sys.path to allow absolute imports from backend package
# This is specifically for running from within the backend directory during development
project_root = Path(__file__).resolve().parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

import logging
import logging.handlers
import time

from backend.config import settings

# --- Advanced Logging Configuration ---
# Ensure the logs directory exists
log_dir = Path(__file__).resolve().parent.parent / "logs"
log_dir.mkdir(parents=True, exist_ok=True)

# Define a custom formatter
log_formatter = logging.Formatter(
    '%(asctime)s - %(name)s - %(levelname)s - %(process)d - %(thread)d - %(filename)s:%(lineno)d - %(funcName)s - %(message)s'
)

# Setup StreamHandler (for console output)
stream_handler = logging.StreamHandler(sys.stdout)
stream_handler.setFormatter(log_formatter)
stream_handler.setLevel(logging.INFO) # Default console level

# Setup RotatingFileHandler (for file output)
file_handler = logging.handlers.RotatingFileHandler(
    log_dir / settings.LOG_FILE_NAME,
    maxBytes=10 * 1024 * 1024,  # 10 MB
    backupCount=5,             # Keep 5 backup files
    encoding='utf-8'
)
file_handler.setFormatter(log_formatter)
file_handler.setLevel(logging.DEBUG) # Log all debug info to file

# Get the root logger and add handlers
root_logger = logging.getLogger()
root_logger.setLevel(logging.DEBUG) # Set root logger to DEBUG to capture all messages
root_logger.addHandler(stream_handler)
root_logger.addHandler(file_handler)

# Get application-specific logger
logger = logging.getLogger(__name__)

# Configure uvicorn access logger to output to our handlers
uvicorn_access_logger = logging.getLogger("uvicorn.access")
uvicorn_access_logger.handlers = [] # Clear default handlers
uvicorn_access_logger.addHandler(stream_handler)
uvicorn_access_logger.addHandler(file_handler)
uvicorn_access_logger.setLevel(logging.INFO) # Only INFO for access logs to console, DEBUG to file

# --- End Advanced Logging Configuration ---

from fastapi import Depends, FastAPI, HTTPException, status, UploadFile, File, Form, BackgroundTasks, Query, Request
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session, selectinload, subqueryload
from sqlalchemy import or_, func

from datetime import timedelta, date, datetime
import pytz
import pandas as pd
import io
import uuid
import json
from typing import List, Optional, Annotated
import math
import os
import secrets
import zipfile
import io
from fastapi.responses import FileResponse, StreamingResponse
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from pydantic_settings import BaseSettings, SettingsConfigDict

from backend import models, schemas, crud
from backend.database import SessionLocal, engine
from backend.auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_active_user,
    RoleChecker,
    ACCESS_TOKEN_EXPIRE_MINUTES)
import base64

from backend.create_initial_admin import create_admin_user_script # Corrected import name

# Ensure all models are loaded for Alembic to detect them
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="A2Z Test API",
    version="1.0.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,  # Read from .env
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# --- Middleware for Request/Response Logging ---
@app.middleware("http")
async def log_requests_middleware(request: Request, call_next):
    start_time = time.time()
    logger.info(f"Incoming Request: {request.method} {request.url.path}")
    try:
        response = await call_next(request)
        process_time = time.time() - start_time
        logger.info(f"Outgoing Response: {request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.4f}s")
    except Exception as e:
        process_time = time.time() - start_time
        logger.error(f"Request Failed: {request.method} {request.url.path} - Error: {e} - Time: {process_time:.4f}s", exc_info=True)
        raise e # Re-raise the exception after logging
    return response

# --- End Middleware ---

# Log when the application starts up and create initial users
@app.on_event("startup")
async def startup_event():
    logger.info("FastAPI application started up.")
    # db = SessionLocal()
    # try:
    #     # Create initial admin user if not exists
    #     db_user = crud.get_user_by_email(db, email=settings.INITIAL_ADMIN_EMAIL)
    #     if not db_user:
    #         logger.info(f"Creating initial admin user: {settings.INITIAL_ADMIN_EMAIL}")
    #         create_admin_user_script(settings.INITIAL_ADMIN_EMAIL, settings.INITIAL_ADMIN_PASSWORD, "Initial Admin", "admin")
    #     else:
    #         logger.debug(f"Initial admin user '{settings.INITIAL_ADMIN_EMAIL}' already exists.")

    #     # Create default admin supervisor if not exists
    #     admin_supervisor_email = "supervisor@a2ztest.com"
    #     db_supervisor = db.query(models.User).filter(models.User.email == admin_supervisor_email).first()
    #     if not db_supervisor:
    #         logger.info(f"Creating default admin supervisor: {admin_supervisor_email}")
    #         hashed_password = get_password_hash("password")
    #         db_supervisor = models.User(
    #             email=admin_supervisor_email,
    #             hashed_password=hashed_password,
    #             name="Admin Supervisor",
    #             role="admin_supervisor",
    #             is_active=True
    #         )
    #         db.add(db_supervisor)
    #         db.commit()
    #         logger.info(f"User '{admin_supervisor_email}' created.")
    #     else:
    #         logger.debug(f"Default admin supervisor '{admin_supervisor_email}' already exists.")

    # except Exception as e:
    #     logger.error(f"Error during startup user creation: {e}", exc_info=True)
    #     # It's important to rollback if an error occurs to prevent session issues
    #     db.rollback()
    # finally:
    #     db.close()


conf = ConnectionConfig(
    MAIL_USERNAME=settings.MAIL_USERNAME,
    MAIL_PASSWORD=settings.MAIL_PASSWORD,
    MAIL_FROM=settings.MAIL_FROM,
    MAIL_PORT=settings.MAIL_PORT,
    MAIL_SERVER=settings.MAIL_SERVER,
    MAIL_STARTTLS=settings.MAIL_STARTTLS,
    MAIL_SSL_TLS=settings.MAIL_SSL_TLS,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True,
    TEMPLATE_FOLDER=Path(__file__).parent / 'templates'
)

fm = FastMail(conf)

# Ensure the main uploads directory exists and mount it
os.makedirs("uploads", exist_ok=True)
logger.info("Mounting /uploads directory.")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# QR code directory and static mount removed (no longer used)

# CORS Middleware
origins = settings.CORS_ORIGINS

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=origins,
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


async def send_exam_invitation_and_log(
    mailer: FastMail,
    message: MessageSchema,
    details: dict,
):
    """Opens its own DB session because this runs in a background task.
    """
    db = SessionLocal()
    try:
        logger.debug(f"Attempting to send email via FastMail to: {message.recipients}")
        await mailer.send_message(message)
        logger.debug(f"FastMail reported successful send to: {message.recipients}")
        activity = models.ActivityLog(action="email_sent", details=details, user_id=None)
        db.add(activity)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.error(f"FastMail failed to send email to {message.recipients}: {exc}", exc_info=True)
        fail_details = {**details, "error": str(exc)}
        activity = models.ActivityLog(action="email_failed", details=fail_details, user_id=None)
        db.add(activity)
        db.commit()
    finally:
        db.close()

async def get_mail_config_for_company(company: models.Company, default_conf: ConnectionConfig) -> FastMail:
    """Return a mailer that always uses the global/default email configuration.

    This disables per-company SMTP settings so that all outgoing emails are
    delivered via a single platform-managed sender. The "company" argument is
    intentionally ignored.
    """
    logger.debug(
        f"Using default platform mail configuration for company "
        f"{getattr(company, 'id', 'N/A')}"
    )
    logger.debug(f"get_mail_config_for_company using: SERVER={settings.MAIL_SERVER}, FROM={settings.MAIL_FROM}")
    return FastMail(default_conf)


@app.post("/conduct-exam/", status_code=status.HTTP_200_OK)
async def conduct_exam_for_batch(
    exam_data: schemas.ExamConductSchema,
    background_tasks: BackgroundTasks,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["hr", "admin", "admin_supervisor"]))],
):
    company_id = current_user.company_id
    if current_user.role == "hr" and not company_id:
        raise HTTPException(status_code=403, detail="HR user is not associated with a company.")

    # Fetch the company to get email settings
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")

    # Get the correct mailer instance (company-specific or default)
    mailer = await get_mail_config_for_company(company, conf)

    # Fetch the batch and its candidates
    batch = db.query(models.Batch).options(selectinload(models.Batch.candidates)).filter(models.Batch.id == exam_data.batch_id, models.Batch.company_id == company_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found for this company.")
    if not batch.candidates:
        raise HTTPException(status_code=400, detail="This batch has no candidates.")

    # Fetch the questions to be included in the exam
    questions = db.query(models.Question).filter(models.Question.id.in_(exam_data.question_ids)).all()
    if len(questions) != len(exam_data.question_ids):
        raise HTTPException(status_code=400, detail="One or more selected questions are invalid.")

    # Create a single exam for the entire batch
    db_exam = crud.create_exam_for_batch(
            db=db,
        user_id=current_user.id,
            batch_id=batch.id,
            company_id=company.id,
        title=exam_data.title,
        description=exam_data.description,
            start_time=exam_data.start_time,
            end_time=exam_data.end_time,
            duration_minutes=exam_data.duration_minutes,
            question_ids=[q.id for q in questions],
            passing_percentage=exam_data.passing_percentage,
    )

    ist = pytz.timezone('Asia/Kolkata')
    for candidate in batch.candidates:
        exam_token = secrets.token_urlsafe(32)
        exam_link = f"{settings.EXAM_FRONTEND_URL}/exam/take/{exam_token}"
        logger.debug(f"DEBUG: Exam Link generated with EXAM_FRONTEND_URL: {settings.EXAM_FRONTEND_URL}") # Added debug print
        registration_code = f"RID-{uuid.uuid4().hex[:8].upper()}"

        # QR code generation removed; candidates will use the unique link directly

        # Create a unique link for each candidate to the single exam
        crud.create_candidate_exam_link(
            db=db,
            exam_id=db_exam.id,
            candidate_id=candidate.id,
            link_token=exam_token,
            expires_at=exam_data.end_time,
        )
        
        message = MessageSchema(
            subject=f"Invitation to Online Exam: {db_exam.title}",
            recipients=[candidate.email],
            body=f"""
            <p>Dear {candidate.name},</p>
            <p>We are pleased to invite you to take an online assessment for the <strong>{batch.title}</strong> position at <strong>{company.name}</strong>. This is an important step in our evaluation process, and we appreciate your interest in joining our team.</p>
            <p>Please use the following unique link to access your exam:</p>
            <p><a href='{exam_link}' style='color: #1a73e8; text-decoration: none; font-weight: bold;'>{exam_link}</a></p>
            <p>Your Registration ID: <strong>{registration_code}</strong></p>
            <p>The exam will be available from <strong>{exam_data.start_time.astimezone(ist).strftime('%Y-%m-%d %I:%M %p')}</strong> to <strong>{exam_data.end_time.astimezone(ist).strftime('%Y-%m-%d %I:%M %p')} IST</strong>. Please ensure you complete it within this timeframe.</p>
            <p>We wish you the very best of luck!</p>
            <br>
            <p>Best regards,</p>
            <p><strong>The {company.name} Team</strong></p>
            <hr>
            <p style='font-size: 0.8em; color: #666;'>
                <strong>Disclaimer:</strong> This email and any attachments are confidential and intended solely for the use of the individual to whom it is addressed. If you have received this email in error, please notify the sender immediately and delete this email from your system. Unauthorized use, disclosure, or copying is strictly prohibited.
            </p>
            """,
            subtype="html"
        )
        
        # Send the email and log per-recipient success/failure
        background_tasks.add_task(
            send_exam_invitation_and_log,
            mailer,
            message,
            {
                "event": "exam_invitation",
                "exam_id": db_exam.id,
                "batch_id": batch.id,
                "candidate_id": candidate.id,
                "candidate_email": candidate.email,
            },
        )

    # Log a single activity that email invitations were queued for this batch
    try:
        log_details = {
            "batch_id": batch.id,
            "batch_title": batch.title,
            "exam_id": db_exam.id,
            "candidate_count": len(batch.candidates),
            "company_id": company.id,
        }
        activity_log = models.ActivityLog(
            action="exam_invitations_queued",
            details=log_details,
            user_id=current_user.id,
        )
        db.add(activity_log)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to write activity log for exam_invitations_queued")

    return {"message": f"Exam scheduled successfully for batch '{batch.title}'. Invitation emails are being sent."}

def get_ist_time():
    return datetime.now(pytz.timezone('Asia/Kolkata')).replace(tzinfo=None)

# A simple endpoint to check if the server is running
@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: Annotated[Session, Depends(get_db)]):
    user = db.query(models.User).options(selectinload(models.User.company)).filter(models.User.email == form_data.username).first()
    
    logger.debug(f"Login attempt for email: {form_data.username}")
    if user:
        logger.debug(f"User found in DB. Hashed password from DB: {user.hashed_password}")
        logger.debug(f"Plain password provided: {form_data.password}")
        is_verified = verify_password(form_data.password, user.hashed_password)
        logger.debug(f"Password verification result: {is_verified}")
    else:
        logger.debug(f"User {form_data.username} not found in database.")
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        logger.warning(f"Authentication failed for user: {form_data.username}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Include user roles and other details in the token
    company_data = None
    if user.company:
        company_data = {
            "id": user.company.id,
            "name": user.company.name,
            "logo_url": user.company.logo_url
        }

    token_data = {
        "sub": user.email,
        "roles": [user.role], # Corrected: Removed .value as role is a string
        "id": str(user.id),
        "name": user.name,
        "company_id": str(user.company_id) if user.company_id else None,
        "company": company_data
    }
    
    access_token = create_access_token(
        data=token_data, expires_delta=access_token_expires
    )
    logger.info(f"Successfully authenticated user: {form_data.username}")
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/me/", response_model=schemas.User)
async def read_users_me(current_user: Annotated[models.User, Depends(get_current_active_user)]):
    return current_user

@app.put("/me/password", status_code=status.HTTP_200_OK)
async def change_password(
    password_change: schemas.PasswordChange,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    if not verify_password(password_change.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    current_user.hashed_password = get_password_hash(password_change.new_password)
    db.commit()
    
    return {"message": "Password updated successfully"}

@app.post("/companies/", response_model=schemas.Company, status_code=status.HTTP_201_CREATED)
def create_company(
    db: Annotated[Session, Depends(get_db)],
    current_admin_user: Annotated[models.User, Depends(RoleChecker(["admin"]))],
    name: str = Form(...),
    address: Optional[str] = Form(None),
    contact_email: str = Form(...),
    phone_number: Optional[str] = Form(None),
    initial_user_password: str = Form(..., min_length=6),
    logo: Optional[UploadFile] = File(None),
):
    existing_company = db.query(models.Company).filter(models.Company.name == name).first()
    if existing_company:
        raise HTTPException(status_code=400, detail="Company with this name already exists")
        
    existing_user = db.query(models.User).filter(models.User.email == contact_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="A user with this email already exists. Please use a different email.")

    logo_url = None
    if logo:
        # Ensure the uploads directory exists
        upload_dir = "uploads/logos"
        os.makedirs(upload_dir, exist_ok=True)
        
        # Generate a unique filename
        file_extension = logo.filename.split(".")[-1]
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        file_path = os.path.join(upload_dir, unique_filename)
        
        # Save the file
        with open(file_path, "wb") as buffer:
            buffer.write(logo.file.read())
        logo_url = f"/uploads/logos/{unique_filename}"

    hashed_password = get_password_hash(initial_user_password)
    
    db_company = models.Company(
        name=name,
        address=address,
        contact_email=contact_email,
        phone_number=phone_number,
        logo_url=logo_url
    )
    db.add(db_company)
    db.commit()
    db.refresh(db_company)

    # Create initial HR user for the company
    initial_hr_user = models.User(
        email=contact_email,
        hashed_password=hashed_password,
        name=name, # Using company name as HR user's name
        role="company", # The initial user for a company is typically a 'company' admin
        company_id=db_company.id,
        is_active=True
    )
    db.add(initial_hr_user)
    db.commit()
    db.refresh(initial_hr_user)

    return db_company

@app.get("/companies/", response_model=list[schemas.Company])
def read_companies(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "hr", "candidate"]))],
    request: Request
):
    logger.debug(f"Entering read_companies for user: {current_user.email}, role: {current_user.role}")
    logger.debug(f"Request Headers: {request.headers}")
    # Admins see all companies, HRs and candidates only see their own company
    if current_user.role == "admin":
        companies = db.query(models.Company).all()
        logger.debug(f"Admin user fetching {len(companies)} companies.")
    else:
        if not current_user.company_id:
            logger.debug(f"User {current_user.email} (role: {current_user.role}) not associated with a company.")
            raise HTTPException(status_code=400, detail="User is not associated with a company.")
        companies = db.query(models.Company).filter(models.Company.id == current_user.company_id).all()
        logger.debug(f"HR/Candidate user fetching {len(companies)} companies for company_id: {current_user.company_id}.")
    logger.debug(f"Returning {len(companies)} companies as JSON.")
    return companies


@app.delete("/companies/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_company(
    company_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin"]))],
):
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")

    # Optionally: cascade delete checks or prevent delete if users/batches exist
    # For now, perform delete and rely on FK constraints
    db.delete(company)
    db.commit()
    return


@app.get("/company/settings", response_model=schemas.CompanyEmailSettings)
async def get_company_email_settings(
    current_user: Annotated[models.User, Depends(RoleChecker(["company", "hr"]))],
    db: Annotated[Session, Depends(get_db)],
):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="User is not associated with a company.")
    
    company = db.query(models.Company).filter(models.Company.id == current_user.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")
    
    # Return encrypted fields as None or decrypted if necessary (but usually not sent back raw)
    # For simplicity, returning them as they are in the model, Pydantic will handle decryption if configured.
    return schemas.CompanyEmailSettings.model_validate(company)

@app.put("/company/settings", response_model=schemas.CompanyEmailSettings)
async def update_company_email_settings(
    settings_data: schemas.CompanyEmailSettingsUpdate,
    current_user: Annotated[models.User, Depends(RoleChecker(["company", "hr"]))],
    db: Annotated[Session, Depends(get_db)],
):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="User is not associated with a company.")
    
    company = db.query(models.Company).filter(models.Company.id == current_user.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")
    
    update_data = settings_data.model_dump(exclude_unset=True)
    
    # Handle password encryption if provided
    if "mail_password" in update_data and update_data["mail_password"] is not None:
        # Assuming you have an encryption utility, otherwise store as plain text (NOT RECOMMENDED)
        # For now, let's assume EncryptedType handles this on assignment
        company.mail_password = update_data["mail_password"]
    
    for field, value in update_data.items():
        if field != "mail_password": # Password handled separately
            setattr(company, field, value)
            
    db.add(company)
    db.commit()
    db.refresh(company)
    
    return schemas.CompanyEmailSettings.model_validate(company)

@app.get("/dashboard/hr/stats", response_model=schemas.DashboardStats)
async def get_hr_dashboard_stats(
    current_hr_user: Annotated[models.User, Depends(RoleChecker(["hr", "admin"]))],
    db: Annotated[Session, Depends(get_db)],
):
    company_id = current_hr_user.company_id
    if current_hr_user.role == "hr" and not company_id:
        raise HTTPException(status_code=400, detail="HR user must be associated with a company.")

    # Count active batches
    active_batches = db.query(models.Batch).filter(
        models.Batch.company_id == company_id,
        # Add any criteria for "active" batches, e.g., exams not yet ended
        models.Batch.exams.any(models.Exam.end_time >= func.now())
    ).count()

    # Count total candidates in batches belonging to the company
    total_candidates = db.query(func.count(func.distinct(models.User.id)))\
        .join(models.BatchCandidateAssociation)\
        .join(models.Batch)\
        .filter(
            models.Batch.company_id == company_id
        ).scalar() or 0
    
    # Correctly count the number of unique exams that have had at least one submission
    exams_conducted = db.query(func.count(func.distinct(models.CandidateExamLink.exam_id)))\
        .join(models.Exam)\
        .filter(
            models.Exam.company_id == company_id,
            models.CandidateExamLink.status == 'completed'
        ).scalar() or 0

    # Correctly calculate average score from all completed individual attempts
    completed_links = db.query(models.CandidateExamLink).join(models.Exam).filter(
        models.Exam.company_id == company_id,
        models.CandidateExamLink.status == 'completed',
        models.CandidateExamLink.score.isnot(None)
    ).all()
    
    total_score = sum(link.score for link in completed_links if link.score is not None)
    num_scores = len(completed_links)
    average_score = (total_score / num_scores) if num_scores > 0 else 0.0

    # 7-day deltas for dynamic UI
    seven_days_ago = func.now() - func.cast(7, models.Integer)  # fallback; better with text('interval') in PG
    # Since SQLAlchemy func for intervals differs per DB, compute recent counts with simple time filters where available
    batches_created_last_7_days = db.query(models.Batch).filter(
        models.Batch.company_id == company_id,
        models.Batch.created_at >= func.now() - func.cast(7 * 24 * 60 * 60, models.Integer) # generic fallback
    ).count()

    new_candidates_last_7_days = db.query(func.count(func.distinct(models.User.id)))\
        .join(models.BatchCandidateAssociation)\
        .join(models.Batch)\
        .filter(
            models.Batch.company_id == company_id,
            models.Batch.created_at >= func.now() - func.cast(7 * 24 * 60 * 60, models.Integer)
        ).scalar() or 0

    completed_attempts_last_7_days = db.query(models.CandidateExamLink).join(models.Exam).filter(
        models.Exam.company_id == company_id,
        models.CandidateExamLink.status == 'completed',
        models.CandidateExamLink.submitted_at.isnot(None)
    ).count()

    return {
        "active_batches": active_batches,
        "total_candidates": total_candidates,
        "exams_conducted": exams_conducted,
        "average_score": average_score,
        "batches_created_last_7_days": batches_created_last_7_days,
        "new_candidates_last_7_days": new_candidates_last_7_days,
        "completed_attempts_last_7_days": completed_attempts_last_7_days,
        "average_score_last_7_days": average_score, # reuse overall until exact windowed calc is needed
    }

@app.post("/batches/", response_model=schemas.Batch, status_code=status.HTTP_201_CREATED)
async def create_batch(
    title: Annotated[str, Form()],
    batch_password: Annotated[str, Form()],
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "hr"]))],
    candidate_file: UploadFile = File(...),
    description: Annotated[Optional[str], Form()] = None,
):
    company_id = current_user.company_id
    if current_user.role == "hr" and not company_id:
            raise HTTPException(status_code=400, detail="HR user must be associated with a company.")

    hashed_batch_password = get_password_hash(batch_password)

    db_batch = models.Batch(
        title=title,
        description=description,
        company_id=company_id,
        batch_password=hashed_batch_password
    )
    db.add(db_batch)
    db.commit()
    db.refresh(db_batch)

    candidate_responses = []
    try:
        content = await candidate_file.read()
        if candidate_file.filename.endswith('.csv'):
            # Explicitly decode content for CSV files
            df = pd.read_csv(io.StringIO(content.decode('utf-8')))
        elif candidate_file.filename.endswith('.xlsx'):
            df = pd.read_excel(io.BytesIO(content))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Please upload a CSV or XLSX file.")

        # Normalize column names to lowercase and replace spaces with underscores
        df.columns = df.columns.str.lower().str.replace(' ', '_')

        # Only these columns are required; any other columns (e.g., location, qualification) are ignored
        required_columns = ['name', 'email', 'phone_number']
        if not all(col in df.columns for col in required_columns):
            raise HTTPException(status_code=400, detail=f"Missing required columns. Ensure {', '.join(required_columns)} are present.")

        for _, row in df.iterrows():
            candidate_email = row['email']
            # reg_id is optional; use if present, otherwise leave as None
            candidate_reg_id = row['reg_id'] if 'reg_id' in df.columns else None
            
            candidate_user = db.query(models.User).filter(models.User.email == candidate_email).first()

            if candidate_user:
                # Update existing user with reg_id if not already set
                if not candidate_user.reg_id:
                    candidate_user.reg_id = candidate_reg_id
                    db.add(candidate_user) # Mark for update
                    db.commit()
                    db.refresh(candidate_user)
            else:
                hashed_password = get_password_hash("password123")
                candidate_user = models.User(
                    email=candidate_email,
                    hashed_password=hashed_password,
                    name=row['name'],
                    role="candidate",
                    company_id=company_id,
                    phone_number=row['phone_number'],
                    reg_id=candidate_reg_id, # Optional registration ID
                    is_active=True
                )
                db.add(candidate_user)
                db.commit()
                db.refresh(candidate_user)
            
            if candidate_user not in db_batch.candidates:
                db_batch.candidates.append(candidate_user)
            
            candidate_responses.append(schemas.User.model_validate(candidate_user))

        db.commit()
        db.refresh(db_batch)

        # Log the activity
        company_name = db.query(models.Company.name).filter(models.Company.id == company_id).scalar()
        log_details = {
            "batch_title": db_batch.title, 
            "batch_id": db_batch.id, 
            "company_name": company_name or "N/A",
            "user_id": current_user.id # Added user_id to log details
        }
        activity_log = models.ActivityLog(
            action="batch_created",
            details=log_details,
            user_id=current_user.id
        )
        db.add(activity_log)
        db.commit()

        logger.info(f"Batch '{db_batch.title}' created by user {current_user.email} (ID: {current_user.id}).") # Added this log

        return db_batch
        
    except Exception as e:
        logger.exception("Error during batch creation:") # Converted print to logger
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create batch or process candidates: {str(e)}")

@app.get("/batches/", response_model=List[schemas.Batch])
async def get_batches(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "hr"]))]
):
    batches = db.query(models.Batch).options(selectinload(models.Batch.candidates), selectinload(models.Batch.exams)).filter(models.Batch.company_id == current_user.company_id).all()
    return batches

    # Base query for batches
    query = db.query(models.Batch)

    # For HR users, only show batches from their company
    if current_user.role == "hr" and current_user.company_id:
        query = query.filter(models.Batch.company_id == current_user.company_id)
    
    # Filter out batches that already have exams scheduled
    # if scheduled_batch_ids: # This variable is not defined in this scope
    #     query = query.filter(models.Batch.id.notin_(scheduled_batch_ids))
    
    return query.order_by(models.Batch.created_at.desc()).all()


@app.get("/questions/", response_model=List[schemas.Question])
def get_questions(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor", "hr", "company"]))],
    category: Optional[str] = Query(default=None, description="Filter by category, e.g., IT or Non-IT"),
    difficulty: Optional[str] = Query(default=None, description="Filter by difficulty"),
    question_type: Optional[str] = Query(default=None, description="Filter by question_type"),
    search: Optional[str] = Query(default=None, description="Search in text or subject"),
    limit: int = Query(default=200, ge=1, le=1000, description="Max items to return"),
    offset: int = Query(default=0, ge=0, description="Items to skip for pagination"),
    created_by_user_id: Optional[int] = Query(default=None, description="For admin_supervisor scoped queries"),
):
    logger.debug(f"Current user role in get_questions: {current_user.role}")
    if current_user.role in ["admin", "admin_supervisor"]:
        query = db.query(models.Question)
        # Optional scope: created_by_user_id
        if created_by_user_id:
            query = query.filter(models.Question.created_by_user_id == created_by_user_id)
        # Apply filters
        if category:
            query = query.filter(models.Question.category == category)
        if difficulty:
            query = query.filter(models.Question.difficulty == difficulty)
        if question_type:
            query = query.filter(models.Question.question_type == question_type)
        if search:
            like = f"%{search}%"
            query = query.filter(or_(models.Question.text.ilike(like), models.Question.subject.ilike(like)))
        questions = query.order_by(models.Question.created_at.desc()).offset(offset).limit(limit).all()
        logger.debug(f"Admin/Supervisor fetching {len(questions)} questions.")
        return questions
    else:  # hr or company
        logger.debug(f"HR/Company user {current_user.id} (email: {current_user.email}) from company {current_user.company_id}")
        admin_users = db.query(models.User).filter(models.User.role.in_(["admin", "admin_supervisor"])).all()
        admin_ids = [user.id for user in admin_users]
        logger.debug(f"Admin IDs: {admin_ids}")

        query = db.query(models.Question).filter(
            or_(
                models.Question.company_id == current_user.company_id,
                models.Question.company_id == None,  # Global questions
                models.Question.created_by_user_id.in_(admin_ids)
            )
        )
        # Apply optional filters
        if category:
            query = query.filter(models.Question.category == category)
        if difficulty:
            query = query.filter(models.Question.difficulty == difficulty)
        if question_type:
            query = query.filter(models.Question.question_type == question_type)
        if search:
            like = f"%{search}%"
            query = query.filter(or_(models.Question.text.ilike(like), models.Question.subject.ilike(like)))
        
        # To see the generated SQL
        # from sqlalchemy.dialects import postgresql
        # logger.debug(query.statement.compile(dialect=postgresql.postgresql.dialect()))

        questions = query.order_by(models.Question.created_at.desc()).offset(offset).limit(limit).all()
        logger.debug(f"Found {len(questions)} questions for user {current_user.id}.")
        # Debugging: Print options for the first question to see its type
        if questions and len(questions) > 0:
            first_question = questions[0]
            logger.debug(f"First question's options (type: {type(first_question.options)}): {first_question.options}")
        return questions

@app.post("/questions/", response_model=schemas.Question, status_code=status.HTTP_201_CREATED)
async def create_question(
    question: schemas.QuestionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor", "hr", "company"]))],
):
    """
    Creates a new question.
    - Questions from Admin/Supervisor are global (company_id is None).
    - Questions from HR/Company are tied to their company.
    """
    company_id = None  # Default to global
    if current_user.role in ['hr', 'company']:
        if not current_user.company_id:
            raise HTTPException(status_code=403, detail=f"User with role '{current_user.role}' must be associated with a company.")
        company_id = current_user.company_id

    db_question = models.Question(
        **question.model_dump(),
        created_by_user_id=current_user.id,
        company_id=company_id
    )
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    return db_question

@app.post("/questions/upload/", response_model=schemas.UploadQuestionsResponse, status_code=status.HTTP_200_OK)
async def upload_questions(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor", "hr", "company"]))],
    file: UploadFile = File(...),
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload a CSV.")

    company_id = None  # Default to global
    # Assign company_id only if the user is not an admin/supervisor
    if current_user.role in ['hr', 'company']:
        if not current_user.company_id:
            raise HTTPException(status_code=403, detail=f"User with role '{current_user.role}' must be associated with a company to upload questions.")
        company_id = current_user.company_id

    content = await file.read()
    logger.debug(f"Received file content length: {len(content)} bytes")

    try:
        df = pd.read_csv(io.StringIO(content.decode('utf-8')))
    except Exception as e:
        logger.error(f"Error reading CSV file with pandas: {e}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV file. Please ensure it's valid and UTF-8 encoded. Error: {e}")

    # Normalize column names
    df.columns = df.columns.str.lower().str.replace(' ', '_')
    # Lenient header mapping for simple templates
    if 'question_type' not in df.columns and 'type' in df.columns:
        df.rename(columns={'type': 'question_type'}, inplace=True)
    if 'correct_answer' not in df.columns and 'answer' in df.columns:
        df.rename(columns={'answer': 'correct_answer'}, inplace=True)

    # Expected columns and their types for validation
    # Accept a minimal set; others are optional with defaults
    minimal_required = ['text', 'question_type']
    for req in minimal_required:
        if req not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing required column: {req}")
    # Backfill optional columns
    if 'category' not in df.columns:
        df['category'] = 'IT'
    if 'difficulty' not in df.columns:
        df['difficulty'] = 'Easy'
    if 'subject' not in df.columns:
        df['subject'] = None
    # If options not provided but option_a... columns exist, build options list
    if 'options' not in df.columns:
        option_cols = [c for c in df.columns if c in ['option_a','option_b','option_c','option_d','option_e']]
        if option_cols:
            df['options'] = df[option_cols].apply(lambda r: [v for v in r.tolist() if isinstance(v, str) and v.strip() != '' ], axis=1)
        else:
            df['options'] = None

    created_count = 0
    skipped_count = 0
    errors = []

    def parse_options_cell(value):
        if value is None:
            return None
        if isinstance(value, float) and math.isnan(value):
            return None
        if isinstance(value, list):
            return value
        # Coerce to string for parsing
        s = str(value)
        if s.strip() == '' or s.strip().lower() == 'nan':
            return None
        # Try JSON first
        try:
            parsed = json.loads(s.replace("'", '"'))
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        # Try common delimiters |, ;, \n, ,
        for sep in ['|', '\n', ';', ',']:
            if sep in s:
                items = [part.strip() for part in s.split(sep) if part.strip()]
                if items:
                    return items
        return [s]

    for index, row in df.iterrows():
        try:
            options_list = parse_options_cell(row.get('options'))

            question_data = schemas.QuestionCreate(
                text=str(row['text']).strip(),
                question_type=str(row['question_type']).strip(),
                category=str(row['category']).strip(),
                subject=(str(row['subject']).strip() if pd.notna(row['subject']) else None),
                difficulty=(str(row['difficulty']).strip() if pd.notna(row['difficulty']) else "Easy"),
                options=options_list,
                correct_answer=(str(row['correct_answer']).strip() if 'correct_answer' in df.columns and pd.notna(row['correct_answer']) else None)
            )
            
            db_question = models.Question(
                **question_data.model_dump(),
                created_by_user_id=current_user.id,
                company_id=company_id
            )
            db.add(db_question)
            db.commit()
            db.refresh(db_question)
            created_count += 1
        except Exception as e:
            db.rollback() # Rollback changes for this question
            errors.append(f"Row {index + 2}: {e}") # +2 for header and 0-index

    if errors:
        logger.error(f"Successfully created {created_count} questions, but encountered errors for {len(errors)} rows. Errors: {'; '.join(errors)}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Successfully created {created_count} questions, but encountered errors for {len(errors)} rows. Errors: {'; '.join(errors)}")
    
    logger.info(f"Successfully uploaded {created_count} questions by user {current_user.email}.")
    return {"message": f"Successfully uploaded {created_count} questions.", "created_count": created_count}


@app.delete("/batches/{batch_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_batch(
    batch_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "hr"]))]
):
    batch = db.query(models.Batch).filter(models.Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found.")
    
    # Ensure user has permission to delete this batch (e.g., belongs to their company or is admin)
    if current_user.role == "hr" and batch.company_id != current_user.company_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this batch.")

    db.delete(batch)
    db.commit()
    return

@app.get("/exam/verify/{token}", response_model=schemas.ExamForCandidateWithPasswordCheck)
async def verify_exam_token(token: str, db: Session = Depends(get_db)):
    candidate_link = db.query(models.CandidateExamLink).filter(models.CandidateExamLink.link_token == token).first()
    if not candidate_link:
        raise HTTPException(status_code=404, detail="Exam link not found or invalid.")

    exam = db.query(models.Exam).options(selectinload(models.Exam.questions)).filter(models.Exam.id == candidate_link.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Associated exam not found.")

    # Check if the exam has a batch password associated with its batch
    batch = db.query(models.Batch).filter(models.Batch.id == exam.batch_id).first()
    password_required = False
    if batch and batch.batch_password:
        password_required = True

    # The Pydantic model `QuestionForCandidate` will handle serialization, including parsing the options JSON string.
    questions_for_candidate = [schemas.QuestionForCandidate.model_validate(q) for q in exam.questions]

    # Record that the invitation link was opened (for HR visibility)
    try:
        batch = db.query(models.Batch).filter(models.Batch.id == exam.batch_id).first()
        log_details = {
            "exam_id": exam.id,
            "batch_id": batch.id if batch else None,
            "candidate_id": candidate_link.candidate_id,
        }
        activity_log = models.ActivityLog(
            action="candidate_link_opened",
            details=log_details,
            user_id=None,
        )
        db.add(activity_log)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to log candidate_link_opened activity")

    # Construct ExamForCandidateWithPasswordCheck schema
    exam_for_candidate_with_password_check = schemas.ExamForCandidateWithPasswordCheck(
        id=exam.id,
        title=exam.title,
        description=exam.description,
        scheduled_at=exam.scheduled_at,
        duration_minutes=exam.duration_minutes,
        status=exam.status,
        start_time=exam.start_time,
        end_time=exam.end_time,
        total_questions=exam.total_questions,
        unique_exam_link=candidate_link.link_token, # This is the link_token, not the full URL
        questions=questions_for_candidate,
        password_required=password_required
    )

    return exam_for_candidate_with_password_check

@app.post("/exam/submit/{token}", response_model=schemas.ExamResult)
async def submit_exam(
    token: str,
    submission: schemas.ExamSubmission,
    db: Session = Depends(get_db),
    background_tasks: BackgroundTasks = None,
):
    candidate_link = db.query(models.CandidateExamLink).filter(models.CandidateExamLink.link_token == token).first()
    if not candidate_link:
        raise HTTPException(status_code=404, detail="Exam link not found or invalid.")

    if candidate_link.status == "completed":
        raise HTTPException(status_code=400, detail="Exam already submitted.")

    exam = db.query(models.Exam).filter(models.Exam.id == candidate_link.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Associated exam not found.")

    # Mark exam as started if it was pending
    if candidate_link.status == "pending":
        candidate_link.status = "started"
        db.add(candidate_link)
        db.commit()
        db.refresh(candidate_link)

    # Check if exam submission is within the allowed time frame (optional, based on your logic)
    # if datetime.now() > exam.end_time:
    #     raise HTTPException(status_code=400, detail="Exam submission time has expired.")

    correct_answers_count = 0
    total_questions = len(exam.questions)
    
    candidate_answers_detail = []

    for question_id, submitted_answer in submission.answers.items():
        question = db.query(models.Question).filter(models.Question.id == question_id).first()
        if question:
            is_correct = False
            if question.correct_answer and submitted_answer:
                # Case-insensitive and whitespace-stripped comparison
                if question.question_type == "multiple_choice":
                    # For multiple choice, compare directly
                    if submitted_answer.strip().lower() == question.correct_answer.strip().lower():
                        correct_answers_count += 1
                        is_correct = True
                elif question.question_type == "true_false":
                    # For true/false, compare as boolean
                    if str(submitted_answer).lower() == str(question.correct_answer).lower():
                        correct_answers_count += 1
                        is_correct = True
                else:
                    # For short answer/others, check if submitted answer is 'contained' or exactly matches
                    if submitted_answer.strip().lower() == question.correct_answer.strip().lower():
                        correct_answers_count += 1
                        is_correct = True
            
            candidate_answers_detail.append(schemas.SubmittedAnswerDetail(
                question_id=question.id,
                question_text=question.text,
                submitted_answer=submitted_answer,
                correct_answer=question.correct_answer,
                is_correct=is_correct
            ))

    score = (correct_answers_count / total_questions) * 100 if total_questions > 0 else 0

    candidate_link.score = score
    candidate_link.status = "completed"
    candidate_link.submitted_at = datetime.now()
    candidate_link.candidate_answers = json.dumps([ans.model_dump() for ans in candidate_answers_detail]) # Store answers as JSON
    db.add(candidate_link)
    db.commit()
    db.refresh(candidate_link)

    passed = score >= exam.passing_percentage
    if passed:
        message = "Congratulations! You have cleared this round, for the next round of selection HR will contact you soon."
    else:
        message = "Sorry, you have not been selected for the internship. Better luck for the future."

    # The email sending logic has been removed as per the requirement.

    return schemas.ExamResult(
        score=score,
        passed=passed,
        message=message,
        correct_answers=correct_answers_count,
        total_questions=total_questions
    )

@app.post("/exam/verify-batch-password/{token}", status_code=status.HTTP_200_OK)
async def verify_batch_password(
    token: str,
    password_data: schemas.BatchPasswordVerify,
    db: Session = Depends(get_db)
):
    candidate_link = db.query(models.CandidateExamLink).filter(models.CandidateExamLink.link_token == token).first()
    if not candidate_link:
        raise HTTPException(status_code=404, detail="Exam link not found or invalid.")

    exam = db.query(models.Exam).filter(models.Exam.id == candidate_link.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Associated exam not found.")
    
    batch = db.query(models.Batch).filter(models.Batch.id == exam.batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Associated batch not found.")

    if batch.batch_password and verify_password(password_data.batch_password, batch.batch_password):
        return {"access_granted": True, "message": "Batch password verified."}
    else:
        raise HTTPException(status_code=401, detail="Incorrect batch password.")

@app.get("/exam/{exam_id}/results", response_model=schemas.ExamResultsBreakdown)
def get_exam_results(
    exam_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["hr", "admin", "company"]))]
):
    exam = db.query(models.Exam).filter(models.Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found.")

    # Filter by company_id for HR/Company users
    if current_user.role in ["hr", "company"] and exam.company_id != current_user.company_id:
        raise HTTPException(status_code=403, detail="Not authorized to view results for this exam.")

    # Fetch all candidate links for this exam, eagerly load candidate details
    candidate_links = db.query(models.CandidateExamLink)\
                        .options(selectinload(models.CandidateExamLink.candidate))\
                        .filter(models.CandidateExamLink.exam_id == exam_id).all()

    passed_candidates = []
    failed_candidates = []
    not_attended_candidates = []

    for link in candidate_links:
        candidate_result = schemas.CandidateResult(
            name=link.candidate.name,
            email=link.candidate.email,
            phone_number=link.candidate.phone_number,
            score=link.score,
            status=link.status,
            submitted_at=link.submitted_at,
            candidate_answers=json.loads(link.candidate_answers) if link.candidate_answers else None # Deserialize answers
        )
        if link.status == "completed":
            if link.score is not None and link.score >= exam.passing_percentage:
                passed_candidates.append(candidate_result)
            else:
                failed_candidates.append(candidate_result)
        else:
            not_attended_candidates.append(candidate_result)
    
    return schemas.ExamResultsBreakdown(
        passed=passed_candidates,
        failed=failed_candidates,
        not_attended=not_attended_candidates
    )

@app.get("/check-email/", status_code=status.HTTP_200_OK)
def check_email_exists(email: str, db: Annotated[Session, Depends(get_db)]):
    user = db.query(models.User).filter(models.User.email == email).first()
    if user:
        return {"exists": True}
    return {"exists": False}

@app.get("/dashboard/admin/recent-activities", response_model=List[schemas.ActivityLog])
def get_recent_activities(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin"]))],
    limit: int = 5
):
    activities = db.query(models.ActivityLog).order_by(models.ActivityLog.created_at.desc()).limit(limit).all()
    return activities

@app.get("/activity/email-sends", response_model=List[schemas.ActivityLog])
def get_email_send_activity(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "hr", "company"]))],
    limit: int = 20,
):
    """Return recent email-related activity for the requesting user's company.

    Shows entries such as exam invitation emails being queued.
    """
    query = db.query(models.ActivityLog).filter(
        models.ActivityLog.action.in_([
            "exam_invitations_queued",
            "email_sent",
            "email_failed",
            "candidate_link_opened",
        ])  # extendable
    )

    if current_user.role in ["hr", "company"] and current_user.company_id:
        # Filter to user's company
        query = query.filter((models.ActivityLog.details["company_id"].as_integer() == current_user.company_id))

    activities = query.order_by(models.ActivityLog.created_at.desc()).limit(limit).all()
    return activities

@app.get("/logs/download", status_code=status.HTTP_200_OK)
async def download_logs(
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor"]))]
):
    """Downloads all application log files as a ZIP archive.

    This endpoint is restricted to 'admin' and 'admin_supervisor' roles.
    """
    log_dir = Path(__file__).resolve().parent.parent / "logs"
    if not log_dir.is_dir():
        raise HTTPException(status_code=404, detail="Log directory not found.")

    # Create a BytesIO object to store the zip file in memory
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
        for log_file in log_dir.iterdir():
            if log_file.is_file():
                zip_file.write(log_file, arcname=log_file.name)
    
    # Reset buffer position to the beginning
    zip_buffer.seek(0)

    return StreamingResponse(
        zip_buffer,
        media_type="application/x-zip-compressed",
        headers={
            "Content-Disposition": "attachment; filename=application_logs.zip"
        }
    )

@app.post("/company/hrs", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def create_hr_user(
    hr_data: schemas.UserCreateHR,
    db: Annotated[Session, Depends(get_db)],
    current_company_user: Annotated[models.User, Depends(RoleChecker(["company"]))]
):
    # Check if a user with this email already exists
    existing_user = db.query(models.User).filter(models.User.email == hr_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="A user with this email already exists.")
    
    if not current_company_user.company_id:
        raise HTTPException(status_code=400, detail="Company user is not associated with a company.")

    hashed_password = get_password_hash(hr_data.password)
    
    db_hr = models.User(
        email=hr_data.email,
        hashed_password=hashed_password,
        name=hr_data.name,
        role="hr",
        company_id=current_company_user.company_id,
        phone_number=hr_data.phone_number,
        is_active=True
    )
    db.add(db_hr)
    db.commit()
    db.refresh(db_hr)
    return db_hr

@app.get("/company/hrs", response_model=List[schemas.User])
def get_company_hrs(
    db: Annotated[Session, Depends(get_db)],
    current_company_user: Annotated[models.User, Depends(RoleChecker(["company"]))]
):
    if not current_company_user.company_id:
        raise HTTPException(status_code=400, detail="Company user is not associated with a company.")
    
    hrs = db.query(models.User).filter(
        models.User.company_id == current_company_user.company_id,
        models.User.role == "hr"
    ).all()
    return hrs

@app.get("/company/dashboard/stats", response_model=schemas.CompanyDashboardStats)
def get_company_dashboard_stats(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["company", "hr"]))]
):
    company_id = current_user.company_id
    if not company_id:
        raise HTTPException(status_code=400, detail="User not associated with a company.")

    total_hr_users = db.query(models.User).filter(models.User.company_id == company_id, models.User.role == "hr").count()
    total_batches_created = db.query(models.Batch).filter(models.Batch.company_id == company_id).count()
    total_exams_conducted = db.query(models.Exam).filter(models.Exam.company_id == company_id).count()
    total_questions = db.query(models.Question).filter(
        or_(
            models.Question.company_id == company_id,
            models.Question.company_id == None # Include global questions
        )
    ).count()

    return {
        "total_hr_users": total_hr_users,
        "total_batches_created": total_batches_created,
        "total_exams_conducted": total_exams_conducted,
        "total_questions": total_questions
    }

@app.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_question(
    question_id: int,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor", "hr", "company"]))]
):
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")
    
    # Authorization check
    if current_user.role in ["hr", "company"] and question.company_id != current_user.company_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this question.")
    
    # Admins/Supervisors can delete global questions (company_id is None)
    if current_user.role in ["admin", "admin_supervisor"] and question.company_id is not None:
        # Admins/Supervisors can delete company-specific questions if they belong to a company they manage (not applicable in current role logic)
        # For now, assume admin/supervisor can delete any, or we can refine logic here if needed
        pass
    
    db.delete(question)
    db.commit()
    return

@app.put("/questions/{question_id}", response_model=schemas.Question, status_code=status.HTTP_200_OK)
async def update_question(
    question_id: int,
    question_data: schemas.QuestionUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[models.User, Depends(RoleChecker(["admin", "admin_supervisor", "hr", "company"]))]
):
    question = db.query(models.Question).filter(models.Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    # Authorization check: only owner or admin can update
    if current_user.role in ["hr", "company"] and question.company_id != current_user.company_id:
        raise HTTPException(status_code=403, detail="Not authorized to update this question.")

    update_data = question_data.model_dump(exclude_unset=True)

    if 'options' in update_data and update_data['options'] is not None:
        # Ensure options are stored as a JSON string
        update_data['options'] = json.dumps(update_data['options'])
    
    for field, value in update_data.items():
        setattr(question, field, value)
    
    question.updated_at = get_ist_time() # Update the timestamp
    
    db.add(question)
    db.commit()
    db.refresh(question)
    
    return question

# This should be the last route in your file to serve the frontend SPA
# app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="frontend")