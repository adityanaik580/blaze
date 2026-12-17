"""SmartSupply AI demo API. Run with: uvicorn main:app --reload"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("SMARTSUPPLY_DB", ROOT / "smartsupply.db"))
SECRET = os.getenv("SMARTSUPPLY_SECRET", "local-demo-secret-change-before-deployment")
app = FastAPI(title="SmartSupply AI API", version="1.0.0", description="Demo supply-chain API; simulated data, not live carrier or GPS data.")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://127.0.0.1:4173,http://localhost:4173").split(","), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
bearer = HTTPBearer(auto_error=False)

SHIPMENTS = [
    {"id":"SHP-2048","order_id":"ORD-8132","product":"Premium copy paper","supplier":"Northstar Paper Co.","origin":"Portland, OR","destination":"Seattle, WA","status":"Delayed","dispatched_at":"2026-12-15T11:15:00","estimated_delivery_at":"2026-12-18T16:30:00","updated_at":"2026-12-17T12:42:00","customer_email":"customer@smartsupply.demo","events":[{"status":"Confirmed","description":"Order confirmed","event_time":"2026-12-14T09:30:00","location":"Portland, OR"},{"status":"Dispatched","description":"Carrier pickup (simulated)","event_time":"2026-12-15T11:15:00","location":"Portland, OR"},{"status":"Delayed","description":"Carrier reported route delay (simulated)","event_time":"2026-12-16T15:40:00","location":"Tacoma, WA"}]},
    {"id":"SHP-2047","order_id":"ORD-8129","product":"Recycled letter paper","supplier":"Evergreen Pulp","origin":"Tacoma, WA","destination":"Bellevue, WA","status":"In Transit","dispatched_at":"2026-12-16T09:00:00","estimated_delivery_at":"2026-12-19T11:00:00","updated_at":"2026-12-17T12:18:00","customer_email":"customer@smartsupply.demo","events":[{"status":"Dispatched","description":"Carrier pickup (simulated)","event_time":"2026-12-16T09:00:00","location":"Tacoma, WA"}]},
    {"id":"SHP-2046","order_id":"ORD-8125","product":"Kraft mailers","supplier":"Cascadia Packaging","origin":"Spokane, WA","destination":"Seattle, WA","status":"In Transit","dispatched_at":"2026-12-16T08:30:00","estimated_delivery_at":"2026-12-18T14:00:00","updated_at":"2026-12-17T11:00:00","customer_email":"customer@smartsupply.demo","events":[]},
    {"id":"SHP-2045","order_id":"ORD-8118","product":"Premium copy paper","supplier":"Evergreen Pulp","origin":"Tacoma, WA","destination":"Redmond, WA","status":"Delivered","dispatched_at":"2026-12-15T08:00:00","estimated_delivery_at":"2026-12-16T09:22:00","delivered_at":"2026-12-16T09:22:00","updated_at":"2026-12-16T09:22:00","customer_email":"customer@smartsupply.demo","events":[]},
]
DRIVER_ASSIGNMENTS = {"driver@smartsupply.demo": {"SHP-2048"}}
INVENTORY = [
    {"sku":"PPR-A4-80","name":"Premium copy paper · A4","warehouse":"Seattle Central","on_hand":1240,"reserved":180,"reorder_level":400,"unit":"reams"},
    {"sku":"PPR-RC-75","name":"Recycled letter paper","warehouse":"Seattle Central","on_hand":286,"reserved":64,"reorder_level":350,"unit":"reams"},
    {"sku":"PKG-KF-12","name":"Kraft mailers · 12 × 16 in","warehouse":"Tacoma North","on_hand":820,"reserved":120,"reorder_level":300,"unit":"units"},
    {"sku":"PPR-LTR-20","name":"Copy paper · letter","warehouse":"Seattle Central","on_hand":0,"reserved":0,"reorder_level":200,"unit":"reams"},
]
SUPPLIERS = [
    {"name":"Evergreen Pulp","on_time_rate":96,"completed_deliveries":24,"average_delay_days":0.4,"email":"evergreen@supplier.demo"},
    {"name":"Cascadia Packaging","on_time_rate":89,"completed_deliveries":18,"average_delay_days":1.2,"email":"cascadia@supplier.demo"},
    {"name":"Northstar Paper Co.","on_time_rate":68,"completed_deliveries":19,"average_delay_days":3.6,"email":"supplier@smartsupply.demo"},
]
ORDERS = [
    {"id":"ORD-8132","customer":"Rainier Office Group","customer_email":"customer@smartsupply.demo","items":"Premium copy paper · 240 reams","amount":3840,"status":"At risk","delivery_date":"2026-12-18","shipment_id":"SHP-2048"},
    {"id":"ORD-8129","customer":"Pine & Co. Studio","customer_email":"customer@smartsupply.demo","items":"Recycled letter paper · 120 reams","amount":1920,"status":"In progress","delivery_date":"2026-12-19","shipment_id":"SHP-2047"},
    {"id":"ORD-8125","customer":"Juniper Learning","customer_email":"customer@smartsupply.demo","items":"Kraft mailers · 600 units","amount":2100,"status":"Confirmed","delivery_date":"2026-12-18","shipment_id":"SHP-2046"},
    {"id":"ORD-8118","customer":"Rainier Office Group","customer_email":"customer@smartsupply.demo","items":"Premium copy paper · 180 reams","amount":2880,"status":"Delivered","delivery_date":"2026-12-16","shipment_id":"SHP-2045"},
]
DEMO_USERS = [
    ("admin@smartsupply.demo","Avery Morgan","Admin",None,None),
    ("logistics@smartsupply.demo","Jordan Lee","Logistics Manager",None,None),
    ("inventory@smartsupply.demo","Casey Patel","Inventory Manager",None,None),
    ("supplier@smartsupply.demo","Taylor Brooks","Supplier","Northstar Paper Co.",None),
    ("customer@smartsupply.demo","Jamie Rivera","Customer",None,"customer@smartsupply.demo"),
    ("driver@smartsupply.demo","Morgan Price","Driver",None,None),
]
tracking_sockets: dict[str, set[WebSocket]] = {}

def connect():
    db=sqlite3.connect(DB_PATH); db.row_factory=sqlite3.Row; return db

def initialize():
    with connect() as db:
        db.execute("CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,password_hash TEXT NOT NULL,supplier TEXT,customer_email TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP)")
        db.execute("CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY AUTOINCREMENT,sku TEXT NOT NULL,kind TEXT NOT NULL,quantity INTEGER NOT NULL,reason TEXT NOT NULL,created_by TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP)")
        db.execute("CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY AUTOINCREMENT,user_email TEXT,title TEXT NOT NULL,message TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,read INTEGER DEFAULT 0)")
        db.execute("CREATE TABLE IF NOT EXISTS shipment_assignments(id INTEGER PRIMARY KEY AUTOINCREMENT,shipment_id TEXT NOT NULL,driver_email TEXT NOT NULL,UNIQUE(shipment_id,driver_email))")
        db.execute("CREATE TABLE IF NOT EXISTS tracking_sessions(id INTEGER PRIMARY KEY AUTOINCREMENT,shipment_id TEXT NOT NULL,driver_email TEXT NOT NULL,consent INTEGER NOT NULL CHECK(consent=1),started_at TEXT NOT NULL,stopped_at TEXT)")
        db.execute("CREATE TABLE IF NOT EXISTS shipment_locations(id INTEGER PRIMARY KEY AUTOINCREMENT,shipment_id TEXT NOT NULL,driver_email TEXT NOT NULL,latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),accuracy REAL,speed REAL,heading REAL,recorded_at TEXT NOT NULL,received_at TEXT NOT NULL)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_locations_shipment_time ON shipment_locations(shipment_id,recorded_at DESC)")
        db.execute("CREATE INDEX IF NOT EXISTS idx_sessions_active ON tracking_sessions(shipment_id,driver_email,stopped_at)")
        for email,name,role,supplier,customer in DEMO_USERS:
            db.execute("INSERT OR IGNORE INTO users(email,name,role,password_hash,supplier,customer_email) VALUES(?,?,?,?,?,?)",(email,name,role,password_hash("demo1234"),supplier,customer))
        for driver_email, shipment_ids in DRIVER_ASSIGNMENTS.items():
            for shipment_id in shipment_ids:
                db.execute("INSERT OR IGNORE INTO shipment_assignments(shipment_id,driver_email) VALUES(?,?)",(shipment_id,driver_email))
def password_hash(password: str, salt: bytes | None=None) -> str:
    salt=salt or secrets.token_bytes(16); digest=hashlib.pbkdf2_hmac("sha256",password.encode(),salt,240000)
    return base64.urlsafe_b64encode(salt).decode()+"."+base64.urlsafe_b64encode(digest).decode()

initialize()

def password_ok(password: str, stored: str) -> bool:
    salt,digest=stored.split("."); actual=password_hash(password,base64.urlsafe_b64decode(salt+"==")).split(".")[1]
    return hmac.compare_digest(actual,digest)

def token_for(email: str) -> str:
    body=base64.urlsafe_b64encode(json.dumps({"sub":email,"exp":int(time.time())+86400}).encode()).decode().rstrip("=")
    sig=base64.urlsafe_b64encode(hmac.new(SECRET.encode(),body.encode(),hashlib.sha256).digest()).decode().rstrip("=")
    return body+"."+sig

def current_user(credentials: HTTPAuthorizationCredentials | None=Depends(bearer)):
    if credentials is None: raise HTTPException(401,"Sign in to access this resource")
    return user_from_token(credentials.credentials)

def user_from_token(token: str):
    try:
        body,sig=token.split("."); expected=base64.urlsafe_b64encode(hmac.new(SECRET.encode(),body.encode(),hashlib.sha256).digest()).decode().rstrip("=")
        if not hmac.compare_digest(sig,expected): raise ValueError()
        payload=json.loads(base64.urlsafe_b64decode(body+"=="));
        if payload["exp"] < time.time(): raise ValueError()
        with connect() as db: row=db.execute("SELECT * FROM users WHERE email=?",(payload["sub"],)).fetchone()
        if not row: raise ValueError()
        return dict(row)
    except Exception: raise HTTPException(401,"Invalid or expired access token")

def allow(user, *roles):
    if user["role"] not in roles: raise HTTPException(403,"Your role does not have access to this resource")

class SignIn(BaseModel): email: EmailStr; password: str = Field(min_length=1)
class SignUp(BaseModel): name: str=Field(min_length=2,max_length=120); email: EmailStr; password: str=Field(min_length=8); role: Literal["Customer","Inventory Manager","Logistics Manager","Supplier"]="Customer"
class Movement(BaseModel): kind: Literal["received","dispatched","adjustment"]; quantity: int=Field(gt=0); reason: str=Field(min_length=3,max_length=300)
class StatusUpdate(BaseModel): status: Literal["Created","Confirmed","Packed","Dispatched","In Transit","Delayed","Out for Delivery","Delivered","Exception","Cancelled"]
class TrackingStart(BaseModel): shipment_id: str; consent: bool
class TrackingStop(BaseModel): shipment_id: str
class TrackingLocation(BaseModel):
    shipment_id: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy: float | None = Field(default=None, ge=0, le=100000)
    speed: float | None = Field(default=None, ge=0, le=150)
    heading: float | None = Field(default=None, ge=0, le=360)
    recorded_at: datetime

@app.get("/api/health")
def health(): return {"status":"ok","mode":"demo","tracking":"simulated"}

@app.post("/api/auth/signup",status_code=201)
def signup(payload: SignUp):
    with connect() as db:
        if db.execute("SELECT 1 FROM users WHERE email=?",(payload.email.lower(),)).fetchone(): raise HTTPException(409,"An account with this email already exists")
        db.execute("INSERT INTO users(email,name,role,password_hash) VALUES(?,?,?,?)",(payload.email.lower(),payload.name.strip(),payload.role,password_hash(payload.password)))
    return {"message":"Account created. Sign in to continue."}

@app.post("/api/auth/signin")
def signin(payload: SignIn):
    with connect() as db: row=db.execute("SELECT * FROM users WHERE email=?",(payload.email.lower(),)).fetchone()
    if not row or not password_ok(payload.password,row["password_hash"]): raise HTTPException(401,"Email or password is incorrect")
    user={"name":row["name"],"email":row["email"],"role":row["role"]}
    return {"access_token":token_for(row["email"]),"token_type":"bearer","user":user,"demo":True}

@app.get("/api/auth/me")
def me(user=Depends(current_user)): return {k:user[k] for k in ("name","email","role")}

@app.get("/api/dashboard")
def dashboard(user=Depends(current_user)):
    shipments=visible_shipments(user); orders=visible_orders(user); inv=INVENTORY if user["role"] in ("Admin","Inventory Manager") else []
    if user["role"]=="Supplier": orders=[o for o in orders if any(s["id"]==o["shipment_id"] and s["supplier"]==user["supplier"] for s in SHIPMENTS)]
    if user["role"]=="Customer": inv=[]
    return {"role":user["role"],"shipments":len([s for s in shipments if s["status"] not in ("Delivered","Cancelled")]),"in_transit":len([s for s in shipments if s["status"] in ("In Transit","Dispatched","Out for Delivery")]),"delayed":len([s for s in shipments if s["status"] in ("Delayed","Exception")]),"orders":len(orders),"low_stock":len([p for p in inv if p["on_hand"]-p["reserved"]<p["reorder_level"]]),"recent_orders":orders[:5],"recent_shipments":shipments[:5]}

def visible_shipments(user):
    items=SHIPMENTS
    if user["role"]=="Customer": items=[s for s in items if s["customer_email"]==user["customer_email"]]
    elif user["role"]=="Supplier": items=[s for s in items if s["supplier"]==user["supplier"]]
    elif user["role"]=="Driver":
        assigned = DRIVER_ASSIGNMENTS.get(user["email"], set())
        items=[s for s in items if s["id"] in assigned]
    elif user["role"] not in ("Admin","Logistics Manager"): raise HTTPException(403,"Your role cannot access shipments")
    return items

def visible_orders(user):
    items=ORDERS
    if user["role"]=="Customer": return [o for o in items if o["customer_email"]==user["customer_email"]]
    if user["role"] not in ("Admin","Logistics Manager","Inventory Manager","Supplier"): raise HTTPException(403,"Your role cannot access orders")
    if user["role"]=="Supplier":
        supplier_shipments={s["id"] for s in SHIPMENTS if s["supplier"]==user["supplier"]}
        return [o for o in items if o["shipment_id"] in supplier_shipments]
    return items

@app.get("/api/shipments")
def list_shipments(search: str="",status: str="",user=Depends(current_user)):
    items=visible_shipments(user)
    return [s for s in items if (not search or search.lower() in json.dumps(s).lower()) and (not status or s["status"].lower()==status.lower())]

@app.get("/api/shipments/{shipment_id}")
def shipment_detail(shipment_id: str,user=Depends(current_user)):
    item=next((s for s in visible_shipments(user) if s["id"]==shipment_id),None)
    if not item: raise HTTPException(404,"Shipment not found")
    return item

@app.patch("/api/shipments/{shipment_id}/status")
def update_shipment(shipment_id: str,payload: StatusUpdate,user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager"); item=next((s for s in SHIPMENTS if s["id"]==shipment_id),None)
    if not item: raise HTTPException(404,"Shipment not found")
    item["status"]=payload.status; item["updated_at"]=time.strftime("%Y-%m-%dT%H:%M:%S",time.gmtime()); item["events"].append({"status":payload.status,"description":"Status updated by authorized user","event_time":item["updated_at"],"location":"Operations update"})
    return item

@app.get("/api/inventory")
def inventory(user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager")
    return [{**p,"available":p["on_hand"]-p["reserved"],"status":"out_of_stock" if p["on_hand"]-p["reserved"]<=0 else "low_stock" if p["on_hand"]-p["reserved"]<p["reorder_level"] else "healthy"} for p in INVENTORY]

@app.get("/api/inventory/{sku}/movements")
def movements(sku: str,user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager")
    with connect() as db: return [dict(r) for r in db.execute("SELECT * FROM movements WHERE sku=? ORDER BY created_at DESC",(sku,))]

@app.post("/api/inventory/{sku}/movements",status_code=201)
def create_movement(sku: str,payload: Movement,user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager"); item=next((p for p in INVENTORY if p["sku"]==sku),None)
    if not item: raise HTTPException(404,"Product not found")
    delta=payload.quantity if payload.kind=="received" else -payload.quantity if payload.kind=="dispatched" else payload.quantity
    if item["on_hand"]+delta<0: raise HTTPException(422,"Movement would make on-hand stock negative")
    with connect() as db: cur=db.execute("INSERT INTO movements(sku,kind,quantity,reason,created_by) VALUES(?,?,?,?,?)",(sku,payload.kind,payload.quantity,payload.reason,user["email"]))
    item["on_hand"]+=delta
    return {"id":cur.lastrowid,"sku":sku,"on_hand":item["on_hand"],"available":item["on_hand"]-item["reserved"]}

@app.get("/api/suppliers")
def suppliers(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    if user["role"]=="Admin": return [{**s,"email":s["email"]} for s in SUPPLIERS]
    return [{k:v for k,v in s.items() if k!="email"} for s in SUPPLIERS]

@app.get("/api/suppliers/performance")
def supplier_performance(user=Depends(current_user)):
    if user["role"]=="Supplier": return [{k:v for k,v in s.items() if k!="email"} for s in SUPPLIERS if s["name"]==user["supplier"]]
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    return [{**s,"calculation":"On-time completed deliveries / completed deliveries × 100; incomplete deliveries excluded"} for s in SUPPLIERS]

@app.get("/api/orders")
def orders(user=Depends(current_user)): return visible_orders(user)

@app.get("/api/distribution")
def distribution(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager")
    return {"tracking":"simulated demo events","shipments":SHIPMENTS,"routes":[{"route":"SEA → TAC","distance_miles":42,"planned_days":1,"actual_days":1.2},{"route":"PDX → SEA","distance_miles":174,"planned_days":2,"actual_days":2.8},{"route":"SPO → SEA","distance_miles":280,"planned_days":2,"actual_days":1.9}]}

@app.get("/api/ai/insights")
def insights(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    return {"method":"transparent rules over seeded demo data","insights":[{"type":"delay_risk","shipment_id":"SHP-2048","risk":"high","reason":"Shipment is delayed and supplier historical on-time rate is 68% across 19 completed deliveries."},{"type":"reorder","sku":"PPR-RC-75","available":222,"threshold":350,"reason":"Available stock is below the reorder threshold."},{"type":"supplier_performance","supplier":"Northstar Paper Co.","on_time_rate":68,"reason":"Lowest on-time rate in completed demo deliveries."}]}

@app.get("/api/notifications")
def notifications(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager","Supplier","Customer")
    with connect() as db: return [dict(r) for r in db.execute("SELECT * FROM notifications WHERE user_email=? ORDER BY created_at DESC",(user["email"],))]


def tracking_shipment(shipment_id: str, user: dict):
    shipment = next((item for item in SHIPMENTS if item["id"] == shipment_id), None)
    if shipment is None:
        raise HTTPException(404, "Shipment not found")
    if user["role"] in ("Admin", "Logistics Manager"):
        return shipment
    if user["role"] == "Driver" and shipment_id in DRIVER_ASSIGNMENTS.get(user["email"], set()):
        return shipment
    if user["role"] in ("Customer", "Supplier") and shipment in visible_shipments(user):
        return shipment
    raise HTTPException(403, "You are not allowed to view this shipment location")


def latest_location(shipment_id: str):
    with connect() as db:
        row = db.execute("SELECT * FROM shipment_locations WHERE shipment_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1", (shipment_id,)).fetchone()
    if not row:
        return None
    item = dict(row)
    recorded = datetime.fromisoformat(item["recorded_at"])
    item["stale"] = (datetime.now(timezone.utc) - ensure_utc(recorded)).total_seconds() > 120
    return item


def ensure_utc(value: datetime):
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


@app.get("/api/tracking/shipments")
def tracked_shipments(user=Depends(current_user)):
    shipments = visible_shipments(user)
    result = []
    with connect() as db:
        for shipment in shipments:
            assigned = db.execute("SELECT u.name,u.email FROM shipment_assignments a JOIN users u ON u.email=a.driver_email WHERE a.shipment_id=? ORDER BY a.id LIMIT 1", (shipment["id"],)).fetchone()
            location = db.execute("SELECT latitude,longitude,accuracy,speed,heading,recorded_at,received_at FROM shipment_locations WHERE shipment_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1", (shipment["id"],)).fetchone()
            entry = {"id": shipment["id"], "status": shipment["status"], "origin": shipment["origin"], "destination": shipment["destination"], "estimated_delivery_at": shipment["estimated_delivery_at"], "updated_at": shipment["updated_at"], "product": shipment["product"], "supplier": shipment["supplier"], "driver": dict(assigned) if assigned else None, "location": dict(location) if location else None}
            if location:
                entry["location"]["stale"] = (datetime.now(timezone.utc) - ensure_utc(datetime.fromisoformat(location["recorded_at"]))).total_seconds() > 120
            result.append(entry)
    return result


@app.get("/api/tracking/shipments/{shipment_id}/location")
def get_shipment_location(shipment_id: str, user=Depends(current_user)):
    shipment = tracking_shipment(shipment_id, user)
    location = latest_location(shipment_id)
    return {"shipment_id": shipment_id, "status": shipment["status"], "location": location}


@app.get("/api/tracking/shipments/{shipment_id}/history")
def get_shipment_location_history(shipment_id: str, limit: int = Query(default=100, ge=1, le=1000), user=Depends(current_user)):
    tracking_shipment(shipment_id, user)
    with connect() as db:
        rows = db.execute("SELECT id,shipment_id,driver_email,latitude,longitude,accuracy,speed,heading,recorded_at,received_at FROM shipment_locations WHERE shipment_id=? ORDER BY recorded_at DESC,id DESC LIMIT ?", (shipment_id, limit)).fetchall()
    return [dict(row) for row in reversed(rows)]


@app.post("/api/tracking/start", status_code=201)
def start_tracking(payload: TrackingStart, user=Depends(current_user)):
    if user["role"] != "Driver":
        raise HTTPException(403, "Only an assigned driver can start location sharing")
    tracking_shipment(payload.shipment_id, user)
    if payload.consent is not True:
        raise HTTPException(400, "Explicit location sharing consent is required")
    shipment = next(item for item in SHIPMENTS if item["id"] == payload.shipment_id)
    if shipment["status"] in ("Delivered", "Cancelled"):
        raise HTTPException(409, "This shipment is no longer active")
    now = datetime.now(timezone.utc).isoformat()
    with connect() as db:
        db.execute("UPDATE tracking_sessions SET stopped_at=? WHERE shipment_id=? AND driver_email=? AND stopped_at IS NULL", (now, payload.shipment_id, user["email"]))
        cursor = db.execute("INSERT INTO tracking_sessions(shipment_id,driver_email,consent,started_at) VALUES(?,?,1,?)", (payload.shipment_id, user["email"], now))
    return {"session_id": cursor.lastrowid, "shipment_id": payload.shipment_id, "started_at": now, "consent": True}


@app.post("/api/tracking/location", status_code=201)
async def submit_tracking_location(payload: TrackingLocation, user=Depends(current_user)):
    if user["role"] != "Driver":
        raise HTTPException(403, "Only an assigned driver can submit device locations")
    tracking_shipment(payload.shipment_id, user)
    recorded = ensure_utc(payload.recorded_at)
    now = datetime.now(timezone.utc)
    if recorded > now + timedelta(seconds=60) or recorded < now - timedelta(minutes=5):
        raise HTTPException(422, "Location timestamp is outside the accepted time window")
    recorded_text = recorded.isoformat()
    received_text = now.isoformat()
    with connect() as db:
        active = db.execute("SELECT id FROM tracking_sessions WHERE shipment_id=? AND driver_email=? AND consent=1 AND stopped_at IS NULL ORDER BY id DESC LIMIT 1", (payload.shipment_id, user["email"])).fetchone()
        if not active:
            raise HTTPException(409, "Start a consented tracking session before sending locations")
        previous = db.execute("SELECT recorded_at,received_at FROM shipment_locations WHERE shipment_id=? ORDER BY recorded_at DESC,id DESC LIMIT 1", (payload.shipment_id,)).fetchone()
        if previous:
            previous_recorded = ensure_utc(datetime.fromisoformat(previous["recorded_at"]))
            previous_received = ensure_utc(datetime.fromisoformat(previous["received_at"]))
            if recorded <= previous_recorded:
                raise HTTPException(409, "Duplicate or stale location update")
            if (now - previous_received).total_seconds() < 2:
                raise HTTPException(429, "Location updates are limited to one every two seconds")
        cursor = db.execute("INSERT INTO shipment_locations(shipment_id,driver_email,latitude,longitude,accuracy,speed,heading,recorded_at,received_at) VALUES(?,?,?,?,?,?,?,?,?)", (payload.shipment_id, user["email"], payload.latitude, payload.longitude, payload.accuracy, payload.speed, payload.heading, recorded_text, received_text))
        saved = {"id": cursor.lastrowid, "shipment_id": payload.shipment_id, "driver_email": user["email"], "latitude": payload.latitude, "longitude": payload.longitude, "accuracy": payload.accuracy, "speed": payload.speed, "heading": payload.heading, "recorded_at": recorded_text, "received_at": received_text, "stale": False}
    for socket in list(tracking_sockets.get(payload.shipment_id, set())):
        try:
            await socket.send_json({"type": "location", "location": saved})
        except Exception:
            tracking_sockets[payload.shipment_id].discard(socket)
    return saved


@app.post("/api/tracking/stop")
def stop_tracking(payload: TrackingStop, user=Depends(current_user)):
    if user["role"] != "Driver":
        raise HTTPException(403, "Only the assigned driver can stop their location sharing")
    tracking_shipment(payload.shipment_id, user)
    stopped_at = datetime.now(timezone.utc).isoformat()
    with connect() as db:
        cursor = db.execute("UPDATE tracking_sessions SET stopped_at=? WHERE shipment_id=? AND driver_email=? AND stopped_at IS NULL", (stopped_at, payload.shipment_id, user["email"]))
    if cursor.rowcount == 0:
        raise HTTPException(409, "There is no active tracking session")
    return {"shipment_id": payload.shipment_id, "stopped_at": stopped_at, "sharing": False}


@app.get("/api/tracking/shipments/{shipment_id}/route")
def get_shipment_route(shipment_id: str, user=Depends(current_user)):
    shipment = tracking_shipment(shipment_id, user)
    api_key = os.getenv("GOOGLE_MAPS_SERVER_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(503, "Google Routes is not configured. Set GOOGLE_MAPS_SERVER_API_KEY on the backend.")
    body = json.dumps({"origin": {"address": shipment["origin"]}, "destination": {"address": shipment["destination"]}, "travelMode": "DRIVE", "routingPreference": "TRAFFIC_AWARE"}).encode()
    request = urllib.request.Request("https://routes.googleapis.com/directions/v2:computeRoutes", data=body, headers={"Content-Type": "application/json", "X-Goog-Api-Key": api_key, "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline"}, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=12) as response:
            payload = json.loads(response.read())
    except urllib.error.HTTPError as error:
        raise HTTPException(502, f"Google Routes request failed ({error.code})")
    except (urllib.error.URLError, TimeoutError):
        raise HTTPException(502, "Google Routes is temporarily unavailable")
    routes = payload.get("routes") or []
    if not routes:
        raise HTTPException(404, "Google Routes returned no route for this shipment")
    return {"shipment_id": shipment_id, "provider": "Google Routes API", "origin": shipment["origin"], "destination": shipment["destination"], **routes[0]}


@app.websocket("/ws/tracking/{shipment_id}")
async def shipment_tracking_socket(websocket: WebSocket, shipment_id: str):
    token = websocket.query_params.get("token", "")
    try:
        user = user_from_token(token)
        tracking_shipment(shipment_id, user)
    except HTTPException as error:
        await websocket.close(code=4401 if error.status_code == 401 else 4403, reason=str(error.detail))
        return
    await websocket.accept()
    tracking_sockets.setdefault(shipment_id, set()).add(websocket)
    try:
        current = latest_location(shipment_id)
        if current:
            await websocket.send_json({"type": "location", "location": current})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        tracking_sockets.get(shipment_id, set()).discard(websocket)
