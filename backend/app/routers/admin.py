from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, date, timedelta
from typing import List, Optional
from pydantic import BaseModel

from app.models.models import User, Gym, Attendance, Subscription
from app.core.database import SessionLocal

router = APIRouter(prefix="/admin", tags=["admin"])

# DB dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ============ Pydantic Schemas ============
class MemberResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    status: str
    plan: Optional[str] = None
    attendance_percentage: float
    join_date: str
    avatar: str

class MemberCreate(BaseModel):
    name: str
    email: str
    password: str
    phone: Optional[str] = None

class MemberUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[str] = None

class SubscriptionPlanResponse(BaseModel):
    id: int
    name: str
    price: float
    duration: str
    duration_days: int
    features: List[str]
    active_users: int
    revenue: float
    popular: bool
    color: str

class SubscriptionPlanCreate(BaseModel):
    name: str
    price: float
    duration: str
    duration_days: int
    features: List[str]
    popular: bool = False
    color: str = "primary"

class ArticleResponse(BaseModel):
    id: int
    title: str
    excerpt: str
    content: str
    author: str
    category: str
    status: str
    published_at: Optional[str] = None
    views: int
    image: Optional[str] = None

class ArticleCreate(BaseModel):
    title: str
    excerpt: str
    content: str
    category: str
    image: Optional[str] = None

class ArticleUpdate(BaseModel):
    title: Optional[str] = None
    excerpt: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    status: Optional[str] = None
    image: Optional[str] = None

class TrafficResponse(BaseModel):
    current_count: int
    max_capacity: int
    occupancy_percentage: float
    status: str

# ============ Dashboard Overview ============
@router.get("/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    # Total members (users with role='user')
    total_members = db.query(User).filter(User.role == "user").count()
    
    # Active members (users with active subscriptions)
    active_members = db.query(func.count(func.distinct(Subscription.user_id))).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.utcnow()
    ).scalar() or 0
    
    # Today's check-ins
    checkins_today = db.query(Attendance).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).count()
    
    # Monthly revenue (mock calculation based on subscriptions)
    month_start = today.replace(day=1)
    month_start_dt = datetime.combine(month_start, datetime.min.time())
    monthly_subscriptions = db.query(Subscription).filter(
        Subscription.start_date >= month_start_dt,
        Subscription.is_active == True
    ).count()
    monthly_revenue = monthly_subscriptions * 3500  # Average subscription price
    
    # Peak hours data (last 7 days)
    peak_hours = []
    for hour in range(5, 23):  # 5 AM to 10 PM
        hour_checkins = db.query(Attendance).filter(
            func.extract('hour', Attendance.check_in) == hour,
            Attendance.check_in >= datetime.utcnow() - timedelta(days=7)
        ).count()
        peak_hours.append({
            "hour": f"{hour:02d}:00",
            "count": hour_checkins
        })
    
    # Recent check-ins
    recent_checkins = db.query(Attendance).join(User).order_by(
        Attendance.check_in.desc()
    ).limit(10).all()
    
    recent_list = []
    for att in recent_checkins:
        user = db.query(User).filter(User.id == att.user_id).first()
        gym = db.query(Gym).filter(Gym.id == att.gym_id).first()
        if user:
            recent_list.append({
                "id": att.id,
                "member_name": user.name,
                "member_avatar": user.name[:2].upper(),
                "gym_name": gym.name if gym else "Unknown",
                "check_in_time": att.check_in.strftime("%I:%M %p"),
                "date": att.check_in.date().isoformat()
            })
    
    return {
        "total_members": total_members,
        "active_members": active_members,
        "checkins_today": checkins_today,
        "monthly_revenue": monthly_revenue,
        "peak_hours": peak_hours,
        "recent_checkins": recent_list,
        "live_status": {
            "current_count": checkins_today,
            "max_capacity": 100,
            "status": "Normal" if checkins_today < 60 else "Busy"
        }
    }

# ============ Members ============
@router.get("/members")
def get_members(
    search: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.role == "user")
    
    if search:
        query = query.filter(
            (User.name.ilike(f"%{search}%")) | 
            (User.email.ilike(f"%{search}%"))
        )
    
    users = query.offset(skip).limit(limit).all()
    total = query.count()
    
    members = []
    for user in users:
        # Get subscription info
        subscription = db.query(Subscription).filter(
            Subscription.user_id == user.id,
            Subscription.is_active == True,
            Subscription.end_date >= datetime.utcnow()
        ).first()
        
        # Calculate attendance percentage (last 30 days)
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        attendance_count = db.query(Attendance).filter(
            Attendance.user_id == user.id,
            Attendance.check_in >= thirty_days_ago
        ).count()
        attendance_pct = min(100, round((attendance_count / 30) * 100, 1))
        
        # Determine status
        if subscription:
            user_status = "Active"
            plan = "Premium" if (subscription.end_date - subscription.start_date).days > 90 else "Basic"
        else:
            user_status = "Inactive"
            plan = None
        
        if status and status.lower() != "all":
            if status.lower() != user_status.lower():
                continue
        
        members.append({
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "phone": "+977 98XXXXXXXX",  # Placeholder
            "plan": plan or "No Plan",
            "status": user_status,
            "attendance": attendance_pct,
            "join_date": user.created_at.date().isoformat() if user.created_at is not None else date.today().isoformat(),
            "avatar": user.name[:2].upper()
        })
    
    return {
        "members": members,
        "total": total,
        "skip": skip,
        "limit": limit
    }

