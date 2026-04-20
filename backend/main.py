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
from pydantic import BaseModel, EmailStr, ConfigDict

from app.models.models import User, Gym, Attendance, Subscription, Workout, Article, Leaderboard
from app.core.database import SessionLocal, engine, Base
from app.routers import admin as admin_router

# Create all database tables
Base.metadata.create_all(bind=engine)

# --- FastAPI app ---
app = FastAPI(title="FitYatra Backend API", version="1.0.0")

# Include admin router
app.include_router(admin_router.router)

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- JWT & password hashing config ---
SECRET_KEY = "supersecretkey"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
ph = PasswordHasher()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")


# --- Database session dependency ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================================
# Pydantic schemas (request / response models)
# ============================================================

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
    age: Optional[int] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    profile_image: Optional[str] = None


class UserProfileUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    profile_image: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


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
    plan_name: str
    start_date: datetime
    end_date: datetime
    is_active: bool
    gym_name: str
    days_total: int
    days_remaining: int
    price: float


class SubscriptionCreate(BaseModel):
    gym_id: int
    plan_name: str          # Basic, Premium, Quarterly, Yearly
    duration_days: int
    price: float


class WorkoutCreate(BaseModel):
    exercise_name: str
    sets: Optional[int] = None
    reps: Optional[int] = None
    duration_minutes: Optional[int] = None
    calories_burned: Optional[float] = None


class WorkoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    exercise_name: str
    sets: Optional[int] = None
    reps: Optional[int] = None
    duration_minutes: Optional[int] = None
    calories_burned: Optional[float] = None
    created_at: datetime


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    name: str
    points: int
    total_visits: int
    current_streak: int


# ============================================================
# Helper functions
# ============================================================

def hash_password(password: str):
    try:
        return ph.hash(password)
    except HashingError as e:
        raise HTTPException(status_code=500, detail="Error hashing password")


def verify_password(password: str, hashed: str):
    try:
        ph.verify(hashed, password)
        return True
    except VerifyMismatchError:
        return False
    except Exception:
        return False


def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.now() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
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


def calculate_streak(db: Session, user_id: int) -> int:
    """Count how many consecutive days the user has checked in."""
    today = date.today()
    streak = 0
    current_date = today

    for _ in range(90):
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
            break

        current_date = current_date - timedelta(days=1)

    return streak


def update_leaderboard_points(db: Session, user_id: int):
    """Add 10 points when user checks in. Create leaderboard row if missing."""
    entry = db.query(Leaderboard).filter(Leaderboard.user_id == user_id).first()
    if entry:
        entry.points += 10
        entry.updated_at = datetime.now()
    else:
        entry = Leaderboard(user_id=user_id, points=10)
        db.add(entry)
    db.commit()


# ============================================================
# Root / Health
# ============================================================

