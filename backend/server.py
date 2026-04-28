from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ---------- Setup ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="SkillSwap API")
api = APIRouter(prefix="/api")

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
DEFAULT_CREDITS = int(os.environ.get("DEFAULT_CREDITS", "5"))
SESSION_COST = int(os.environ.get("SESSION_COST", "1"))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("skillswap")

# ---------- Helpers ----------
SkillLevel = Literal["Beginner", "Intermediate", "Advanced"]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False


def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def public_user(u: dict) -> dict:
    """Strip private fields."""
    return {
        "id": u["id"],
        "email": u["email"],
        "username": u["username"],
        "bio": u.get("bio", ""),
        "experience": u.get("experience", ""),
        "avatar_color": u.get("avatar_color", "#B4F8C8"),
        "credits": u.get("credits", DEFAULT_CREDITS),
        "teach_skills": u.get("teach_skills", []),
        "learn_skills": u.get("learn_skills", []),
        "rating_avg": u.get("rating_avg", 0),
        "rating_count": u.get("rating_count", 0),
        "created_at": u.get("created_at"),
    }


async def get_current_user(request: Request) -> dict:
    token = None
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


# ---------- Models ----------
class Skill(BaseModel):
    name: str
    level: SkillLevel


class RegisterIn(BaseModel):
    username: str
    email: EmailStr
    password: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdate(BaseModel):
    username: Optional[str] = None
    bio: Optional[str] = None
    experience: Optional[str] = None
    teach_skills: Optional[List[Skill]] = None
    learn_skills: Optional[List[Skill]] = None


class RequestIn(BaseModel):
    teacher_id: str
    skill: str
    level: SkillLevel
    message: Optional[str] = ""


class RequestRespond(BaseModel):
    action: Literal["accept", "reject"]


class SessionScheduleIn(BaseModel):
    request_id: str
    scheduled_at: str  # ISO datetime
    duration_minutes: int = 60
    meeting_link: str


class ReviewIn(BaseModel):
    session_id: str
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = ""


class MessageIn(BaseModel):
    to_user_id: str
    content: str


# ---------- Auth ----------
@api.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    if await db.users.find_one({"username": data.username}):
        raise HTTPException(400, "Username already taken")
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "username": data.username,
        "password_hash": hash_password(data.password),
        "bio": "",
        "experience": "",
        "avatar_color": "#B4F8C8",
        "credits": DEFAULT_CREDITS,
        "teach_skills": [],
        "learn_skills": [],
        "rating_avg": 0,
        "rating_count": 0,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user)
    token = create_token(user["id"], user["email"])
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"token": token, "user": public_user(user)}


@api.post("/auth/login")
async def login(data: LoginIn, response: Response):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_token(user["id"], user["email"])
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"token": token, "user": public_user(user)}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


# ---------- Profile ----------
@api.put("/users/me")
async def update_me(data: ProfileUpdate, user: dict = Depends(get_current_user)):
    update = {}
    if data.username is not None:
        # check uniqueness
        if data.username != user["username"]:
            existing = await db.users.find_one({"username": data.username})
            if existing:
                raise HTTPException(400, "Username taken")
        update["username"] = data.username
    if data.bio is not None:
        update["bio"] = data.bio
    if data.experience is not None:
        update["experience"] = data.experience
    if data.teach_skills is not None:
        update["teach_skills"] = [s.model_dump() for s in data.teach_skills]
    if data.learn_skills is not None:
        update["learn_skills"] = [s.model_dump() for s in data.learn_skills]
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return public_user(updated)


