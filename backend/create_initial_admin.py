# backend/create_initial_admin.py
import os
import sys
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from passlib.context import CryptContext

# Add project root to sys.path
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

# Import models and schemas
from backend import models, schemas
from backend.database import Base, get_db, SessionLocal
from backend.auth import get_password_hash # Import get_password_hash
from backend.config import settings # Import settings

# Database configuration from settings
DATABASE_URL = settings.DATABASE_URL

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_admin_user_script(email: str, password: str, name: str, role: str):
    db = SessionLocal()
    try:
        # Check if user already exists
        existing_user = db.query(models.User).filter(models.User.email == email).first()
        if existing_user:
            print(f"User with email {email} already exists.")
            return

        hashed_password = get_password_hash(password) # Use the function from auth.py

        new_user = models.User(
            email=email,
            hashed_password=hashed_password,
            name=name,
            role=role,
            is_active=True,
            # Add any other required fields like phone_number if applicable
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        print(f"Successfully created user: {new_user.email} with role {new_user.role}")
    except Exception as e:
        db.rollback()
        print(f"Error creating user: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    # Make sure to set your DATABASE_URL environment variable or modify it here
    # For deployment, ensure DATABASE_URL is set in your CI/CD or cloud environment
    print("Attempting to create admin@gmail.com...")
    create_admin_user_script("admin@gmail.com", "password123", "Main Admin", "admin")
    print("\nAttempting to create supervisor@talentforge.com (if different from default)...")
    create_admin_user_script("supervisor@talentforge.com", "password123", "Supervisor TalentForge", "admin_supervisor")