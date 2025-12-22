from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, HashingError
from datetime import datetime, timedelta, date
from typing import Optional, List
import secrets
import qrcode
import io
import base64
from pydantic import BaseModel, EmailStr

from app.models.models import User, Gym, Attendance, Subscription
from app.core.database import SessionLocal, engine, Base
from app.routers import admin as admin_router

# Create tables
Base.metadata.create_all(bind=engine)

# --- FastAPI app ---
app = FastAPI(title="FitYatra Backend API", version="1.0.0")

# Include routers
app.include_router(admin_router.router)

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for debugging
    allow_credentials=False,  # Set to False when using allow_origins=["*"]
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- JWT & hashing ---
SECRET_KEY = "supersecretkey"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
ph = PasswordHasher()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

# --- DB dependency ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Pydantic schemas ---
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "user"

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str

class GymCreate(BaseModel):
    name: str
    location: str

class GymResponse(BaseModel):
    id: int
    name: str
    location: str
    qr_code: Optional[str] = None
    is_active: bool

class AttendanceResponse(BaseModel):
    id: int
    user_id: int
    gym_id: int
    check_in: datetime
    check_out: Optional[datetime] = None

class QRScanRequest(BaseModel):
    qr_code: str
    gym_id: int

class SubscriptionResponse(BaseModel):
    id: int
    user_id: int
    gym_id: int
    start_date: datetime
    end_date: datetime
    is_active: bool
    gym_name: str
    days_total: int
    days_remaining: int
    subscription_type: str
    price: float

class SubscriptionCreate(BaseModel):
    gym_id: int
    subscription_type: str
    duration_days: int
    price: float

# --- Helper functions ---
def hash_password(password: str):
    try:
        return ph.hash(password)
    except HashingError as e:
        print(f"Password hashing error: {e}")
        raise HTTPException(status_code=500, detail="Error hashing password")

def verify_password(password: str, hashed: str):
    try:
        ph.verify(hashed, password)
        return True
    except VerifyMismatchError:
        return False
    except Exception as e:
        print(f"Password verification error: {e}")
        return False

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=401, 
        detail="Invalid credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise credentials_exception
    
    return user

