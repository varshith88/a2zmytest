import os
import sys
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

# Add the project root to sys.path to allow absolute imports
project_root = Path(__file__).resolve().parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from backend import models, crud
from backend.auth import get_password_hash
from backend.config import settings
from backend.database import Base, SessionLocal, engine

def create_tables_and_initial_data():
    print("Attempting to create database tables...")
    # Create all tables defined in models.Base
    Base.metadata.create_all(bind=engine)
    print("Database tables created or already exist.")

    db = SessionLocal()
    try:
        # Create initial admin user if not exists
        db_user = crud.get_user_by_email(db, email=settings.INITIAL_ADMIN_EMAIL)
        if not db_user:
            print(f"Creating initial admin user: {settings.INITIAL_ADMIN_EMAIL}")
            hashed_password = get_password_hash(settings.INITIAL_ADMIN_PASSWORD)
            db_user = models.User(
                email=settings.INITIAL_ADMIN_EMAIL,
                hashed_password=hashed_password,
                name="Initial Admin",
                role="admin",
                is_active=True
            )
            db.add(db_user)
            db.commit()
            print(f"Initial admin user '{settings.INITIAL_ADMIN_EMAIL}' created.")
        else:
            print(f"Initial admin user '{settings.INITIAL_ADMIN_EMAIL}' already exists.")

        # Create default admin supervisor if not exists
        admin_supervisor_email = "supervisor@a2ztest.com"
        db_supervisor = db.query(models.User).filter(models.User.email == admin_supervisor_email).first()
        if not db_supervisor:
            print(f"Creating default admin supervisor: {admin_supervisor_email}")
            hashed_password = get_password_hash("password")
            db_supervisor = models.User(
                email=admin_supervisor_email,
                hashed_password=hashed_password,
                name="Admin Supervisor",
                role="admin_supervisor",
                is_active=True
            )
            db.add(db_supervisor)
            db.commit()
            print(f"User '{admin_supervisor_email}' created.")
        else:
            print(f"Default admin supervisor '{admin_supervisor_email}' already exists.")

    except Exception as e:
        print(f"Error during initial data creation: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    # Ensure environment variables are loaded if running directly
    if not os.getenv("APP_ENV"):
        print("APP_ENV not set. Defaulting to 'development'.")
        # You might want to load .env files here if running standalone without uvicorn/gunicorn
        # Example: from dotenv import load_dotenv; load_dotenv(Path(__file__).resolve().parent.parent / '.env')
        os.environ["APP_ENV"] = "development"
    
    # Re-initialize settings to ensure correct environment variables are loaded
    settings._rebuild_from_env_vars() # Call this if you want settings to pick up new env vars set above

    create_tables_and_initial_data()
