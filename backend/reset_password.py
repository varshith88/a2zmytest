import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from sqlalchemy import text
from passlib.context import CryptContext

# Create password context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Password hashing function
def get_password_hash(password):
    return pwd_context.hash(password)

def reset_password(email, new_password):
    db = SessionLocal()
    try:
        # Check if user exists
        user = db.execute(text("SELECT id, email, role FROM users WHERE email = :email"), {"email": email}).fetchone()
        if not user:
            print(f"User with email {email} not found")
            return False
        
        # Hash the new password
        hashed_password = get_password_hash(new_password)
        
        # Update the password
        db.execute(
            text("UPDATE users SET hashed_password = :hashed_password WHERE email = :email"),
            {"hashed_password": hashed_password, "email": email}
        )
        
        db.commit()
        print(f"Password updated successfully for user {email} (ID: {user[0]}, Role: {user[2]})")
        return True
    except Exception as e:
        db.rollback()
        print(f"Error resetting password: {e}")
        return False
    finally:
        db.close()

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python reset_password.py <email> <new_password>")
        sys.exit(1)
    
    email = sys.argv[1]
    new_password = sys.argv[2]
    reset_password(email, new_password) 