def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# --- Authentication endpoints ---
@app.post("/auth/signup", response_model=dict)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    print(f"Signup attempt - Name: {user.name}, Email: {user.email}, Role: {user.role}")
    
    # Check if user exists
    existing_user = db.query(User).filter(User.email == user.email).first()
    if existing_user:
        print(f"Email already registered: {user.email}")
        raise HTTPException(status_code=400, detail="Email already registered")
    
    existing_name = db.query(User).filter(User.name == user.name).first()
    if existing_name:
        print(f"Name already taken: {user.name}")
        raise HTTPException(status_code=400, detail="Name already taken")

    # Create new user
    try:
        db_user = User(
            name=user.name,
            email=user.email,
            password=hash_password(user.password),
            role=user.role
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        print(f"User created successfully: {user.name} ({user.email})")
        return {"message": f"{user.role.capitalize()} created successfully", "user_id": db_user.id}
    except Exception as e:
        print(f"Error creating user: {e}")
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to create user: {str(e)}")

@app.post("/auth/token", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    try:
        # Debug logging
        print(f"Login attempt - Username: {form_data.username}")
        
        if not form_data.username or not form_data.password:
            print("Missing username or password")
            raise HTTPException(
                status_code=400, 
                detail="Email and password are required"
            )
        
        # Find user by email (form_data.username contains email)
        user = db.query(User).filter(User.email == form_data.username).first()
        print(f"User found: {user is not None}")
        
        if user:
            print(f"User role: {user.role}")
            password_valid = verify_password(form_data.password, user.password)
            print(f"Password valid: {password_valid}")
        
        if not user or not verify_password(form_data.password, user.password):
            print("Authentication failed - raising 401")
            raise HTTPException(
                status_code=401, 
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        print("Authentication successful - creating token")
        access_token = create_access_token(
            data={"sub": user.email, "role": user.role, "user_id": user.id}
        )
        return {"access_token": access_token, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Login error: {e}")
        raise HTTPException(
            status_code=500,
            detail="Internal server error during login"
        )

# Alternative JSON login endpoint for mobile apps
@app.post("/auth/login", response_model=Token)
def login_json(credentials: dict, db: Session = Depends(get_db)):
    try:
        username = credentials.get('username') or credentials.get('email')
        password = credentials.get('password')
        
        print(f"JSON Login attempt - Username: {username}")
        
        if not username or not password:
            print("Missing username or password")
            raise HTTPException(
                status_code=400, 
                detail="Email and password are required"
            )
        
        # Find user by email
        user = db.query(User).filter(User.email == username).first()
        print(f"User found: {user is not None}")
        
        if user:
            print(f"User role: {user.role}")
            password_valid = verify_password(password, user.password)
            print(f"Password valid: {password_valid}")
        
        if not user or not verify_password(password, user.password):
            print("Authentication failed - raising 401")
            raise HTTPException(
                status_code=401, 
                detail="Incorrect email or password"
            )
        
        print("Authentication successful - creating token")
        access_token = create_access_token(
            data={"sub": user.email, "role": user.role, "user_id": user.id}
        )
        return {"access_token": access_token, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"JSON Login error: {e}")
        raise HTTPException(
            status_code=500,
            detail="Internal server error during login"
        )

@app.get("/auth/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# --- Root endpoint ---
@app.get("/")
def root():
    return {
        "message": "FitYatra Backend API is running!",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "auth": "/auth",
            "admin": "/admin", 
            "attendance": "/attendance",
            "gyms": "/gyms"
        }
    }

# --- Health check endpoint for iOS debugging ---
@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Backend is reachable"}

# --- Admin endpoints ---
@app.get("/admin/stats")
def admin_dashboard(admin_user: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    today = date.today()
    
    total_users = db.query(User).filter(User.role == "user").count()
    total_gyms = db.query(Gym).filter(Gym.is_active == True).count()
    
    # Today's check-ins
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    checkins_today = db.query(Attendance).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).count()
    
    active_subscriptions = db.query(Subscription).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.utcnow()
    ).count()

    return {
        "total_users": total_users,
        "total_gyms": total_gyms,
        "checkins_today": checkins_today,
        "active_subscriptions": active_subscriptions,
        "date": today.isoformat()
    }

# --- Gym management endpoints ---
@app.post("/admin/gyms", response_model=GymResponse)
def create_gym(
    gym: GymCreate, 
    admin_user: User = Depends(get_admin_user), 
    db: Session = Depends(get_db)
):
    # Check if gym name exists
    existing_gym = db.query(Gym).filter(Gym.name == gym.name).first()
    if existing_gym:
        raise HTTPException(status_code=400, detail="Gym name already exists")
    
    # Generate unique QR code for this gym
    qr_data = f"fityatra_gym_{secrets.token_urlsafe(16)}"
    
    db_gym = Gym(
        name=gym.name,
        location=gym.location,
        qr_code=qr_data,
        is_active=True
    )
    db.add(db_gym)
    db.commit()
    db.refresh(db_gym)
    
    return db_gym

@app.get("/admin/gyms", response_model=List[GymResponse])
def get_gyms(admin_user: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    gyms = db.query(Gym).filter(Gym.is_active == True).all()
    return gyms

@app.get("/admin/gyms/{gym_id}/qr")
def get_gym_qr_code(
    gym_id: int, 
    admin_user: User = Depends(get_admin_user), 
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")
    
    # Generate QR code image
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(gym.qr_code)
    qr.make(fit=True)
    
    # Convert to base64 image
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "gym_id": gym.id,
        "gym_name": gym.name,
        "qr_code": gym.qr_code,
        "qr_image": f"data:image/png;base64,{img_str}"
    }

# --- Attendance endpoints ---
@app.post("/attendance/checkin")
def qr_checkin(
    qr_request: QRScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate QR code matches gym
    gym = db.query(Gym).filter(
        Gym.id == qr_request.gym_id, 
        Gym.qr_code == qr_request.qr_code,
        Gym.is_active == True
    ).first()
    
    if not gym:
        raise HTTPException(status_code=400, detail="Invalid QR code or gym not found")
    
    # Check if user already checked in today
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    existing_attendance = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.gym_id == gym.id,
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).first()
    
    if existing_attendance:
        raise HTTPException(status_code=400, detail="Already checked in today")
    
    # Create attendance record
    attendance = Attendance(
        user_id=current_user.id,
        gym_id=gym.id,
        check_in=datetime.utcnow()
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    
    return {
        "message": "Check-in successful!",
        "attendance_id": attendance.id,
        "gym_name": gym.name,
        "check_in_time": attendance.check_in,
        "date": today.isoformat()
    }

@app.get("/attendance/my-status")
def get_my_attendance_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    # Today's attendance
    today_attendance = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).first()
    
    # Total visits count
    total_visits = db.query(Attendance).filter(Attendance.user_id == current_user.id).count()
    
    # Calculate current streak (consecutive days)
    current_streak = calculate_streak(db, current_user.id)
    
    return {
        "today_status": "present" if today_attendance else "absent",
        "total_visits": total_visits,
        "current_streak": current_streak,
        "last_checkin": today_attendance.check_in if today_attendance else None,
        "date": today.isoformat()
    }

@app.get("/attendance/history")
def get_my_attendance_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 30
):
    attendances = db.query(Attendance).filter(
        Attendance.user_id == current_user.id
    ).order_by(Attendance.check_in.desc()).limit(limit).all()
    
    return [
        {
            "id": att.id,
            "check_in": att.check_in,
            "check_out": att.check_out,
            "gym_id": att.gym_id,
            "date": att.check_in.date().isoformat()
        }
        for att in attendances
    ]

# --- Subscription endpoints ---
@app.get("/subscriptions/my-active", response_model=SubscriptionResponse)
async def get_my_active_subscription(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get user's active subscription"""
    try:
        subscription = db.query(Subscription).filter(
            Subscription.user_id == current_user.id,
            Subscription.is_active == True,
            Subscription.end_date >= datetime.utcnow()
        ).first()
        
        if not subscription:
            raise HTTPException(status_code=404, detail="No active subscription found")
        
        # Calculate days
        today = datetime.utcnow()
        days_total = (subscription.end_date - subscription.start_date).days + 1
        days_remaining = (subscription.end_date - today).days + 1
        days_remaining = max(0, days_remaining)
        
        # Get gym name
        gym = db.query(Gym).filter(Gym.id == subscription.gym_id).first()
        gym_name = gym.name if gym else "Unknown Gym"
        
        return SubscriptionResponse(
            id=subscription.id,
            user_id=subscription.user_id,
            gym_id=subscription.gym_id,
            start_date=subscription.start_date,
            end_date=subscription.end_date,
            is_active=subscription.is_active,
            gym_name=gym_name,
            days_total=days_total,
            days_remaining=days_remaining,
            subscription_type="GYM + CARDIO",  # Default type for now
            price=13500.0  # Default price for now
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching active subscription: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch subscription")

@app.post("/subscriptions/create", response_model=dict)
async def create_subscription(
    subscription_data: SubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new subscription"""
    try:
        # Check if user already has an active subscription
        existing_subscription = db.query(Subscription).filter(
            Subscription.user_id == current_user.id,
            Subscription.is_active == True,
            Subscription.end_date >= datetime.utcnow()
        ).first()
        
        if existing_subscription:
            raise HTTPException(status_code=400, detail="User already has an active subscription")
        
        # Create new subscription
        start_date = datetime.utcnow()
        end_date = start_date + timedelta(days=subscription_data.duration_days)
        
        new_subscription = Subscription(
            user_id=current_user.id,
            gym_id=subscription_data.gym_id,
            start_date=start_date,
            end_date=end_date,
            is_active=True
        )
        
        db.add(new_subscription)
        db.commit()
        
        return {"message": "Subscription created successfully", "subscription_id": new_subscription.id}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error creating subscription: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to create subscription")

# --- Helper function for streak calculation ---
def calculate_streak(db: Session, user_id: int) -> int:
    """Calculate consecutive days of attendance"""
    today = date.today()
    streak = 0
    current_date = today
    
    # Look back up to 90 days for streak calculation
    for i in range(90):
        day_start = datetime.combine(current_date, datetime.min.time())
        day_end = datetime.combine(current_date, datetime.max.time())
        
        attendance = db.query(Attendance).filter(
            Attendance.user_id == user_id,
            Attendance.check_in >= day_start,
            Attendance.check_in <= day_end
        ).first()
        
        if attendance:
            streak += 1
        else:
            break  # Streak broken
            
        current_date = current_date - timedelta(days=1)
    
    return streak


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
