from sqlalchemy import Column, ForeignKey, Integer, String, Float, DateTime, Boolean, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from datetime import datetime


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password = Column(Text, nullable=False)
    role = Column(String(10), default="user", nullable=False)
    # Extra profile fields
    age = Column(Integer, nullable=True)
    height = Column(Float, nullable=True)   # in cm
    weight = Column(Float, nullable=True)   # in kg
    profile_image = Column(Text, nullable=True)  # URL or base64
    created_at = Column(DateTime, default=datetime.now)

    workouts = relationship(
        "Workout", back_populates="user", cascade="all, delete-orphan"
    )
    attendances = relationship(
        "Attendance", back_populates="user", cascade="all, delete-orphan"
    )
    subscriptions = relationship(
        "Subscription", back_populates="user", cascade="all, delete-orphan"
    )
    leaderboard = relationship(
        "Leaderboard", back_populates="user", cascade="all, delete-orphan", uselist=False
    )


class Gym(Base):
    __tablename__ = "gyms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    location = Column(String, nullable=False)
    qr_code = Column(Text, nullable=True)   # Unique token for QR check-in
    is_active = Column(Boolean, default=True)

    workouts = relationship(
        "Workout", back_populates="gym", cascade="all, delete-orphan"
    )
    subscriptions = relationship(
        "Subscription", back_populates="gym", cascade="all, delete-orphan"
    )
    attendances = relationship(
        "Attendance", back_populates="gym", cascade="all, delete-orphan"
    )


class Workout(Base):
    __tablename__ = "workouts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=True)
    exercise_name = Column(String, nullable=False)   # e.g. "Bench Press"
    sets = Column(Integer, nullable=True)
    reps = Column(Integer, nullable=True)
    duration_minutes = Column(Integer, nullable=True)
    calories_burned = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.now)

    user = relationship("User", back_populates="workouts")
    gym = relationship("Gym", back_populates="workouts")


class Attendance(Base):
    __tablename__ = "attendances"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=False)
    check_in = Column(DateTime, default=datetime.now)
    check_out = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="attendances")
    gym = relationship("Gym", back_populates="attendances")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=False)
    plan_name = Column(String(50), default="Basic")  # Basic, Premium, Quarterly, Yearly
    start_date = Column(DateTime, default=datetime.now)
    end_date = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)

    user = relationship("User", back_populates="subscriptions")
    gym = relationship("Gym", back_populates="subscriptions")


class Article(Base):
    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    excerpt = Column(Text, nullable=True)    # Short summary shown in list
    content = Column(Text, nullable=True)   # Full article body
    category = Column(String(50), default="Fitness Tips")
    author = Column(String(100), default="Admin")
    status = Column(String(20), default="Draft")  # Draft or Published
    views = Column(Integer, default=0)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.now)


class Leaderboard(Base):
    __tablename__ = "leaderboard"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, index=True, nullable=False)
    points = Column(Integer, default=0)  # Points earned from check-ins
    updated_at = Column(DateTime, default=datetime.now)

    user = relationship("User", back_populates="leaderboard")
