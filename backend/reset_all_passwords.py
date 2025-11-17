import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from passlib.context import CryptContext
from database import SessionLocal
from sqlalchemy import text

# Password context for hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

def reset_all_passwords():
    db = SessionLocal()
    try:
        # Get all users
        users = db.execute(text("SELECT id, email, role FROM users")).fetchall()
        print(f"Found {len(users)} users")
        
        # Standard password for all users
        standard_password = "password123"
        hashed_password = get_password_hash(standard_password)
        
        # Update each user's password
        for user in users:
            user_id, email, role = user
            db.execute(
                text("UPDATE users SET hashed_password = :password WHERE id = :id"),
                {"password": hashed_password, "id": user_id}
            )
            print(f"Reset password for {email} (Role: {role})")
        
        # Commit the changes
        db.commit()
        print("\nAll passwords have been reset to 'password123'")
        print("You can now log in with any user using this password")
        
        # Print login details for reference
        print("\nLogin details:")
        for user in users:
            _, email, role = user
            print(f"Email: {email} | Role: {role} | Password: password123")
        
        return True
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    reset_all_passwords() 