@router.get("/members/stats")
def get_member_stats(db: Session = Depends(get_db)):
    total = db.query(User).filter(User.role == "user").count()
    
    # Active (have active subscription)
    active = db.query(func.count(func.distinct(Subscription.user_id))).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.utcnow()
    ).scalar() or 0
    
    # Inactive
    inactive = total - active
    
    # Expired (had subscription but expired)
    expired = db.query(func.count(func.distinct(Subscription.user_id))).filter(
        Subscription.is_active == False
    ).scalar() or 0
    
    return {
        "total": total,
        "active": active,
        "inactive": inactive,
        "expired": expired
    }

@router.get("/members/{member_id}")
def get_member_detail(member_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == member_id, User.role == "user").first()
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
    
    subscription = db.query(Subscription).filter(
        Subscription.user_id == user.id,
        Subscription.is_active == True
    ).first()
    
    attendance_history = db.query(Attendance).filter(
        Attendance.user_id == user.id
    ).order_by(Attendance.check_in.desc()).limit(30).all()
    
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at.isoformat() if user.created_at is not None else None,
        "subscription": {
            "start_date": subscription.start_date.isoformat() if subscription else None,
            "end_date": subscription.end_date.isoformat() if subscription else None,
            "is_active": subscription.is_active if subscription else False
        } if subscription else None,
        "attendance_count": len(attendance_history),
        "recent_attendance": [
            {"date": att.check_in.date().isoformat(), "time": att.check_in.strftime("%I:%M %p")}
            for att in attendance_history[:10]
        ]
    }

@router.delete("/members/{member_id}")
def delete_member(member_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == member_id, User.role == "user").first()
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
    
    db.delete(user)
    db.commit()
    return {"message": "Member deleted successfully"}

@router.patch("/members/{member_id}/suspend")
def suspend_member(member_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == member_id, User.role == "user").first()
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
    
    # Deactivate all subscriptions
    db.query(Subscription).filter(Subscription.user_id == member_id).update({"is_active": False})
    db.commit()
    
    return {"message": "Member suspended successfully"}

# ============ Subscriptions ============
@router.get("/subscriptions")
def get_subscriptions(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    subscriptions = db.query(Subscription).order_by(
        Subscription.start_date.desc()
    ).offset(skip).limit(limit).all()
    
    result = []
    for sub in subscriptions:
        user = db.query(User).filter(User.id == sub.user_id).first()
        gym = db.query(Gym).filter(Gym.id == sub.gym_id).first()
        
        duration_days = (sub.end_date - sub.start_date).days
        plan_type = "Yearly" if duration_days > 300 else "Quarterly" if duration_days > 60 else "Monthly" if duration_days > 20 else "Basic"
        
        # Estimate price based on duration
        price = 30000 if duration_days > 300 else 9000 if duration_days > 60 else 3500 if duration_days > 20 else 1500
        
        result.append({
            "id": sub.id,
            "member": user.name if user else "Unknown",
            "plan": plan_type,
            "date": sub.start_date.date().isoformat(),
            "amount": price,
            "status": "Active" if getattr(sub, 'is_active', False) and getattr(sub, 'end_date', datetime.min) >= datetime.utcnow() else "Expiring Soon" if getattr(sub, 'is_active', False) and getattr(sub, 'end_date', datetime.min) < datetime.utcnow() + timedelta(days=7) else "Expired"
        })
    
    return result

@router.get("/subscriptions/stats")
def get_subscription_stats(db: Session = Depends(get_db)):
    total = db.query(Subscription).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.utcnow()
    ).count()
    
    # Calculate monthly revenue
    month_start = date.today().replace(day=1)
    month_start_dt = datetime.combine(month_start, datetime.min.time())
    
    new_subs_this_month = db.query(Subscription).filter(
        Subscription.start_date >= month_start_dt
    ).count()
    
    monthly_revenue = new_subs_this_month * 3500  # Average
    
    # Expiring soon (within 7 days)
    expiring_soon = db.query(Subscription).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.utcnow(),
        Subscription.end_date <= datetime.utcnow() + timedelta(days=7)
    ).count()
    
    return {
        "total_subscribers": total,
        "monthly_revenue": monthly_revenue,
        "growth_rate": 12.5,  # Mock
        "expiring_soon": expiring_soon
    }