# ---------- Search teachers ----------
@api.get("/teachers/search")
async def search_teachers(
    skill: Optional[str] = None,
    level: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    query: dict = {"id": {"$ne": user["id"]}, "teach_skills.0": {"$exists": True}}
    if skill:
        regex = {"$regex": skill, "$options": "i"}
        if level and level != "Any":
            query["teach_skills"] = {"$elemMatch": {"name": regex, "level": level}}
        else:
            query["teach_skills.name"] = regex
    elif level and level != "Any":
        query["teach_skills.level"] = level
    cursor = db.users.find(query, {"_id": 0, "password_hash": 0}).limit(50)
    teachers = [public_user(u) async for u in cursor]
    return teachers


@api.get("/teachers/{teacher_id}")
async def teacher_detail(teacher_id: str, user: dict = Depends(get_current_user)):
    t = await db.users.find_one({"id": teacher_id}, {"_id": 0, "password_hash": 0})
    if not t:
        raise HTTPException(404, "Teacher not found")
    reviews = await db.reviews.find({"teacher_id": teacher_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"teacher": public_user(t), "reviews": reviews}


# ---------- Notifications ----------
async def push_notification(user_id: str, type_: str, message: str, link: str = ""):
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": type_,
        "message": message,
        "link": link,
        "read": False,
        "created_at": now_iso(),
    })


@api.get("/notifications")
async def list_notifications(user: dict = Depends(get_current_user)):
    rows = await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return rows


@api.post("/notifications/read-all")
async def mark_all_read(user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["id"]}, {"$set": {"read": True}})
    return {"ok": True}


# ---------- Requests ----------
@api.post("/requests")
async def send_request(data: RequestIn, user: dict = Depends(get_current_user)):
    if data.teacher_id == user["id"]:
        raise HTTPException(400, "Cannot request yourself")
    teacher = await db.users.find_one({"id": data.teacher_id}, {"_id": 0})
    if not teacher:
        raise HTTPException(404, "Teacher not found")
    if user.get("credits", 0) < SESSION_COST:
        raise HTTPException(400, "Insufficient credits to book a session")
    req = {
        "id": str(uuid.uuid4()),
        "learner_id": user["id"],
        "learner_username": user["username"],
        "teacher_id": teacher["id"],
        "teacher_username": teacher["username"],
        "skill": data.skill,
        "level": data.level,
        "message": data.message,
        "status": "pending",  # pending | accepted | rejected | scheduled | completed
        "created_at": now_iso(),
    }
    await db.requests.insert_one(req)
    await push_notification(
        teacher["id"],
        "request_received",
        f"{user['username']} requested a {data.level} session in {data.skill}",
        "/requests",
    )
    req.pop("_id", None)
    return req


