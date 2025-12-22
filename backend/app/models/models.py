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
    created_at = Column(DateTime, default=datetime.utcnow)

    workouts = relationship(
        "Workout", back_populates="user", cascade="all, delete-orphan"
    )
    attendances = relationship(
        "Attendance", back_populates="user", cascade="all, delete-orphan"
    )
    subscriptions = relationship(
        "Subscription", back_populates="user", cascade="all, delete-orphan"
    )


class Gym(Base):
    __tablename__ = "gyms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    location = Column(String, nullable=False)
    qr_code = Column(Text, nullable=True)  # For QR attendance
    is_active = Column(Boolean, default=True)

    workouts = relationship(
        "Workout", back_populates="gym", cascade="all, delete-orphan"
    )
    subscriptions = relationship(
        "Subscription", back_populates="gym", cascade="all, delete-orphan"
    )


class Workout(Base):
    __tablename__ = "workouts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=False)
    activity = Column(String, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    calories_burned = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="workouts")
    gym = relationship("Gym", back_populates="workouts")


class Attendance(Base):
    __tablename__ = "attendances"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=False)
    check_in = Column(DateTime, default=datetime.utcnow)
    check_out = Column(DateTime, nullable=True)  # Optional checkout time

    user = relationship("User", back_populates="attendances")
    gym = relationship("Gym")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    gym_id = Column(Integer, ForeignKey("gyms.id"), index=True, nullable=False)
    start_date = Column(DateTime, default=datetime.utcnow)
    end_date = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)

    user = relationship("User", back_populates="subscriptions")
    gym = relationship("Gym", back_populates="subscriptions")
