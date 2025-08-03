from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId
from datetime import datetime, timedelta
from pymongo import DESCENDING
import csv
import io
from flask_cors import CORS

finance_routes = Blueprint('finance_routes', __name__, url_prefix='/api/finance')
CORS(finance_routes)

@finance_routes.route("/claims", methods=["GET"])
def view_approved_claims():
    db = current_app.config["db"]
    status = request.args.get("status", "Approved")  
    query = {"status": status}

    department = request.args.get("department")
    min_amount = request.args.get("min_amount", type=float)
    max_age = request.args.get("max_age_days", type=int)

    if department:
        query["department"] = department
    if min_amount:
        query["amount"] = {"$gte": min_amount}
    if max_age:
        threshold = datetime.now() - timedelta(days=max_age)
        query["createdAt"] = {"$gte": threshold}

    claims = list(db.claims.find(query).sort("createdAt", DESCENDING))
    for claim in claims:
        claim["_id"] = str(claim["_id"])

    return jsonify({"claims": claims}), 200

@finance_routes.route("/mark-paid", methods=["POST"])
def mark_claims_paid():
    db = current_app.config["db"]
    ids = request.json.get("claim_ids", [])
    if not ids:
        return jsonify({"error": "No claim IDs provided"}), 400

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for cid in ids:
        
        claim = db.claims.find_one({"_id": ObjectId(cid)})
        if not claim:
            continue 
        employee_email = claim.get("submittedBy", "").lower()

        
        db.claims.update_one(
            {"_id": ObjectId(cid)},
            {
                "$set": {"status": "Paid"},
                "$push": {
                    "auditTrail": {
                        "action": "Paid",
                        "by": "finance@example.com",
                        "at": now
                    }
                }
            }
        )

        
        notification = {
            "toEmail": employee_email,
            "message": f"Your claim with ID {cid} has been marked as PAID by Finance.",
            "type": "Claim Paid",
            "createdAt": now,
            "read": False
        }
        db.notifications.insert_one(notification)

    return jsonify({"message": f"{len(ids)} claims marked as Paid and notifications sent."}), 200


@finance_routes.route("/reject-claims", methods=["POST"])
def reject_claims():
    db = current_app.config["db"]
    data = request.json
    ids = data.get("claim_ids", [])
    comment = data.get("comment", "")
    
    if not ids:
        return jsonify({"error": "No claim IDs provided"}), 400

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for cid in ids:
        claim = db.claims.find_one({"_id": ObjectId(cid)})
        if not claim:
            continue

        employee_email = claim.get("submittedBy", "").lower()
        db.claims.update_one(
            {"_id": ObjectId(cid)},
            {
                "$set": {"status": "Rejected"},
                "$push": {
                    "auditTrail": {
                        "action": "Rejected",
                        "by": "finance@example.com",
                        "at": now,
                        "comment": comment
                    },
                    "comments": comment
                }
            }
        )

        notification = {
            "toEmail": employee_email,
            "message": f"Your claim with ID {cid} was rejected by Finance. Reason: {comment}",
            "type": "Claim Rejected",
            "createdAt": now,
            "read": False
        }
        db.notifications.insert_one(notification)
    return jsonify({"message": f"{len(ids)} claims rejected with comment."}), 200

@finance_routes.route("/export-approved", methods=["GET"])
def export_csv():
    db = current_app.config["db"]
    claims = list(db.claims.find({"status": "Approved"}))

    for claim in claims:
        claim["_id"] = str(claim["_id"])

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["_id", "employee", "amount", "department", "status"])
    writer.writeheader()
    for c in claims:
        writer.writerow({
            "_id": c.get("_id"),
            "employee": c.get("submittedBy", "unknown"),
            "amount": c.get("amount"),
            "department": c.get("department", "N/A"),
            "status": c.get("status")
        })

    return output.getvalue(), 200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=approved_claims.csv'
    }

@finance_routes.route("/summary", methods=["GET"])
def get_summary():
    db = current_app.config["db"]
    approved = db.claims.count_documents({"status": "Approved"})
    paid = db.claims.count_documents({"status": "Paid"})
    rejected = db.claims.count_documents({"status": "Rejected"})

    return jsonify({
        "approved": approved,
        "paid": paid,
        "rejected": rejected
    }), 200