@api.get("/requests/inbox")
async def inbox(user: dict = Depends(get_current_user)):
    rows = await db.requests.find({"teacher_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return rows


@api.get("/requests/sent")
async def sent(user: dict = Depends(get_current_user)):
    rows = await db.requests.find({"learner_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return rows


@api.post("/requests/{req_id}/respond")
async def respond_request(req_id: str, data: RequestRespond, user: dict = Depends(get_current_user)):
    req = await db.requests.find_one({"id": req_id}, {"_id": 0})
    if not req:
        raise HTTPException(404, "Request not found")
    if req["teacher_id"] != user["id"]:
        raise HTTPException(403, "Not authorized")
    if req["status"] != "pending":
        raise HTTPException(400, f"Request is already {req['status']}")
    new_status = "accepted" if data.action == "accept" else "rejected"
    await db.requests.update_one({"id": req_id}, {"$set": {"status": new_status}})
    await push_notification(
        req["learner_id"],
        f"request_{new_status}",
        f"{user['username']} {new_status} your request for {req['skill']}",
        "/requests",
    )
    req["status"] = new_status
    return req


# ---------- Sessions ----------
@api.post("/sessions/schedule")
async def schedule_session(data: SessionScheduleIn, user: dict = Depends(get_current_user)):
    req = await db.requests.find_one({"id": data.request_id}, {"_id": 0})
    if not req:
        raise HTTPException(404, "Request not found")
    if req["status"] != "accepted":
        raise HTTPException(400, "Request must be accepted before scheduling")
    if user["id"] not in (req["teacher_id"], req["learner_id"]):
        raise HTTPException(403, "Not authorized")
    learner = await db.users.find_one({"id": req["learner_id"]}, {"_id": 0})
    if learner.get("credits", 0) < SESSION_COST:
        raise HTTPException(400, "Learner has insufficient credits")
    session = {
        "id": str(uuid.uuid4()),
        "request_id": req["id"],
        "teacher_id": req["teacher_id"],
        "teacher_username": req["teacher_username"],
        "learner_id": req["learner_id"],
        "learner_username": req["learner_username"],
        "skill": req["skill"],
        "level": req["level"],
        "scheduled_at": data.scheduled_at,
        "duration_minutes": data.duration_minutes,
        "meeting_link": data.meeting_link,
        "status": "scheduled",  # scheduled | completed | cancelled
        "credit_cost": SESSION_COST,
        "credits_settled": False,
        "created_at": now_iso(),
    }
    await db.sessions.insert_one(session)
    await db.requests.update_one({"id": req["id"]}, {"$set": {"status": "scheduled"}})
    # Hold credits at completion time, but check learner has them now
    other = req["learner_id"] if user["id"] == req["teacher_id"] else req["teacher_id"]
    await push_notification(
        other,
        "session_scheduled",
        f"Session scheduled for {req['skill']} on {data.scheduled_at[:16]}",
        "/sessions",
    )
    session.pop("_id", None)
    return session


@api.get("/sessions")
async def list_sessions(user: dict = Depends(get_current_user)):
    cursor = db.sessions.find(
        {"$or": [{"teacher_id": user["id"]}, {"learner_id": user["id"]}]},
        {"_id": 0},
    ).sort("scheduled_at", 1)
    rows = await cursor.to_list(200)
    upcoming, past = [], []
    now = datetime.now(timezone.utc)
    for s in rows:
        try:
            sched = datetime.fromisoformat(s["scheduled_at"].replace("Z", "+00:00"))
        except Exception:
            sched = now
        if s["status"] == "completed" or sched < now:
            past.append(s)
        else:
            upcoming.append(s)
    return {"upcoming": upcoming, "past": past}


@api.post("/sessions/{session_id}/complete")
async def complete_session(session_id: str, user: dict = Depends(get_current_user)):
    s = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Session not found")
    if user["id"] not in (s["teacher_id"], s["learner_id"]):
        raise HTTPException(403, "Not authorized")
    if s["status"] == "completed":
        raise HTTPException(400, "Already completed")
    # Settle credits
    if not s.get("credits_settled"):
        cost = s["credit_cost"]
        learner = await db.users.find_one({"id": s["learner_id"]}, {"_id": 0})
        if learner.get("credits", 0) < cost:
            raise HTTPException(400, "Learner has insufficient credits to settle")
        await db.users.update_one({"id": s["learner_id"]}, {"$inc": {"credits": -cost}})
        await db.users.update_one({"id": s["teacher_id"]}, {"$inc": {"credits": cost}})
    await db.sessions.update_one(
        {"id": session_id},
        {"$set": {"status": "completed", "credits_settled": True, "completed_at": now_iso()}},
    )
    await push_notification(
        s["learner_id"],
        "session_completed",
        f"Session for {s['skill']} marked completed. {s['credit_cost']} credit(s) transferred.",
        "/sessions",
    )
    await push_notification(
        s["teacher_id"],
        "session_completed",
        f"You earned {s['credit_cost']} credit(s) from {s['learner_username']}.",
        "/sessions",
    )
    return {"ok": True}


# ---------- Reviews ----------
@api.post("/reviews")
async def create_review(data: ReviewIn, user: dict = Depends(get_current_user)):
    s = await db.sessions.find_one({"id": data.session_id}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Session not found")
    if s["learner_id"] != user["id"]:
        raise HTTPException(403, "Only the learner can leave a review")
    if s["status"] != "completed":
        raise HTTPException(400, "Session must be completed first")
    existing = await db.reviews.find_one({"session_id": data.session_id, "reviewer_id": user["id"]})
    if existing:
        raise HTTPException(400, "Review already submitted")
    review = {
        "id": str(uuid.uuid4()),
        "session_id": data.session_id,
        "teacher_id": s["teacher_id"],
        "reviewer_id": user["id"],
        "reviewer_username": user["username"],
        "skill": s["skill"],
        "rating": data.rating,
        "comment": data.comment or "",
        "created_at": now_iso(),
    }
    await db.reviews.insert_one(review)
    # Recompute teacher rating
    teacher = await db.users.find_one({"id": s["teacher_id"]}, {"_id": 0})
    new_count = teacher.get("rating_count", 0) + 1
    new_avg = ((teacher.get("rating_avg", 0) * teacher.get("rating_count", 0)) + data.rating) / new_count
    await db.users.update_one(
        {"id": s["teacher_id"]},
        {"$set": {"rating_avg": round(new_avg, 2), "rating_count": new_count}},
    )
    review.pop("_id", None)
    return review


# ---------- Messages ----------
@api.get("/conversations")
async def conversations(user: dict = Depends(get_current_user)):
    pipeline = [
        {"$match": {"$or": [{"from_id": user["id"]}, {"to_id": user["id"]}]}},
        {"$sort": {"created_at": -1}},
    ]
    msgs = await db.messages.aggregate(pipeline).to_list(500)
    convs = {}
    for m in msgs:
        other = m["to_id"] if m["from_id"] == user["id"] else m["from_id"]
        if other not in convs:
            convs[other] = {
                "user_id": other,
                "last_message": m["content"],
                "last_at": m["created_at"],
                "unread": 0,
            }
        if m["to_id"] == user["id"] and not m.get("read"):
            convs[other]["unread"] += 1
    # Hydrate usernames
    if convs:
        users = await db.users.find({"id": {"$in": list(convs.keys())}}, {"_id": 0}).to_list(None)
        umap = {u["id"]: u for u in users}
        result = []
        for uid, c in convs.items():
            u = umap.get(uid, {})
            c["username"] = u.get("username", "Unknown")
            c["avatar_color"] = u.get("avatar_color", "#B4F8C8")
            result.append(c)
        result.sort(key=lambda x: x["last_at"], reverse=True)
        return result
    return []


@api.get("/messages/{other_id}")
async def get_messages(other_id: str, user: dict = Depends(get_current_user)):
    rows = await db.messages.find(
        {"$or": [
            {"from_id": user["id"], "to_id": other_id},
            {"from_id": other_id, "to_id": user["id"]},
        ]},
        {"_id": 0},
    ).sort("created_at", 1).to_list(500)
    # Mark received as read
    await db.messages.update_many(
        {"from_id": other_id, "to_id": user["id"], "read": False},
        {"$set": {"read": True}},
    )
    other = await db.users.find_one({"id": other_id}, {"_id": 0})
    return {
        "messages": rows,
        "other": public_user(other) if other else None,
    }


@api.post("/messages")
async def send_message(data: MessageIn, user: dict = Depends(get_current_user)):
    if data.to_user_id == user["id"]:
        raise HTTPException(400, "Cannot message yourself")
    other = await db.users.find_one({"id": data.to_user_id}, {"_id": 0})
    if not other:
        raise HTTPException(404, "User not found")
    msg = {
        "id": str(uuid.uuid4()),
        "from_id": user["id"],
        "from_username": user["username"],
        "to_id": data.to_user_id,
        "content": data.content,
        "read": False,
        "created_at": now_iso(),
    }
    await db.messages.insert_one(msg)
    msg.pop("_id", None)
    return msg


# ---------- Health ----------
@api.get("/")
async def root():
    return {"app": "SkillSwap", "ok": True}


# ---------- App ----------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username", unique=True)
    await db.requests.create_index("teacher_id")
    await db.requests.create_index("learner_id")
    await db.sessions.create_index("teacher_id")
    await db.sessions.create_index("learner_id")
    await db.notifications.create_index("user_id")
    await db.messages.create_index([("from_id", 1), ("to_id", 1)])
    logger.info("SkillSwap startup complete")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