@router.get("/subscription-plans")
def get_subscription_plans(db: Session = Depends(get_db)):
    # These would typically come from a SubscriptionPlan table
    # For now, return mock data based on actual subscriptions
    
    plans = [
        {
            "id": 1,
            "name": "Basic",
            "price": 1500,
            "duration": "month",
            "duration_days": 30,
            "color": "secondary",
            "features": [
                "Access to gym equipment",
                "Locker room access",
                "Basic fitness assessment",
                "Operating hours: 6AM - 10PM"
            ],
            "active_users": db.query(Subscription).filter(
                Subscription.is_active == True,
                func.extract('day', Subscription.end_date - Subscription.start_date) <= 35
            ).count(),
            "revenue": 0,
            "popular": False
        },
        {
            "id": 2,
            "name": "Premium",
            "price": 3500,
            "duration": "month",
            "duration_days": 30,
            "color": "primary",
            "features": [
                "All Basic features",
                "Personal trainer (2 sessions/week)",
                "Group classes access",
                "Nutrition consultation",
                "24/7 gym access",
                "Sauna & steam room"
            ],
            "active_users": db.query(Subscription).filter(
                Subscription.is_active == True
            ).count() // 2,
            "revenue": 0,
            "popular": True
        },
        {
            "id": 3,
            "name": "Quarterly",
            "price": 9000,
            "duration": "quarter",
            "duration_days": 90,
            "color": "amber",
            "features": [
                "All Premium features",
                "10% discount on monthly rate",
                "Priority booking for classes",
                "Guest passes (2/month)"
            ],
            "active_users": db.query(Subscription).filter(
                Subscription.is_active == True,
                func.extract('day', Subscription.end_date - Subscription.start_date) > 60,
                func.extract('day', Subscription.end_date - Subscription.start_date) <= 100
            ).count(),
            "revenue": 0,
            "popular": False
        },
        {
            "id": 4,
            "name": "Yearly",
            "price": 30000,
            "duration": "year",
            "duration_days": 365,
            "color": "purple",
            "features": [
                "All Premium features",
                "30% discount on monthly rate",
                "Unlimited guest passes",
                "Free merchandise",
                "Priority support",
                "Annual health checkup"
            ],
            "active_users": db.query(Subscription).filter(
                Subscription.is_active == True,
                func.extract('day', Subscription.end_date - Subscription.start_date) > 300
            ).count(),
            "revenue": 0,
            "popular": False
        }
    ]
    
    # Calculate revenue for each plan
    for plan in plans:
        plan["revenue"] = plan["active_users"] * plan["price"]
    
    return plans

# ============ Traffic ============
@router.get("/traffic")
def get_gym_traffic(db: Session = Depends(get_db)):
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    # Current people (checked in today, not checked out)
    current_count = db.query(Attendance).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end,
        Attendance.check_out == None
    ).count()
    
    max_capacity = 100
    occupancy = (current_count / max_capacity) * 100
    
    if occupancy >= 80:
        status = "Very Busy"
    elif occupancy >= 60:
        status = "Busy"
    elif occupancy >= 30:
        status = "Normal"
    else:
        status = "Low"
    
    return {
        "current_count": current_count,
        "max_capacity": max_capacity,
        "occupancy_percentage": round(occupancy, 1),
        "status": status
    }

@router.get("/traffic/stats")
def get_traffic_stats(db: Session = Depends(get_db)):
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    yesterday = today - timedelta(days=1)
    yesterday_start = datetime.combine(yesterday, datetime.min.time())
    yesterday_end = datetime.combine(yesterday, datetime.max.time())
    
    # Today's stats
    total_checkins_today = db.query(Attendance).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).count()
    
    # Yesterday's stats for comparison
    total_checkins_yesterday = db.query(Attendance).filter(
        Attendance.check_in >= yesterday_start,
        Attendance.check_in <= yesterday_end
    ).count()
    
    # Calculate change percentage
    if total_checkins_yesterday > 0:
        change = ((total_checkins_today - total_checkins_yesterday) / total_checkins_yesterday) * 100
    else:
        change = 100 if total_checkins_today > 0 else 0
    
    # Unique visitors today
    unique_visitors = db.query(func.count(func.distinct(Attendance.user_id))).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).scalar() or 0
    
    return {
        "total_checkins": total_checkins_today,
        "checkins_change": round(change, 1),
        "avg_session_duration": "1h 15m",  # Would need check_out data
        "peak_occupancy": 82,  # Mock
        "unique_visitors": unique_visitors
    }

