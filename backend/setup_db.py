"""
Database setup script for FitYatra
Creates tables and adds initial data
"""
import asyncio
from app.core.database import engine, Base
from app.models.models import User, Gym, Attendance, Subscription, Article, Leaderboard, Workout
from sqlalchemy.orm import sessionmaker
from argon2 import PasswordHasher
from datetime import datetime, timedelta

# Password hasher
ph = PasswordHasher()

def create_tables():
    """Create all tables"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables created successfully!")

def add_initial_data():
    """Add initial admin user and sample gym"""
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = SessionLocal()
    
    try:
        # Check if admin user already exists
        existing_admin = session.query(User).filter(User.email == "admin@fityatra.com").first()
        if not existing_admin:
            # Create admin user
            admin_user = User(
                name="admin",
                email="admin@fityatra.com", 
                password=ph.hash("admin123"),
                role="admin"
            )
            session.add(admin_user)
            print("✅ Created admin user: admin@fityatra.com / admin123")
        else:
            print("ℹ️ Admin user already exists")

        # Check if sample gym exists
        existing_gym = session.query(Gym).filter(Gym.name == "FitYatra Main Gym").first()
        if not existing_gym:
            # Create sample gym
            sample_gym = Gym(
                name="FitYatra Main Gym",
                location="Mumbai, Maharashtra",
                qr_code="fityatra_gym_sample_code_001",
                is_active=True
            )
            session.add(sample_gym)
            print("✅ Created sample gym: FitYatra Main Gym")
        else:
            print("ℹ️ Sample gym already exists")

        session.commit()
        print("✅ Initial data setup completed!")
        
    except Exception as e:
        print(f"❌ Error setting up initial data: {e}")
        session.rollback()
    finally:
        session.close()

def main():
    """Main setup function"""
    print("🏋️ FitYatra Database Setup")
    print("=" * 40)
    
    try:
        create_tables()
        add_initial_data()
        
        print("\n" + "=" * 40)
        print("🎉 Database setup completed successfully!")
        print("\nDefault credentials:")
        print("Admin: admin@fityatra.com / admin123")
        print("\nUsers can now register through the mobile app.")
        print("Start the server with: uvicorn main:app --reload")
        
    except Exception as e:
        print(f"❌ Setup failed: {e}")
        return False
    
    return True

if __name__ == "__main__":
    main()