@app.get("/")
def root():
    return {
        "message": "FitYatra Backend API is running!",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Backend is reachable"}


# ============================================================
# Authentication
# ============================================================

@app.post("/auth/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    # Check if email already used
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    db_user = User(
        name=user.name,
        email=user.email,
        password=hash_password(user.password),
        role=user.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return {"message": f"{user.role.capitalize()} created successfully", "user_id": db_user.id}


@app.post("/auth/token", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """OAuth2 form-based login (used by admin dashboard)."""
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": user.email, "role": user.role, "user_id": user.id})
    return {"access_token": token, "token_type": "bearer"}


@app.post("/auth/login", response_model=Token)
def login_json(credentials: dict, db: Session = Depends(get_db)):
    """JSON login endpoint (used by mobile app)."""
    username = credentials.get("username") or credentials.get("email")
    password = credentials.get("password")

    if not username or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")

    user = db.query(User).filter(User.email == username).first()
    if not user or not verify_password(password, user.password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    token = create_access_token({"sub": user.email, "role": user.role, "user_id": user.id})
    return {"access_token": token, "token_type": "bearer"}


@app.get("/auth/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user


# ============================================================
# User Profile
# ============================================================

@app.get("/users/profile", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    """Get the logged-in user's profile."""
    return current_user


@app.put("/users/profile", response_model=UserResponse)
def update_profile(
    profile: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update name, age, height, weight, or profile image."""
    if profile.name is not None:
        current_user.name = profile.name
    if profile.age is not None:
        current_user.age = profile.age
    if profile.height is not None:
        current_user.height = profile.height
    if profile.weight is not None:
        current_user.weight = profile.weight
    if profile.profile_image is not None:
        current_user.profile_image = profile.profile_image

    db.commit()
    db.refresh(current_user)
    return current_user


@app.put("/users/change-password")
def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Allow a logged-in user to change their own password."""
    if not verify_password(data.current_password, current_user.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    current_user.password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


# ============================================================
# Gyms (public — no auth required for listing)
# ============================================================

@app.get("/gyms", response_model=List[GymResponse])
def get_gyms_public(db: Session = Depends(get_db)):
    """List all active gyms. Mobile app uses this for subscription screen."""
    return db.query(Gym).filter(Gym.is_active == True).all()


@app.post("/admin/gyms", response_model=GymResponse)
def create_gym(
    gym: GymCreate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    if db.query(Gym).filter(Gym.name == gym.name).first():
        raise HTTPException(status_code=400, detail="Gym name already exists")

    qr_data = f"fityatra_gym_{secrets.token_urlsafe(16)}"
    db_gym = Gym(name=gym.name, location=gym.location, qr_code=qr_data, is_active=True)
    db.add(db_gym)
    db.commit()
    db.refresh(db_gym)
    return db_gym


@app.get("/admin/gyms", response_model=List[GymResponse])
def get_gyms_admin(admin_user: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    return db.query(Gym).filter(Gym.is_active == True).all()


@app.get("/admin/gyms/{gym_id}/qr")
def get_gym_qr_code(
    gym_id: int,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(status_code=404, detail="Gym not found")

    # Generate QR code image as base64
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(gym.qr_code)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    img_str = base64.b64encode(buffer.getvalue()).decode()

    return {
        "gym_id": gym.id,
        "gym_name": gym.name,
        "qr_code": gym.qr_code,
        "qr_image": f"data:image/png;base64,{img_str}"
    }


# ============================================================
# Attendance
# ============================================================

@app.post("/attendance/checkin")
def qr_checkin(
    qr_request: QRScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate QR code against the gym
    gym = db.query(Gym).filter(
        Gym.id == qr_request.gym_id,
        Gym.qr_code == qr_request.qr_code,
        Gym.is_active == True
    ).first()

    if not gym:
        raise HTTPException(status_code=400, detail="Invalid QR code or gym not found")

    # Prevent duplicate check-in on the same day
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())

    existing = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.gym_id == gym.id,
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Already checked in today")

    # Record attendance
    attendance = Attendance(user_id=current_user.id, gym_id=gym.id)
    db.add(attendance)
    db.commit()
    db.refresh(attendance)

    # Add points to leaderboard
    update_leaderboard_points(db, current_user.id)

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

    today_attendance = db.query(Attendance).filter(
        Attendance.user_id == current_user.id,
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).first()

    total_visits = db.query(Attendance).filter(Attendance.user_id == current_user.id).count()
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


# ============================================================
# Subscriptions
# ============================================================

@app.get("/subscriptions/my-active", response_model=SubscriptionResponse)
def get_my_active_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    subscription = db.query(Subscription).filter(
        Subscription.user_id == current_user.id,
        Subscription.is_active == True,
        Subscription.end_date >= datetime.now()
    ).first()

    if not subscription:
        raise HTTPException(status_code=404, detail="No active subscription found")

    gym = db.query(Gym).filter(Gym.id == subscription.gym_id).first()
    gym_name = gym.name if gym else "Unknown Gym"

    today = datetime.now()
    days_total = max(1, (subscription.end_date - subscription.start_date).days)
    days_remaining = max(0, (subscription.end_date - today).days)

    # Estimate price from plan name
    price_map = {"Basic": 1500, "Premium": 3500, "Quarterly": 9000, "Yearly": 30000}
    price = price_map.get(subscription.plan_name, 3500)

    return SubscriptionResponse(
        id=subscription.id,
        user_id=subscription.user_id,
        gym_id=subscription.gym_id,
        plan_name=subscription.plan_name,
        start_date=subscription.start_date,
        end_date=subscription.end_date,
        is_active=subscription.is_active,
        gym_name=gym_name,
        days_total=days_total,
        days_remaining=days_remaining,
        price=price
    )


@app.post("/subscriptions/create")
def create_subscription(
    subscription_data: SubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Don't allow creating while an active one exists
    existing = db.query(Subscription).filter(
        Subscription.user_id == current_user.id,
        Subscription.is_active == True,
        Subscription.end_date >= datetime.now()
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="User already has an active subscription")

    start_date = datetime.now()
    end_date = start_date + timedelta(days=subscription_data.duration_days)

    new_sub = Subscription(
        user_id=current_user.id,
        gym_id=subscription_data.gym_id,
        plan_name=subscription_data.plan_name,
        start_date=start_date,
        end_date=end_date,
        is_active=True
    )
    db.add(new_sub)
    db.commit()
    db.refresh(new_sub)
    return {"message": "Subscription created successfully", "subscription_id": new_sub.id}


# ============================================================
# Workouts
# ============================================================

@app.get("/workouts", response_model=List[WorkoutResponse])
def get_my_workouts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50
):
    """Get all workouts logged by the current user."""
    workouts = db.query(Workout).filter(
        Workout.user_id == current_user.id
    ).order_by(Workout.created_at.desc()).limit(limit).all()
    return workouts


@app.post("/workouts", response_model=WorkoutResponse)
def create_workout(
    workout_data: WorkoutCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Log a new workout session."""
    try:
        workout = Workout(
            user_id=current_user.id,
            exercise_name=workout_data.exercise_name,
            sets=workout_data.sets,
            reps=workout_data.reps,
            duration_minutes=workout_data.duration_minutes,
            calories_burned=workout_data.calories_burned
        )
        db.add(workout)
        db.commit()
        db.refresh(workout)
        return workout
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/workouts/{workout_id}", response_model=WorkoutResponse)
def update_workout(
    workout_id: int,
    workout_data: WorkoutCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Edit an existing workout (only owner can edit)."""
    workout = db.query(Workout).filter(
        Workout.id == workout_id,
        Workout.user_id == current_user.id
    ).first()

    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")

    workout.exercise_name = workout_data.exercise_name
    workout.sets = workout_data.sets
    workout.reps = workout_data.reps
    workout.duration_minutes = workout_data.duration_minutes
    workout.calories_burned = workout_data.calories_burned
    db.commit()
    db.refresh(workout)
    return workout


@app.delete("/workouts/{workout_id}")
def delete_workout(
    workout_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a workout log entry."""
    workout = db.query(Workout).filter(
        Workout.id == workout_id,
        Workout.user_id == current_user.id
    ).first()

    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")

    db.delete(workout)
    db.commit()
    return {"message": "Workout deleted successfully"}


# ============================================================
# Articles (public — mobile and web can read without auth)
# ============================================================

@app.get("/articles")
def get_articles_public(
    db: Session = Depends(get_db),
    limit: int = 20
):
    """Return published articles for the mobile app."""
    articles = db.query(Article).filter(
        Article.status == "Published"
    ).order_by(Article.published_at.desc()).limit(limit).all()

    return [
        {
            "id": a.id,
            "title": a.title,
            "excerpt": a.excerpt,
            "category": a.category,
            "author": a.author,
            "views": a.views,
            "published_at": a.published_at.isoformat() if a.published_at else None
        }
        for a in articles
    ]


@app.get("/articles/{article_id}")
def get_article_detail(article_id: int, db: Session = Depends(get_db)):
    """Get full article content."""
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    # Increment view count
    article.views = (article.views or 0) + 1
    db.commit()

    return {
        "id": article.id,
        "title": article.title,
        "excerpt": article.excerpt,
        "content": article.content,
        "category": article.category,
        "author": article.author,
        "views": article.views,
        "published_at": article.published_at.isoformat() if article.published_at else None
    }


# ============================================================
# Leaderboard
# ============================================================

@app.get("/leaderboard", response_model=List[LeaderboardEntry])
def get_leaderboard(
    db: Session = Depends(get_db),
    limit: int = 20
):
    """Return top members ranked by leaderboard points."""
    entries = db.query(Leaderboard).order_by(
        Leaderboard.points.desc()
    ).limit(limit).all()

    result = []
    for rank, entry in enumerate(entries, start=1):
        user = db.query(User).filter(User.id == entry.user_id).first()
        if not user:
            continue

        total_visits = db.query(Attendance).filter(Attendance.user_id == user.id).count()
        streak = calculate_streak(db, user.id)

        result.append(LeaderboardEntry(
            rank=rank,
            user_id=user.id,
            name=user.name,
            points=entry.points,
            total_visits=total_visits,
            current_streak=streak
        ))

    return result


# ============================================================
# Admin stats (kept here for backward compatibility)
# ============================================================

@app.get("/admin/stats")
def admin_stats(
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())

    return {
        "total_users": db.query(User).filter(User.role == "user").count(),
        "total_gyms": db.query(Gym).filter(Gym.is_active == True).count(),
        "checkins_today": db.query(Attendance).filter(
            Attendance.check_in >= today_start,
            Attendance.check_in <= today_end
        ).count(),
        "active_subscriptions": db.query(Subscription).filter(
            Subscription.is_active == True,
            Subscription.end_date >= datetime.now()
        ).count(),
        "date": today.isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
