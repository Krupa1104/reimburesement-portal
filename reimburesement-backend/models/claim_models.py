

from pymongo import MongoClient
from config import MONGO_URI, DB_NAME
from datetime import datetime
from bson import ObjectId  

client = MongoClient(MONGO_URI)
db = client[DB_NAME]
claims_collection = db.claims

def insert_claim(data):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    data['status'] = 'Submitted'
    data['comments'] = []
    data['auditTrail'] = [
        {
            'action': 'Submitted',
            'by': data.get('submittedBy', 'employee@example.com'),
            'at': now
        }
    ]
    result = claims_collection.insert_one(data)
    return str(result.inserted_id)

def get_submitted_claims():
    return list(claims_collection.find({"status": "Submitted"}))

def review_claim(claim_id, action, comment, manager_email):
    claim = claims_collection.find_one({"_id": ObjectId(claim_id)})
    if not claim:
        return False

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    audit_entry = {
        "action": action,
        "by": manager_email,
        "at": now
    }

    update_query = {
        "$set": {"status": action},
        "$push": {
            "auditTrail": audit_entry
        }
    }

    if comment:
        update_query["$push"]["comments"] = comment

    claims_collection.update_one({"_id": ObjectId(claim_id)}, update_query)
    return True
