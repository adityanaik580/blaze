"""SmartSupply AI demo API. Run with: uvicorn main:app --reload"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import math
import os
import secrets
import sqlite3
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
try:
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError
except ImportError:
    MongoClient = None
    class PyMongoError(Exception): pass

ROOT = Path(__file__).resolve().parent
MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "smartsupply")
SECRET = os.getenv("SMARTSUPPLY_SECRET", "local-demo-secret-change-before-deployment")
mongo_client = None
mongo_db = None
STORAGE_BACKEND = "sqlite"
app = FastAPI(title="SmartSupply AI API", version="1.1.0", description="Demo supply-chain API; simulated data, not live carrier or GPS data.")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://127.0.0.1:4173,http://localhost:4173,http://127.0.0.1:4174,http://localhost:4174").split(","), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
bearer = HTTPBearer(auto_error=False)

SHIPMENTS = [
    {"id":"SHP-2048","order_id":"ORD-8132","product":"Premium copy paper","supplier":"Northstar Paper Co.","origin":"Portland, OR","destination":"Seattle, WA","status":"Delayed","dispatched_at":"2026-12-15T11:15:00","estimated_delivery_at":"2026-12-18T16:30:00","updated_at":"2026-12-17T12:42:00","customer_email":"customer@smartsupply.demo","events":[{"status":"Confirmed","description":"Order confirmed","event_time":"2026-12-14T09:30:00","location":"Portland, OR"},{"status":"Dispatched","description":"Carrier pickup (simulated)","event_time":"2026-12-15T11:15:00","location":"Portland, OR"},{"status":"Delayed","description":"Carrier reported route delay (simulated)","event_time":"2026-12-16T15:40:00","location":"Tacoma, WA"}]},
    {"id":"SHP-2047","order_id":"ORD-8129","product":"Recycled letter paper","supplier":"Evergreen Pulp","origin":"Tacoma, WA","destination":"Bellevue, WA","status":"In Transit","dispatched_at":"2026-12-16T09:00:00","estimated_delivery_at":"2026-12-19T11:00:00","updated_at":"2026-12-17T12:18:00","customer_email":"customer@smartsupply.demo","events":[{"status":"Dispatched","description":"Carrier pickup (simulated)","event_time":"2026-12-16T09:00:00","location":"Tacoma, WA"}]},
    {"id":"SHP-2046","order_id":"ORD-8125","product":"Kraft mailers","supplier":"Cascadia Packaging","origin":"Spokane, WA","destination":"Seattle, WA","status":"In Transit","dispatched_at":"2026-12-16T08:30:00","estimated_delivery_at":"2026-12-18T14:00:00","updated_at":"2026-12-17T11:00:00","customer_email":"customer@smartsupply.demo","events":[]},
    {"id":"SHP-2045","order_id":"ORD-8118","product":"Premium copy paper","supplier":"Evergreen Pulp","origin":"Tacoma, WA","destination":"Redmond, WA","status":"Delivered","dispatched_at":"2026-12-15T08:00:00","estimated_delivery_at":"2026-12-16T09:22:00","delivered_at":"2026-12-16T09:22:00","updated_at":"2026-12-16T09:22:00","customer_email":"customer@smartsupply.demo","events":[]},
]
SHIPMENTS.append({"id":"SHP-2044","order_id":"ORD-8117","product":"Premium copy paper","supplier":"Evergreen Pulp","origin":"Seattle, WA","destination":"Salem, OR","status":"In Transit","dispatched_at":"2026-12-17T09:00:00","estimated_delivery_at":"2026-12-18T13:00:00","updated_at":"2026-12-17T09:00:00","customer_email":"customer@smartsupply.demo","sku":"PPR-A4-80","quantity":80,"destination_coordinates":[44.9429,-123.0351],"events":[{"status":"Dispatched","description":"Dispatched from the nearest Dunder Mifflin fulfillment branch (simulated)","event_time":"2026-12-17T09:00:00","location":"Portland, OR"}]})
BRANCHES = [
    {"id":"DM-MAIN","name":"Dunder Mifflin Main Branch","city":"Seattle, WA","type":"Main branch","coordinates":[47.6062,-122.3321],"stock":{"PPR-A4-80":300,"PPR-RC-75":180,"PKG-KF-12":200}},
    {"id":"DM-TAC","name":"Tacoma North Branch","city":"Tacoma, WA","type":"Sub-branch","coordinates":[47.2529,-122.4443],"stock":{"PPR-A4-80":200,"PPR-RC-75":250,"PKG-KF-12":700}},
    {"id":"DM-PDX","name":"Portland South Branch","city":"Portland, OR","type":"Sub-branch","coordinates":[45.5152,-122.6784],"stock":{"PPR-A4-80":260,"PPR-RC-75":40,"PKG-KF-12":60}},
    {"id":"DM-SPO","name":"Spokane East Branch","city":"Spokane, WA","type":"Sub-branch","coordinates":[47.6588,-117.426],"stock":{"PPR-A4-80":200,"PPR-RC-75":100,"PKG-KF-12":420}},
]
INVENTORY = [
    {"sku":"PPR-A4-80","name":"Premium copy paper · A4","warehouse":"Seattle Central","on_hand":1240,"reserved":180,"reorder_level":400,"unit":"reams"},
    {"sku":"PPR-RC-75","name":"Recycled letter paper","warehouse":"Seattle Central","on_hand":286,"reserved":64,"reorder_level":350,"unit":"reams"},
    {"sku":"PKG-KF-12","name":"Kraft mailers · 12 × 16 in","warehouse":"Tacoma North","on_hand":820,"reserved":120,"reorder_level":300,"unit":"units"},
    {"sku":"PPR-LTR-20","name":"Copy paper · letter","warehouse":"Seattle Central","on_hand":0,"reserved":0,"reorder_level":200,"unit":"reams"},
]
DEMAND_FORECAST = {
    "PPR-A4-80":{"daily_demand":85,"lead_time_days":5},
    "PPR-RC-75":{"daily_demand":35,"lead_time_days":5},
    "PKG-KF-12":{"daily_demand":42,"lead_time_days":4},
    "PPR-LTR-20":{"daily_demand":12,"lead_time_days":5},
}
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
ORDERS.append({"id":"ORD-8117","customer":"Jamie Rivera","customer_email":"customer@smartsupply.demo","items":"Premium copy paper · 80 reams","amount":1280,"status":"In progress","delivery_date":"2026-12-18","shipment_id":"SHP-2044"})
DEMO_USERS = [
    ("admin@smartsupply.demo","Avery Morgan","Admin",None,None),
    ("logistics@smartsupply.demo","Jordan Lee","Logistics Manager",None,None),
    ("inventory@smartsupply.demo","Casey Patel","Inventory Manager",None,None),
    ("supplier@smartsupply.demo","Taylor Brooks","Supplier","Northstar Paper Co.",None),
    ("customer@smartsupply.demo","Jamie Rivera","Customer",None,"customer@smartsupply.demo"),
]

def connect():
    db=sqlite3.connect(ROOT / "smartsupply.db")
    db.row_factory=sqlite3.Row
    return db

def initialize_mongo():
    mongo_db.users.create_index("email", unique=True)
    mongo_db.movements.create_index([("sku", 1), ("created_at", -1)])
    mongo_db.notifications.create_index([("user_email", 1), ("created_at", -1)])
    for email,name,role,supplier,customer in DEMO_USERS:
        mongo_db.users.update_one({"email":email},{"$setOnInsert":{"email":email,"name":name,"role":role,"password_hash":password_hash("demo1234"),"supplier":supplier,"customer_email":customer,"created_at":time.time()}},upsert=True)
    for collection,key,seed_records in (("inventory","sku",INVENTORY),("shipments","id",SHIPMENTS),("suppliers","name",SUPPLIERS),("orders","id",ORDERS),("branches","id",BRANCHES)):
        for record in seed_records:
            mongo_db[collection].update_one({key:record[key]},{"$setOnInsert":record},upsert=True)

def initialize_sqlite():
    with connect() as db:
        db.execute("CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,password_hash TEXT NOT NULL,supplier TEXT,customer_email TEXT,created_at REAL)")
        db.execute("CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY AUTOINCREMENT,sku TEXT NOT NULL,kind TEXT NOT NULL,quantity INTEGER NOT NULL,reason TEXT NOT NULL,created_by TEXT NOT NULL,created_at REAL)")
        db.execute("CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY AUTOINCREMENT,user_email TEXT,title TEXT NOT NULL,message TEXT NOT NULL,created_at REAL,read INTEGER DEFAULT 0)")
        db.execute("CREATE TABLE IF NOT EXISTS app_records(collection_name TEXT NOT NULL,record_key TEXT NOT NULL,payload_json TEXT NOT NULL,PRIMARY KEY(collection_name,record_key))")
        for email,name,role,supplier,customer in DEMO_USERS:
            db.execute("INSERT OR IGNORE INTO users(email,name,role,password_hash,supplier,customer_email,created_at) VALUES(?,?,?,?,?,?,?)",(email,name,role,password_hash("demo1234"),supplier,customer,time.time()))
        for collection,key,seed_records in (("inventory","sku",INVENTORY),("shipments","id",SHIPMENTS),("suppliers","name",SUPPLIERS),("orders","id",ORDERS),("branches","id",BRANCHES)):
            for record in seed_records:
                db.execute("INSERT OR IGNORE INTO app_records(collection_name,record_key,payload_json) VALUES(?,?,?)",(collection,record[key],json.dumps(record)))

def initialize():
    global mongo_client,mongo_db,STORAGE_BACKEND
    if MONGODB_URI and MongoClient is not None:
        try:
            mongo_client=MongoClient(MONGODB_URI,serverSelectionTimeoutMS=2500)
            mongo_db=mongo_client[MONGODB_DATABASE]
            mongo_client.admin.command("ping")
        except PyMongoError:
            if mongo_client is not None: mongo_client.close()
            mongo_client=None
            mongo_db=None
        else:
            initialize_mongo()
            STORAGE_BACKEND="mongodb"
            return
    initialize_sqlite()
    STORAGE_BACKEND="sqlite"

@asynccontextmanager
async def lifespan(_app):
    initialize()
    yield
    if mongo_client is not None:
        mongo_client.close()

app.router.lifespan_context=lifespan

def records(table: str):
    if table not in {"inventory","shipments","suppliers","orders","branches"}: raise ValueError("Unknown seed table")
    if STORAGE_BACKEND=="mongodb": return list(mongo_db[table].find({}, {"_id":0}))
    with connect() as db:
        return [json.loads(row["payload_json"]) for row in db.execute("SELECT payload_json FROM app_records WHERE collection_name=?",(table,))]

def save_record(table: str,key: str,value: dict):
    key_column={"inventory":"sku","shipments":"id","suppliers":"name","orders":"id","branches":"id"}[table]
    if STORAGE_BACKEND=="mongodb":
        mongo_db[table].update_one({key_column:key},{"$set":value})
    else:
        with connect() as db: db.execute("INSERT OR REPLACE INTO app_records(collection_name,record_key,payload_json) VALUES(?,?,?)",(table,key,json.dumps(value)))

def user_by_email(email: str):
    if STORAGE_BACKEND=="mongodb": return mongo_db.users.find_one({"email":email},{"_id":0})
    with connect() as db:
        row=db.execute("SELECT * FROM users WHERE email=?",(email,)).fetchone()
        return dict(row) if row else None

def create_user(record: dict):
    if STORAGE_BACKEND=="mongodb": mongo_db.users.insert_one(record)
    else:
        with connect() as db: db.execute("INSERT INTO users(email,name,role,password_hash,supplier,customer_email,created_at) VALUES(?,?,?,?,?,?,?)",(record["email"],record["name"],record["role"],record["password_hash"],record.get("supplier"),record.get("customer_email"),record.get("created_at",time.time())))

def movements_for_sku(sku: str):
    if STORAGE_BACKEND=="mongodb": return list(mongo_db.movements.find({"sku":sku},{"_id":0}).sort("created_at",-1))
    with connect() as db: return [dict(row) for row in db.execute("SELECT * FROM movements WHERE sku=? ORDER BY created_at DESC",(sku,))]

def save_movement(record: dict):
    if STORAGE_BACKEND=="mongodb": mongo_db.movements.insert_one(record)
    else:
        with connect() as db: db.execute("INSERT INTO movements(sku,kind,quantity,reason,created_by,created_at) VALUES(?,?,?,?,?,?)",(record["sku"],record["kind"],record["quantity"],record["reason"],record["created_by"],record["created_at"]))

def notifications_for_user(email: str):
    if STORAGE_BACKEND=="mongodb": return list(mongo_db.notifications.find({"user_email":email},{"_id":0}).sort("created_at",-1))
    with connect() as db: return [dict(row) for row in db.execute("SELECT * FROM notifications WHERE user_email=? ORDER BY created_at DESC",(email,))]

def save_customer_order(order: dict,shipment: dict):
    if STORAGE_BACKEND=="mongodb":
        mongo_db.orders.insert_one(order)
        mongo_db.shipments.insert_one(shipment)
    else:
        with connect() as db:
            db.execute("INSERT OR REPLACE INTO app_records(collection_name,record_key,payload_json) VALUES('orders',?,?)",(order["id"],json.dumps(order)))
            db.execute("INSERT OR REPLACE INTO app_records(collection_name,record_key,payload_json) VALUES('shipments',?,?)",(shipment["id"],json.dumps(shipment)))
def password_hash(password: str, salt: bytes | None=None) -> str:
    salt=salt or secrets.token_bytes(16); digest=hashlib.pbkdf2_hmac("sha256",password.encode(),salt,240000)
    return base64.urlsafe_b64encode(salt).decode()+"."+base64.urlsafe_b64encode(digest).decode()

def password_ok(password: str, stored: str) -> bool:
    salt,digest=stored.split("."); actual=password_hash(password,base64.urlsafe_b64decode(salt+"==")).split(".")[1]
    return hmac.compare_digest(actual,digest)

def token_for(email: str) -> str:
    body=base64.urlsafe_b64encode(json.dumps({"sub":email,"exp":int(time.time())+86400}).encode()).decode().rstrip("=")
    sig=base64.urlsafe_b64encode(hmac.new(SECRET.encode(),body.encode(),hashlib.sha256).digest()).decode().rstrip("=")
    return body+"."+sig

def current_user(credentials: HTTPAuthorizationCredentials | None=Depends(bearer)):
    if credentials is None: raise HTTPException(401,"Sign in to access this resource")
    try:
        body,sig=credentials.credentials.split("."); expected=base64.urlsafe_b64encode(hmac.new(SECRET.encode(),body.encode(),hashlib.sha256).digest()).decode().rstrip("=")
        if not hmac.compare_digest(sig,expected): raise ValueError()
        payload=json.loads(base64.urlsafe_b64decode(body+"=="));
        if payload["exp"] < time.time(): raise ValueError()
        row=user_by_email(payload["sub"])
        if not row: raise ValueError()
        return row
    except Exception: raise HTTPException(401,"Invalid or expired access token")

def allow(user, *roles):
    if user["role"] not in roles: raise HTTPException(403,"Your role does not have access to this resource")

class SignIn(BaseModel): email: EmailStr; password: str = Field(min_length=1)
class SignUp(BaseModel): name: str=Field(min_length=2,max_length=120); email: EmailStr; password: str=Field(min_length=8); role: Literal["Customer","Inventory Manager","Logistics Manager","Supplier"]="Customer"
class Movement(BaseModel): kind: Literal["received","dispatched","adjustment"]; quantity: int=Field(gt=0); reason: str=Field(min_length=3,max_length=300)
class OrderCreate(BaseModel): sku: str; quantity: int=Field(gt=0,le=1000); destination: Literal["Seattle, WA","Bellevue, WA","Redmond, WA","Salem, OR","Portland, OR","Tacoma, WA","Spokane, WA"]
class StatusUpdate(BaseModel): status: Literal["Created","Confirmed","Packed","Dispatched","In Transit","Delayed","Out for Delivery","Delivered","Exception","Cancelled"]

@app.get("/api/health")
def health(): return {"status":"ok","mode":"demo","tracking":"simulated"}

@app.post("/api/auth/signup",status_code=201)
def signup(payload: SignUp):
    if user_by_email(payload.email.lower()): raise HTTPException(409,"An account with this email already exists")
    create_user({"email":payload.email.lower(),"name":payload.name.strip(),"role":payload.role,"password_hash":password_hash(payload.password),"supplier":None,"customer_email":None,"created_at":time.time()})
    return {"message":"Account created. Sign in to continue."}

@app.post("/api/auth/signin")
def signin(payload: SignIn):
    row=user_by_email(payload.email.lower())
    if not row or not password_ok(payload.password,row["password_hash"]): raise HTTPException(401,"Email or password is incorrect")
    user={"name":row["name"],"email":row["email"],"role":row["role"]}
    return {"access_token":token_for(row["email"]),"token_type":"bearer","user":user,"demo":True}

@app.get("/api/auth/me")
def me(user=Depends(current_user)): return {k:user[k] for k in ("name","email","role")}

@app.get("/api/dashboard")
def dashboard(user=Depends(current_user)):
    shipments=visible_shipments(user); orders=visible_orders(user); inv=records("inventory") if user["role"] in ("Admin","Inventory Manager") else []
    if user["role"]=="Customer": inv=[]
    return {"role":user["role"],"shipments":len([s for s in shipments if s["status"] not in ("Delivered","Cancelled")]),"in_transit":len([s for s in shipments if s["status"] in ("In Transit","Dispatched","Out for Delivery")]),"delayed":len([s for s in shipments if s["status"] in ("Delayed","Exception")]),"orders":len(orders),"low_stock":len([p for p in inv if p["on_hand"]-p["reserved"]<p["reorder_level"]]),"recent_orders":orders[:5],"recent_shipments":shipments[:5]}

def visible_shipments(user):
    items=records("shipments")
    if user["role"]=="Customer": items=[s for s in items if s.get("customer_email") in (user.get("customer_email"),user["email"])]
    elif user["role"]=="Supplier": items=[s for s in items if s["supplier"]==user["supplier"]]
    elif user["role"] not in ("Admin","Logistics Manager","Inventory Manager"): raise HTTPException(403,"Your role cannot access shipments")
    return items

DESTINATION_COORDINATES = {
    "Seattle, WA":[47.615,-122.315],
    "Bellevue, WA":[47.6101,-122.2015],
    "Redmond, WA":[47.674,-122.1215],
    "Salem, OR":[44.9429,-123.0351],
    "Portland, OR":[45.5152,-122.6784],
    "Tacoma, WA":[47.2529,-122.4443],
    "Spokane, WA":[47.6588,-117.426],
}
SHIPMENT_SKUS = {"SHP-2048":"PPR-A4-80","SHP-2047":"PPR-RC-75","SHP-2046":"PKG-KF-12","SHP-2045":"PPR-A4-80","SHP-2044":"PPR-A4-80"}
SHIPMENT_QUANTITIES = {"SHP-2048":240,"SHP-2047":120,"SHP-2046":600,"SHP-2045":180,"SHP-2044":80}
ROUTE_CHECKPOINTS = {
    ("DM-PDX","Salem, OR"):[("Woodburn, OR",[45.143,-122.855])],
    ("DM-TAC","Bellevue, WA"):[("Renton, WA",[47.4829,-122.2171])],
    ("DM-TAC","Seattle, WA"):[("Kent, WA",[47.3809,-122.2348])],
    ("DM-SPO","Seattle, WA"):[("Ellensburg, WA",[46.9965,-120.5478])],
}

def distance_km(a, b):
    lat1, lon1 = map(math.radians, a); lat2, lon2 = map(math.radians, b)
    dlat, dlon = lat2-lat1, lon2-lon1
    h = math.sin(dlat/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon/2)**2
    return 6371 * 2 * math.asin(math.sqrt(h))

def nearest_stock_branch(sku, quantity, destination):
    eligible=[branch for branch in records("branches") if branch["stock"].get(sku,0)>=quantity]
    if not eligible: raise HTTPException(409,"No fulfillment branch currently has enough stock for that quantity")
    return min(eligible,key=lambda item:distance_km(item["coordinates"],destination))

def shipment_tracking_record(shipment):
    destination = shipment.get("destination_coordinates") or DESTINATION_COORDINATES.get(shipment["destination"], BRANCHES[0]["coordinates"])
    sku = shipment.get("sku") or SHIPMENT_SKUS.get(shipment["id"], "PPR-A4-80")
    quantity = shipment.get("quantity") or SHIPMENT_QUANTITIES.get(shipment["id"], 1)
    branch = nearest_stock_branch(sku,quantity,destination)
    eta = datetime.fromisoformat(shipment["estimated_delivery_at"].replace("Z", "+00:00"))
    start = datetime.fromisoformat(shipment["dispatched_at"].replace("Z", "+00:00"))
    if eta.tzinfo is None: eta = eta.replace(tzinfo=timezone.utc)
    if start.tzinfo is None: start = start.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    duration = max((eta-start).total_seconds(), 1)
    if shipment["status"] == "Delivered": progress = 1.0
    elif shipment["status"] in ("Created", "Confirmed", "Packed"): progress = 0.0
    else: progress = min(0.97, max(0.02, (now-start).total_seconds()/duration))
    origin = branch["coordinates"]
    checkpoints = ROUTE_CHECKPOINTS.get((branch["id"],shipment["destination"]), [])
    path = [origin] + [point for _,point in checkpoints] + [destination]
    segments = [distance_km(path[i],path[i+1]) for i in range(len(path)-1)]
    total_distance = max(sum(segments), 0.001)
    distance_to_current = progress * total_distance
    current = destination
    for i, segment in enumerate(segments):
        if distance_to_current <= segment or i == len(segments)-1:
            portion = min(1,max(0,distance_to_current/max(segment,0.001)))
            current = [path[i][0]+(path[i+1][0]-path[i][0])*portion,path[i][1]+(path[i+1][1]-path[i][1])*portion]
            break
        distance_to_current -= segment
    if shipment["status"] == "Delivered": current = destination
    if shipment["status"] == "Delivered": location_label = f"Delivered to {shipment['destination']}"
    elif checkpoints and progress >= 0.3 and progress < 0.88: location_label = f"Near {checkpoints[0][0]}"
    elif progress >= 0.88: location_label = f"Approaching {shipment['destination']}"
    else: location_label = f"Departed {branch['city']}"
    return {
        "id":shipment["id"],"order_id":shipment["order_id"],"product":shipment["product"],"supplier":shipment["supplier"],"status":shipment["status"],
        "origin_branch":{"id":branch["id"],"name":branch["name"],"city":branch["city"],"type":branch["type"],"coordinates":branch["coordinates"],"distance_to_customer_km":round(distance_km(branch["coordinates"],destination),1)},
        "destination":{"label":shipment["destination"],"coordinates":destination},
        "current_location":{"coordinates":current,"label":location_label},
        "route_points":path,"progress":round(progress,4),"eta_at":eta.isoformat(),"remaining_seconds":max(0,int((eta-now).total_seconds())),
        "last_updated":now.isoformat(),"tracking_mode":"simulated_live","is_simulated":True,
    }

def public_branches():
    return [{k:b[k] for k in ("id","name","city","type","coordinates")} for b in records("branches")]

def visible_orders(user):
    items=records("orders")
    if user["role"]=="Customer": return [o for o in items if o.get("customer_email") in (user.get("customer_email"),user["email"])]
    if user["role"] not in ("Admin","Logistics Manager","Inventory Manager","Supplier"): raise HTTPException(403,"Your role cannot access orders")
    if user["role"]=="Supplier":
        supplier_shipments={s["id"] for s in records("shipments") if s["supplier"]==user["supplier"]}
        return [o for o in items if o["shipment_id"] in supplier_shipments]
    return items

@app.get("/api/shipments")
def list_shipments(search: str="",status: str="",user=Depends(current_user)):
    items=visible_shipments(user)
    return [s for s in items if (not search or search.lower() in json.dumps(s).lower()) and (not status or s["status"].lower()==status.lower())]

@app.get("/api/shipments/tracking")
def shipment_tracking(user=Depends(current_user)):
    items=visible_shipments(user)
    return {"tracking_mode":"simulated_live","refresh_seconds":30,"branches":public_branches(),"shipments":[shipment_tracking_record(s) for s in items]}

@app.get("/api/branches")
def branches(user=Depends(current_user)):
    return public_branches()

@app.get("/api/shipments/{shipment_id}")
def shipment_detail(shipment_id: str,user=Depends(current_user)):
    item=next((s for s in visible_shipments(user) if s["id"]==shipment_id),None)
    if not item: raise HTTPException(404,"Shipment not found")
    return item

@app.patch("/api/shipments/{shipment_id}/status")
def update_shipment(shipment_id: str,payload: StatusUpdate,user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager"); item=next((s for s in records("shipments") if s["id"]==shipment_id),None)
    if not item: raise HTTPException(404,"Shipment not found")
    item["status"]=payload.status; item["updated_at"]=time.strftime("%Y-%m-%dT%H:%M:%S",time.gmtime()); item["events"].append({"status":payload.status,"description":"Status updated by authorized user","event_time":item["updated_at"],"location":"Operations update"})
    save_record("shipments",shipment_id,item)
    return item

@app.get("/api/inventory")
def inventory(user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager")
    return [{**p,"available":p["on_hand"]-p["reserved"],"status":"out_of_stock" if p["on_hand"]-p["reserved"]<=0 else "low_stock" if p["on_hand"]-p["reserved"]<p["reorder_level"] else "healthy"} for p in records("inventory")]

@app.get("/api/inventory/predictions")
def inventory_predictions(user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager")
    results=[]
    for item in records("inventory"):
        config=DEMAND_FORECAST.get(item["sku"],{"daily_demand":0,"lead_time_days":0})
        available=max(0,item["on_hand"]-item["reserved"])
        demand=config["daily_demand"]
        lead=config["lead_time_days"]
        days_to_stockout=round(available/demand,1) if demand else None
        days_to_reorder=round(max(0,(available-item["reorder_level"])/demand),1) if demand else None
        target=item["reorder_level"]+demand*lead
        quantity=max(0,math.ceil(target-available))
        if available <= 0: risk="out_of_stock"
        elif days_to_stockout is not None and days_to_stockout <= lead: risk="stockout_risk"
        elif days_to_reorder is not None and days_to_reorder <= lead: risk="reorder_now"
        else: risk="healthy"
        results.append({"sku":item["sku"],"name":item["name"],"warehouse":item["warehouse"],"unit":item["unit"],"on_hand":item["on_hand"],"reserved":item["reserved"],"available":available,"reorder_level":item["reorder_level"],"estimated_daily_demand":demand,"lead_time_days":lead,"days_until_reorder_level":days_to_reorder,"estimated_days_until_stockout":days_to_stockout,"projected_available_7d":max(0,round(available-demand*7)),"projected_available_14d":max(0,round(available-demand*14)),"suggested_reorder_quantity":quantity,"risk":risk})
    return {"method":"rate-based forecast from seeded average daily demand","forecast_horizon_days":14,"items":results}

@app.get("/api/inventory/{sku}/movements")
def movements(sku: str,user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager")
    return movements_for_sku(sku)

@app.post("/api/inventory/{sku}/movements",status_code=201)
def create_movement(sku: str,payload: Movement,user=Depends(current_user)):
    allow(user,"Admin","Inventory Manager"); item=next((p for p in records("inventory") if p["sku"]==sku),None)
    if not item: raise HTTPException(404,"Product not found")
    delta=payload.quantity if payload.kind=="received" else -payload.quantity if payload.kind=="dispatched" else payload.quantity
    if item["on_hand"]+delta<0: raise HTTPException(422,"Movement would make on-hand stock negative")
    item["on_hand"]+=delta
    movement={"sku":sku,"kind":payload.kind,"quantity":payload.quantity,"reason":payload.reason,"created_by":user["email"],"created_at":time.time()}
    save_movement(movement)
    save_record("inventory",sku,item)
    return {"sku":sku,"on_hand":item["on_hand"],"available":item["on_hand"]-item["reserved"]}

@app.get("/api/suppliers")
def suppliers(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    suppliers_list=records("suppliers")
    if user["role"]=="Admin": return [{**s,"email":s["email"]} for s in suppliers_list]
    return [{k:v for k,v in s.items() if k!="email"} for s in suppliers_list]

@app.get("/api/suppliers/performance")
def supplier_performance(user=Depends(current_user)):
    suppliers_list=records("suppliers")
    if user["role"]=="Supplier": return [{k:v for k,v in s.items() if k!="email"} for s in suppliers_list if s["name"]==user["supplier"]]
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    return [{**s,"calculation":"On-time completed deliveries / completed deliveries × 100; incomplete deliveries excluded"} for s in suppliers_list]

@app.get("/api/orders")
def orders(user=Depends(current_user)): return visible_orders(user)

@app.post("/api/orders",status_code=201)
def place_customer_order(payload: OrderCreate,user=Depends(current_user)):
    allow(user,"Customer")
    product=next((item for item in records("inventory") if item["sku"]==payload.sku),None)
    if not product: raise HTTPException(404,"Product not found")
    destination=DESTINATION_COORDINATES[payload.destination]
    branch=nearest_stock_branch(payload.sku,payload.quantity,destination)
    now=datetime.now(timezone.utc)
    eta=now+timedelta(hours=max(2,round(distance_km(branch["coordinates"],destination)/55+1,1)))
    order_id=f"ORD-{uuid4().hex[:6].upper()}"
    shipment_id=f"SHP-{uuid4().hex[:6].upper()}"
    order={"id":order_id,"customer":user["name"],"customer_email":user["email"],"items":f"{product['name']} · {payload.quantity} {product['unit']}","status":"In progress","delivery_date":eta.date().isoformat(),"shipment_id":shipment_id}
    shipment={"id":shipment_id,"order_id":order_id,"product":product["name"],"supplier":"Dunder Mifflin fulfillment network","origin":branch["city"],"destination":payload.destination,"status":"In Transit","dispatched_at":now.isoformat(),"estimated_delivery_at":eta.isoformat(),"updated_at":now.isoformat(),"customer_email":user["email"],"sku":payload.sku,"quantity":payload.quantity,"destination_coordinates":destination,"events":[{"status":"Dispatched","description":f"Order assigned to the nearest stocked branch: {branch['name']}","event_time":now.isoformat(),"location":branch["city"]}]}
    save_customer_order(order,shipment)
    return {"order":order,"shipment":shipment,"tracking":shipment_tracking_record(shipment)}

@app.get("/api/distribution")
def distribution(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager")
    return {"tracking":"simulated demo events","shipments":records("shipments"),"routes":[{"route":"SEA → TAC","distance_miles":42,"planned_days":1,"actual_days":1.2},{"route":"PDX → SEA","distance_miles":174,"planned_days":2,"actual_days":2.8},{"route":"SPO → SEA","distance_miles":280,"planned_days":2,"actual_days":1.9}]}

@app.get("/api/ai/insights")
def insights(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager")
    return {"method":"transparent rules over seeded demo data","insights":[{"type":"delay_risk","shipment_id":"SHP-2048","risk":"high","reason":"Shipment is delayed and supplier historical on-time rate is 68% across 19 completed deliveries."},{"type":"reorder","sku":"PPR-RC-75","available":222,"threshold":350,"reason":"Available stock is below the reorder threshold."},{"type":"supplier_performance","supplier":"Northstar Paper Co.","on_time_rate":68,"reason":"Lowest on-time rate in completed demo deliveries."}]}

@app.get("/api/notifications")
def notifications(user=Depends(current_user)):
    allow(user,"Admin","Logistics Manager","Inventory Manager","Supplier","Customer")
    return notifications_for_user(user["email"])
