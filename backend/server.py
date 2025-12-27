from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'nicepanda-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DAYS = 30

security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()
api_router = APIRouter(prefix="/api")

# =============== MODELS ===============

class UserRegister(BaseModel):
    pseudonym: str
    password: str

class UserLogin(BaseModel):
    pseudonym: str
    password: str

class AuthResponse(BaseModel):
    token: str
    pseudonym: str
    user_id: str

class CustomMood(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    bg_color: str
    text_color: str
    border_color: str
    user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomMoodCreate(BaseModel):
    name: str
    bg_color: str
    text_color: str
    border_color: str

class Post(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    content: str
    mood: str
    user_id: str
    pseudonym: str
    pawprints: int = 0
    hugs: int = 0
    pawprinted_by: List[str] = Field(default_factory=list)
    hugged_by: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PostCreate(BaseModel):
    content: str
    mood: str

class MoodData(BaseModel):
    mood: str
    count: int

# =============== AUTHENTICATION ===============

def create_jwt_token(user_id: str, pseudonym: str) -> str:
    payload = {
        'user_id': user_id,
        'pseudonym': pseudonym,
        'exp': datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_jwt_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_jwt_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# =============== AUTH ROUTES ===============

@api_router.post("/auth/register", response_model=AuthResponse)
async def register(user_data: UserRegister):
    # Check if pseudonym exists
    existing_user = await db.users.find_one({"pseudonym": user_data.pseudonym}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Pseudonym already taken")
    
    # Hash password
    hashed_password = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    # Create user
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "pseudonym": user_data.pseudonym,
        "password": hashed_password.decode('utf-8'),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Generate token
    token = create_jwt_token(user_id, user_data.pseudonym)
    
    return AuthResponse(
        token=token,
        pseudonym=user_data.pseudonym,
        user_id=user_id
    )

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(user_data: UserLogin):
    # Find user
    user = await db.users.find_one({"pseudonym": user_data.pseudonym}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not bcrypt.checkpw(user_data.password.encode('utf-8'), user['password'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate token
    token = create_jwt_token(user['id'], user['pseudonym'])
    
    return AuthResponse(
        token=token,
        pseudonym=user['pseudonym'],
        user_id=user['id']
    )

# =============== POST ROUTES ===============

@api_router.get("/posts", response_model=List[Post])
async def get_posts(limit: int = 50, skip: int = 0):
    posts = await db.posts.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Convert ISO strings back to datetime
    for post in posts:
        if isinstance(post.get('created_at'), str):
            post['created_at'] = datetime.fromisoformat(post['created_at'])
    
    return posts

@api_router.post("/posts", response_model=Post)
async def create_post(post_data: PostCreate, current_user: dict = Depends(get_current_user)):
    # Validate content length
    if len(post_data.content) > 500:
        raise HTTPException(status_code=400, detail="Content exceeds 500 characters")
    
    post = Post(
        content=post_data.content,
        mood=post_data.mood,
        user_id=current_user['id'],
        pseudonym=current_user['pseudonym']
    )
    
    # Convert to dict and serialize datetime
    post_dict = post.model_dump()
    post_dict['created_at'] = post_dict['created_at'].isoformat()
    
    await db.posts.insert_one(post_dict)
    
    return post

@api_router.post("/posts/{post_id}/pawprint")
async def toggle_pawprint(post_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user['id']
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    pawprinted_by = post.get('pawprinted_by', [])
    
    if user_id in pawprinted_by:
        # Remove pawprint
        await db.posts.update_one(
            {"id": post_id},
            {
                "$inc": {"pawprints": -1},
                "$pull": {"pawprinted_by": user_id}
            }
        )
        return {"pawprinted": False, "pawprints": post.get('pawprints', 0) - 1}
    else:
        # Add pawprint
        await db.posts.update_one(
            {"id": post_id},
            {
                "$inc": {"pawprints": 1},
                "$addToSet": {"pawprinted_by": user_id}
            }
        )
        return {"pawprinted": True, "pawprints": post.get('pawprints', 0) + 1}

@api_router.post("/posts/{post_id}/hug")
async def toggle_hug(post_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user['id']
    post = await db.posts.find_one({"id": post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    hugged_by = post.get('hugged_by', [])
    
    if user_id in hugged_by:
        # Remove hug
        await db.posts.update_one(
            {"id": post_id},
            {
                "$inc": {"hugs": -1},
                "$pull": {"hugged_by": user_id}
            }
        )
        return {"hugged": False, "hugs": post.get('hugs', 0) - 1}
    else:
        # Add hug
        await db.posts.update_one(
            {"id": post_id},
            {
                "$inc": {"hugs": 1},
                "$addToSet": {"hugged_by": user_id}
            }
        )
        return {"hugged": True, "hugs": post.get('hugs', 0) + 1}

# =============== PROFILE ROUTES ===============

@api_router.get("/profile/me")
async def get_profile(current_user: dict = Depends(get_current_user)):
    # Get user's posts
    posts = await db.posts.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Convert ISO strings
    for post in posts:
        if isinstance(post.get('created_at'), str):
            post['created_at'] = datetime.fromisoformat(post['created_at'])
    
    # Calculate mood statistics
    mood_counts: Dict[str, int] = {}
    for post in posts:
        mood = post.get('mood', 'neutral')
        mood_counts[mood] = mood_counts.get(mood, 0) + 1
    
    mood_stats = [MoodData(mood=mood, count=count) for mood, count in mood_counts.items()]
    
    return {
        "user": {
            "id": current_user['id'],
            "pseudonym": current_user['pseudonym']
        },
        "posts": posts,
        "mood_stats": mood_stats,
        "total_posts": len(posts)
    }

# =============== CUSTOM MOOD ROUTES ===============

@api_router.post("/moods/custom", response_model=CustomMood)
async def create_custom_mood(mood_data: CustomMoodCreate, current_user: dict = Depends(get_current_user)):
    custom_mood = CustomMood(
        name=mood_data.name,
        bg_color=mood_data.bg_color,
        text_color=mood_data.text_color,
        border_color=mood_data.border_color,
        user_id=current_user['id']
    )
    
    mood_dict = custom_mood.model_dump()
    mood_dict['created_at'] = mood_dict['created_at'].isoformat()
    
    await db.custom_moods.insert_one(mood_dict)
    
    return custom_mood

@api_router.get("/moods")
async def get_moods(current_user: dict = Depends(get_current_user)):
    # System moods
    system_moods = [
        {"name": "joy", "bg_color": "#FFF9C4", "text_color": "#5D4037", "border_color": "#FFF59D"},
        {"name": "sadness", "bg_color": "#E3F2FD", "text_color": "#0D47A1", "border_color": "#BBDEFB"},
        {"name": "anger", "bg_color": "#FFCDD2", "text_color": "#B71C1C", "border_color": "#EF9A9A"},
        {"name": "fear", "bg_color": "#E1BEE7", "text_color": "#4A148C", "border_color": "#CE93D8"},
        {"name": "disgust", "bg_color": "#C8E6C9", "text_color": "#1B5E20", "border_color": "#A5D6A7"},
        {"name": "surprise", "bg_color": "#FFE0B2", "text_color": "#E65100", "border_color": "#FFCC80"},
        {"name": "neutral", "bg_color": "#F5F5F5", "text_color": "#616161", "border_color": "#E0E0E0"},
        {"name": "hope", "bg_color": "#E0F2F1", "text_color": "#004D40", "border_color": "#B2DFDB"},
        {"name": "love", "bg_color": "#F8BBD0", "text_color": "#880E4F", "border_color": "#F48FB1"},
        {"name": "melancholy", "bg_color": "#D7CCC8", "text_color": "#3E2723", "border_color": "#BCAAA4"},
        {"name": "anxious", "bg_color": "#F3E5F5", "text_color": "#4A148C", "border_color": "#E1BEE7"},
        {"name": "grateful", "bg_color": "#FFF8E1", "text_color": "#F57F17", "border_color": "#FFECB3"},
        {"name": "peaceful", "bg_color": "#E8F5E9", "text_color": "#1B5E20", "border_color": "#C8E6C9"},
        {"name": "excited", "bg_color": "#FCE4EC", "text_color": "#C2185B", "border_color": "#F8BBD0"},
        {"name": "lonely", "bg_color": "#ECEFF1", "text_color": "#455A64", "border_color": "#CFD8DC"},
    ]
    
    # User's custom moods
    custom_moods = await db.custom_moods.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    return {
        "system_moods": system_moods,
        "custom_moods": custom_moods
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()