from pydantic import BaseModel, EmailStr

class UserCreate(BaseModel):
    name: str            # matches database schema
    email: EmailStr
    password: str
    role: str = "admin"  

class UserRead(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True
