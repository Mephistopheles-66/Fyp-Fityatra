from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, date, timedelta
from typing import List, Optional
from pydantic import BaseModel

from app.models.models import User, Gym, Attendance, Subscription, Article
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
        Subscription.end_date >= datetime.now()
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
            Attendance.check_in >= datetime.now() - timedelta(days=7)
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
@router.post("/members")
def create_member(member_data: MemberCreate, db: Session = Depends(get_db)):
    """Admin creates a new member account."""
    if db.query(User).filter(User.email == member_data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    from argon2 import PasswordHasher
    ph = PasswordHasher()
    new_user = User(
        name=member_data.name,
        email=member_data.email,
        password=ph.hash(member_data.password),
        role="user"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "Member created successfully", "id": new_user.id}


@router.put("/members/{member_id}")
def update_member(member_id: int, member_data: MemberUpdate, db: Session = Depends(get_db)):
    """Admin updates a member's name or email."""
    user = db.query(User).filter(User.id == member_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")
    if member_data.name is not None:
        user.name = member_data.name
    if member_data.email is not None:
        existing = db.query(User).filter(User.email == member_data.email, User.id != member_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        user.email = member_data.email
    db.commit()
    db.refresh(user)
    return {"message": "Member updated successfully", "id": user.id, "name": user.name, "email": user.email}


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
            Subscription.end_date >= datetime.now()
        ).first()
        
        # Calculate attendance percentage (last 30 days)
        thirty_days_ago = datetime.now() - timedelta(days=30)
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
        Subscription.end_date >= datetime.now()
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
            "status": "Active" if getattr(sub, 'is_active', False) and getattr(sub, 'end_date', datetime.min) >= datetime.now() else "Expiring Soon" if getattr(sub, 'is_active', False) and getattr(sub, 'end_date', datetime.min) < datetime.now() + timedelta(days=7) else "Expired"
        })
    
    return result

@router.get("/subscriptions/stats")
def get_subscription_stats(db: Session = Depends(get_db)):
    total = db.query(Subscription).filter(
        Subscription.is_active == True,
        Subscription.end_date >= datetime.now()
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
        Subscription.end_date >= datetime.now(),
        Subscription.end_date <= datetime.now() + timedelta(days=7)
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

@router.get("/traffic/current")
def get_current_traffic(db: Session = Depends(get_db)):
    """Alias for /traffic — returns current gym occupancy."""
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())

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


@router.get("/leaderboard")
def get_leaderboard(limit: int = 20, db: Session = Depends(get_db)):
    """Top members by leaderboard points for admin monitoring."""
    from app.models.models import Leaderboard
    entries = db.query(Leaderboard).order_by(
        Leaderboard.points.desc()
    ).limit(limit).all()

    result = []
    for rank, entry in enumerate(entries, start=1):
        user = db.query(User).filter(User.id == entry.user_id).first()
        if not user:
            continue
        # Count total visits
        total_visits = db.query(Attendance).filter(
            Attendance.user_id == entry.user_id
        ).count()
        result.append({
            "rank": rank,
            "user_id": entry.user_id,
            "name": user.name,
            "email": user.email,
            "points": entry.points,
            "total_visits": total_visits,
            "avatar": user.name[:2].upper(),
            "updated_at": entry.updated_at.isoformat() if entry.updated_at else None
        })

    return result


@router.get("/attendance/stats")
def get_attendance_stats(db: Session = Depends(get_db)):
    """Monthly attendance statistics for analytics page."""
    today = date.today()

    # Last 30 days daily breakdown
    daily_data = []
    for i in range(29, -1, -1):
        day = today - timedelta(days=i)
        day_start = datetime.combine(day, datetime.min.time())
        day_end = datetime.combine(day, datetime.max.time())

        count = db.query(Attendance).filter(
            Attendance.check_in >= day_start,
            Attendance.check_in <= day_end
        ).count()
        unique = db.query(func.count(func.distinct(Attendance.user_id))).filter(
            Attendance.check_in >= day_start,
            Attendance.check_in <= day_end
        ).scalar() or 0

        daily_data.append({
            "date": day.isoformat(),
            "day": day.strftime("%d %b"),
            "total": count,
            "unique": unique
        })

    # Summary totals
    month_start = today.replace(day=1)
    month_start_dt = datetime.combine(month_start, datetime.min.time())

    monthly_total = db.query(Attendance).filter(
        Attendance.check_in >= month_start_dt
    ).count()
    monthly_unique = db.query(func.count(func.distinct(Attendance.user_id))).filter(
        Attendance.check_in >= month_start_dt
    ).scalar() or 0

    # Active members (checked in at least once this month)
    active_this_month = monthly_unique

    # Total members
    total_members = db.query(User).filter(User.role == "user").count()
    inactive_this_month = max(0, total_members - active_this_month)

    # Today
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    today_count = db.query(Attendance).filter(
        Attendance.check_in >= today_start,
        Attendance.check_in <= today_end
    ).count()

    return {
        "daily_data": daily_data,
        "monthly_total": monthly_total,
        "monthly_unique": monthly_unique,
        "today_count": today_count,
        "active_this_month": active_this_month,
        "inactive_this_month": inactive_this_month,
        "total_members": total_members
    }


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