@router.get("/traffic/hourly")
def get_hourly_traffic(db: Session = Depends(get_db), target_date: Optional[str] = None):
    if target_date:
        check_date = datetime.strptime(target_date, "%Y-%m-%d").date()
    else:
        check_date = date.today()
    
    hourly_data = []
    for hour in range(24):
        hour_start = datetime.combine(check_date, datetime.min.time()) + timedelta(hours=hour)
        hour_end = hour_start + timedelta(hours=1)
        
        count = db.query(Attendance).filter(
            Attendance.check_in >= hour_start,
            Attendance.check_in < hour_end
        ).count()
        
        hourly_data.append({
            "hour": f"{hour:02d}:00",
            "count": count
        })
    
    return hourly_data

@router.get("/attendance/recent")
def get_recent_attendance(limit: int = 10, db: Session = Depends(get_db)):
    attendances = db.query(Attendance).order_by(
        Attendance.check_in.desc()
    ).limit(limit).all()
    
    result = []
    for att in attendances:
        user = db.query(User).filter(User.id == att.user_id).first()
        gym = db.query(Gym).filter(Gym.id == att.gym_id).first()
        
        if user:
            result.append({
                "id": att.id,
                "member_name": user.name,
                "member_avatar": user.name[:2].upper(),
                "gym_name": gym.name if gym else "Unknown",
                "check_in_time": att.check_in.strftime("%I:%M %p"),
                "date": att.check_in.date().isoformat()
            })
    
    return result

# ============ Articles ============
# Note: Would need an Article model - for now return mock data
@router.get("/articles")
def get_articles(
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    # Mock articles - would come from Articles table
    articles = [
        {
            "id": 1,
            "title": "10 Best Exercises for Building Core Strength",
            "excerpt": "A comprehensive guide to strengthening your core muscles with these proven exercises...",
            "content": "",
            "author": "Admin",
            "category": "Fitness Tips",
            "status": "Published",
            "published_at": "2024-05-18",
            "views": 1234,
            "image": True
        },
        {
            "id": 2,
            "title": "Nutrition Guide: Pre and Post Workout Meals",
            "excerpt": "What you eat before and after your workout can significantly impact your results...",
            "content": "",
            "author": "Admin",
            "category": "Nutrition",
            "status": "Published",
            "published_at": "2024-05-15",
            "views": 892,
            "image": True
        },
        {
            "id": 3,
            "title": "Benefits of Morning vs Evening Workouts",
            "excerpt": "Discover the pros and cons of working out at different times of the day...",
            "content": "",
            "author": "Admin",
            "category": "Fitness Tips",
            "status": "Draft",
            "published_at": None,
            "views": 0,
            "image": False
        },
        {
            "id": 4,
            "title": "How to Stay Motivated on Your Fitness Journey",
            "excerpt": "Tips and strategies to keep you motivated and consistent with your fitness goals...",
            "content": "",
            "author": "Admin",
            "category": "Motivation",
            "status": "Published",
            "published_at": "2024-05-10",
            "views": 2156,
            "image": True
        },
        {
            "id": 5,
            "title": "Understanding Protein Requirements for Muscle Growth",
            "excerpt": "Learn how much protein you really need and the best sources for muscle building...",
            "content": "",
            "author": "Admin",
            "category": "Nutrition",
            "status": "Draft",
            "published_at": None,
            "views": 0,
            "image": True
        },
    ]
    
    # Apply filters
    if search:
        articles = [a for a in articles if search.lower() in a["title"].lower()]
    if category and category != "All":
        articles = [a for a in articles if a["category"] == category]
    if status and status != "all":
        articles = [a for a in articles if a["status"].lower() == status.lower()]
    
    return {
        "articles": articles[skip:skip+limit],
        "total": len(articles)
    }

@router.get("/articles/stats")
def get_article_stats(db: Session = Depends(get_db)):
    # Mock stats
    return {
        "total": 5,
        "published": 3,
        "drafts": 2,
        "total_views": 4282
    }

# ============ Settings ============
@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    # Return gym settings - would come from a Settings table
    gym = db.query(Gym).first()
    
    return {
        "gym_name": gym.name if gym else "FitYatra Gym & Fitness Center",
        "address": gym.location if gym else "Thamel, Kathmandu, Nepal",
        "phone": "+977 01-4123456",
        "email": "contact@fityatra.com",
        "website": "https://fityatra.com",
        "capacity": 100,
        "opening_time": "05:00",
        "closing_time": "22:00"
    }

@router.put("/settings")
def update_settings(settings_data: dict, db: Session = Depends(get_db)):
    # Would update settings in database
    return {"message": "Settings updated successfully"}

@router.put("/profile")
def update_profile(profile_data: dict, db: Session = Depends(get_db)):
    # Would update admin profile
    return {"message": "Profile updated successfully"}

@router.post("/change-password")
def change_password(password_data: dict, db: Session = Depends(get_db)):
    # Would verify current password and update to new one
    return {"message": "Password changed successfully"}