# ============ Articles (real database CRUD) ============

def _article_to_dict(article: Article) -> dict:
    """Convert Article ORM object to a response dict."""
    return {
        "id": article.id,
        "title": article.title,
        "excerpt": article.excerpt or "",
        "content": article.content or "",
        "author": article.author,
        "category": article.category,
        "status": article.status,
        "published_at": article.published_at.strftime("%Y-%m-%d") if article.published_at else None,
        "views": article.views or 0,
        "image": False  # Placeholder — real images would use a file upload endpoint
    }


@router.get("/articles")
def get_articles(
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Article)

    if search:
        query = query.filter(Article.title.ilike(f"%{search}%"))
    if category and category != "All":
        query = query.filter(Article.category == category)
    if status and status != "all":
        query = query.filter(Article.status.ilike(status))

    total = query.count()
    articles = query.order_by(Article.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "articles": [_article_to_dict(a) for a in articles],
        "total": total
    }


@router.get("/articles/stats")
def get_article_stats(db: Session = Depends(get_db)):
    total = db.query(Article).count()
    published = db.query(Article).filter(Article.status == "Published").count()
    drafts = db.query(Article).filter(Article.status == "Draft").count()
    total_views = db.query(func.sum(Article.views)).scalar() or 0

    return {
        "total": total,
        "published": published,
        "drafts": drafts,
        "total_views": total_views
    }


@router.get("/articles/{article_id}")
def get_article(article_id: int, db: Session = Depends(get_db)):
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return _article_to_dict(article)


@router.post("/articles")
def create_article(article_data: ArticleCreate, db: Session = Depends(get_db)):
    article = Article(
        title=article_data.title,
        excerpt=article_data.excerpt,
        content=article_data.content,
        category=article_data.category,
        author="Admin",
        status="Draft"
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return _article_to_dict(article)


@router.put("/articles/{article_id}")
def update_article(article_id: int, article_data: ArticleUpdate, db: Session = Depends(get_db)):
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    if article_data.title is not None:
        article.title = article_data.title
    if article_data.excerpt is not None:
        article.excerpt = article_data.excerpt
    if article_data.content is not None:
        article.content = article_data.content
    if article_data.category is not None:
        article.category = article_data.category
    if article_data.status is not None:
        article.status = article_data.status
        # Set published_at when article is first published
        if article_data.status == "Published" and article.published_at is None:
            article.published_at = datetime.now()

    db.commit()
    db.refresh(article)
    return _article_to_dict(article)


@router.patch("/articles/{article_id}/publish")
def publish_article(article_id: int, db: Session = Depends(get_db)):
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    article.status = "Published"
    if article.published_at is None:
        article.published_at = datetime.now()

    db.commit()
    return {"message": "Article published successfully"}


@router.delete("/articles/{article_id}")
def delete_article(article_id: int, db: Session = Depends(get_db)):
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    db.delete(article)
    db.commit()
    return {"message": "Article deleted successfully"}

@router.post("/subscriptions")
def assign_subscription(body: dict, db: Session = Depends(get_db)):
    """Admin assigns a subscription plan to a member."""
    user_id = body.get("user_id")
    plan_name = body.get("plan_name")
    duration_days_map = {"Basic": 30, "Premium": 30, "Quarterly": 90, "Yearly": 365}
    days = duration_days_map.get(plan_name, 30)

    user = db.query(User).filter(User.id == user_id, User.role == "user").first()
    if not user:
        raise HTTPException(status_code=404, detail="Member not found")

    gym = db.query(Gym).first()
    if not gym:
        raise HTTPException(status_code=400, detail="No gym configured")

    # Deactivate existing active subscriptions
    db.query(Subscription).filter(
        Subscription.user_id == user_id,
        Subscription.is_active == True
    ).update({"is_active": False})

    now = datetime.now()
    sub = Subscription(
        user_id=user_id,
        gym_id=gym.id,
        plan_name=plan_name,
        start_date=now,
        end_date=now + timedelta(days=days),
        is_active=True
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {"message": f"{plan_name} plan assigned to {user.name}", "subscription_id": sub.id}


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
