

from flask import Blueprint, request, jsonify
from datetime import datetime
from bson import ObjectId
from config import MONGO_URI, DB_NAME
from pymongo import MongoClient
from models.claim_models import (
    insert_claim,
    claims_collection,
    get_submitted_claims,
)

client = MongoClient(MONGO_URI)
db = client[DB_NAME]
claim_routes = Blueprint('claim_routes', __name__, url_prefix='/api')

def create_notification(to_role=None, to_email=None, message="", notif_type="General"):
    if not (to_role or to_email):
        return
    notif = {
        "message": message,
        "type": notif_type,
        "createdAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": False
    }
    if to_role:
        notif["toRole"] = to_role.upper()
    if to_email:
        notif["toEmail"] = to_email.lower()
    db.notifications.insert_one(notif)

@claim_routes.route('/submit-claim', methods=['POST'])
def submit_claim():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if 'assignedManagerEmail' not in data:
        return jsonify({"error": "assignedManagerEmail is required"}), 400

    data['status'] = 'Submitted'
    data['comments'] = []
    data['auditTrail'] = [{
        'action': 'Submitted',
        'by': data.get('submittedBy', 'unknown'),
        'at': datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }]

    try:
        claim_id = insert_claim(data)

        create_notification(
            to_email=data['assignedManagerEmail'],
            message=f"New claim submitted by {data.get('submittedBy', '')}",
            notif_type="New Claim"
        )

        return jsonify({"message": "Claim submitted successfully!", "claim_id": claim_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/submit-claims', methods=['POST'])
def submit_multiple_claims():
    try:
        data = request.get_json()
        if not data or 'claims' not in data:
            return jsonify({'error': 'No claims provided'}), 400

        claims = data['claims']
        if not claims:
            return jsonify({'error': 'Claim list is empty'}), 400

        submitted_by_email = claims[0].get('submittedBy')
        if not submitted_by_email:
            return jsonify({'error': 'Missing submittedBy field'}), 400

        user = db.users.find_one({'email': submitted_by_email})
        if not user:
            return jsonify({'error': 'User not found'}), 404

        role = user.get('role')
        if not role:
            return jsonify({'error': 'User has no role assigned'}), 403

        permission_entry = db.permissions.find_one({'role': role})
        if not permission_entry or not permission_entry.get('permissions', {}).get('canSubmitClaims', False):
            return jsonify({'error': 'Permission denied: cannot submit claims'}), 403

        enriched_claims = []
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        for claim in claims:
            if 'assignedManagerEmail' not in claim:
                return jsonify({'error': 'Each claim must include assignedManagerEmail'}), 400
            claim['status'] = 'Submitted'
            claim['comments'] = []
            claim['auditTrail'] = [{
                'action': 'Submitted',
                'by': submitted_by_email,
                'at': now
            }]
            enriched_claims.append(claim)

        claims_collection.insert_many(enriched_claims)

        for claim in enriched_claims:
            create_notification(
                to_email=claim['assignedManagerEmail'],
                message=f"{submitted_by_email} submitted a claim",
                notif_type="New Claim"
            )

        create_notification(
            to_email=submitted_by_email,
            message=f"You submitted {len(enriched_claims)} claim(s)",
            notif_type="Claim Submission"
        )

        return jsonify({'message': 'All claims submitted successfully'}), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@claim_routes.route('/get-claims', methods=['GET'])
def get_claims():
    try:
        all_claims = list(claims_collection.find())
        for claim in all_claims:
            claim['_id'] = str(claim['_id'])
        return jsonify(all_claims), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/claims/submitted', methods=['GET'])
def fetch_submitted_claims():
    manager_email = request.args.get('managerEmail')
    if not manager_email:
        return jsonify({'error': 'managerEmail query param is required'}), 400

    try:
        submitted = list(claims_collection.find({
            'status': 'Submitted',
            'assignedManagerEmail': manager_email
        }))
        for claim in submitted:
            claim['_id'] = str(claim['_id'])
        return jsonify({"claims": submitted}), 200
    except Exception as e:
        return jsonify({"error": str(e)}),

@claim_routes.route('/claims/<claim_id>/review', methods=['PATCH'])
def review_claim_route(claim_id):
    data = request.get_json()
    action = data.get("action")  
    comment = data.get("comment", "")
    manager_email = data.get("managerEmail")

    try:
        claim = claims_collection.find_one({"_id": ObjectId(claim_id)})
        if not claim:
            return jsonify({"error": "Claim not found"}), 404

        if claim.get("assignedManagerEmail", "").lower() != manager_email.lower():
            return jsonify({"error": "Unauthorized: This claim is not assigned to you."}), 403


        
        comment_entry = {
            "by": manager_email,
            "at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "text": comment
        }

        audit_entry = {
            "action": action,
            "by": manager_email,
            "at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }

        update_result = claims_collection.update_one(
            {"_id": ObjectId(claim_id)},
            {
                "$set": {"status": action},
                "$push": {
                    "comments": comment_entry,
                    "auditTrail": audit_entry
                }
            }
        )

        if update_result.modified_count == 0:
            return jsonify({"error": "Update failed"}), 400

        submitted_by_email = claim.get("submittedBy", "").lower()

        create_notification(
            to_email=submitted_by_email,
            message=f"Your claim was {action.lower()} by manager",
            notif_type=f"Claim {action}"
        )

        if action.lower() == "approved":
            create_notification(
                to_role="FINANCE",
                message="Claim approved by manager. Ready for processing.",
                notif_type="Claim Ready"
            )

        return jsonify({"message": "Claim updated and notifications sent"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/notifications', methods=['GET'])
def get_notifications():
    role = request.args.get('role')
    email = request.args.get('email')

    if not role and not email:
        return jsonify({"error": "Role or email is required"}), 400

    try:
        or_conditions = []
        if role:
            or_conditions.append({"toRole": role.upper()})
        if email:
            or_conditions.append({"toEmail": email.lower()})

        query = {
            "$and": [
                {"read": False},
                {"$or": or_conditions}
            ]
        }

        notifications = list(db.notifications.find(query).sort("createdAt", -1))
        for n in notifications:
            n['_id'] = str(n['_id'])

        return jsonify(notifications), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/notifications/mark-read', methods=['PUT'])
def mark_notifications_as_read():
    data = request.get_json()
    role = data.get('role')
    email = data.get('email')

    if not role and not email:
        return jsonify({"error": "Role or email is required"}), 400

    try:
        or_conditions = []
        if role:
            or_conditions.append({"toRole": role.upper()})
        if email:
            or_conditions.append({"toEmail": email.lower()})

        query = {
            "$and": [
                {"read": False},
                {"$or": or_conditions}
            ]
        }

        result = db.notifications.update_many(query, {"$set": {"read": True}})
        return jsonify({"message": f"Marked {result.modified_count} notifications as read"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/claim-analytics', methods=['GET'])
def claim_analytics():
    try:
        email = request.args.get("email")
        exclude = request.args.get("exclude")

        query = {}
        if email:
            query["submittedBy"] = email
        elif exclude:
            query["submittedBy"] = {"$ne": exclude}

        claims = list(claims_collection.find(query))
        for claim in claims:
            claim["_id"] = str(claim["_id"])
            claim["parsedDate"] = datetime.strptime(
                claim.get("date") or datetime.now().strftime("%Y-%m-%d"),
                "%Y-%m-%d"
            )

        statuses = ["Submitted", "Approved", "Rejected", "Paid"]
        totals = {s: 0 for s in statuses}
        totals["Unknown"] = 0

        now = datetime.now()
        buckets = {
            "fewDays": {"label": "Last Few Days"},
            "oneMonth": {"label": "Last Month"},
            "oneYear": {"label": "Last Year"},
            "older": {"label": "Older"}
        }

        def increment_bucket(bucket_name, status):
            if status not in statuses:
                status = "Unknown"
            buckets[bucket_name][status] = buckets[bucket_name].get(status, 0) + 1

        last7Days = {}
        last30Days = {}
        last12Months = {}
        byYear = {}

        for c in claims:
            status = c.get("status", "Unknown")
            audit = c.get("auditTrail", [])

            
            if any(entry.get('action') == 'Submitted' for entry in audit):
                totals["Submitted"] += 1

            if status in ["Approved", "Rejected", "Paid"]:
                totals[status] += 1
            else:
                totals["Unknown"] += 1

            days_diff = (now - c["parsedDate"]).days

            
            if days_diff <= 7:
                if any(entry.get("action") == "Submitted" for entry in audit):
                    increment_bucket("fewDays", "Submitted")
                if status in statuses:
                    increment_bucket("fewDays", status)

            elif days_diff <= 30:
                if any(entry.get("action") == "Submitted" for entry in audit):
                    increment_bucket("oneMonth", "Submitted")
                if status in statuses:
                    increment_bucket("oneMonth", status)

            elif days_diff <= 365:
                if any(entry.get("action") == "Submitted" for entry in audit):
                    increment_bucket("oneYear", "Submitted")
                if status in statuses:
                    increment_bucket("oneYear", status)
            else:
                if any(entry.get("action") == "Submitted" for entry in audit):
                    increment_bucket("older", "Submitted")
                if status in statuses:
                    increment_bucket("older", status)

            day_key = c["parsedDate"].strftime("%Y-%m-%d")
            if days_diff <= 7:
                last7Days.setdefault(day_key, {s: 0 for s in statuses})
                if status in statuses:
                    last7Days[day_key][status] += 1

            if days_diff <= 30:
                last30Days.setdefault(day_key, {s: 0 for s in statuses})
                if status in statuses:
                    last30Days[day_key][status] += 1

            month_key = c["parsedDate"].strftime("%Y-%m")
            last12Months.setdefault(month_key, {s: 0 for s in statuses})
            if status in statuses:
                last12Months[month_key][status] += 1

            year_key = c["parsedDate"].strftime("%Y")
            byYear.setdefault(year_key, {s: 0 for s in statuses})
            if status in statuses:
                byYear[year_key][status] += 1

        def dict_to_chart(data, xKey):
            return [
                {xKey: k, **v}
                for k, v in sorted(data.items())
            ]

        response = {
            "generatedAt": now.strftime("%Y-%m-%d %H:%M:%S"),
            "total": sum(totals.values()),
            "totals": totals,
            "buckets": buckets,
            "last7Days": dict_to_chart(last7Days, "date"),
            "last30Days": dict_to_chart(last30Days, "date"),
            "last12Months": dict_to_chart(last12Months, "month"),
            "byYear": dict_to_chart(byYear, "year"),
        }

        return jsonify(response), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@claim_routes.route('/auth/managers', methods=['GET'])
def get_managers():
    try:
        managers = db.users.find({'role': 'manager'})
        manager_list = [
            {
                "_id": str(m["_id"]),
                "email": m["email"],
                "name": m.get("name", m["email"])
            } for m in managers
        ]
        return jsonify(manager_list), 200
    except Exception as e:
        print("Error fetching managers:", e)
        return jsonify({"error": "Failed to fetch managers"}), 500

@claim_routes.route('/reviewed_claims', methods=['GET'])
def get_reviewed_claims():
    manager_email = request.args.get('managerEmail')
    if not manager_email:
        return jsonify({'error': 'Manager email is required'}), 400

    reviewed = list(claims_collection.find({
        "assignedManagerEmail": manager_email,
        "status": {"$in": ["Approved", "Rejected"]}
    }))

    result = {}
    for claim in reviewed:
        claim['_id'] = str(claim['_id'])
        submitter = claim.get('submittedBy', 'Unknown')
        if submitter not in result:
            result[submitter] = []
        result[submitter].append(claim)

    return jsonify(result), 200

@claim_routes.route("/admin/claim-analytics", methods=["GET"])
def admin_claim_analytics():
    try:
        total_submitted = claims_collection.count_documents({"status": "Submitted"})
        total_approved = claims_collection.count_documents({"status": "Approved"})
        total_rejected = claims_collection.count_documents({"status": "Rejected"})
        total_paid = claims_collection.count_documents({"status": "Paid"})

        result = {
            "Submitted": total_submitted,
            "Approved": total_approved,
            "Rejected": total_rejected,
            "Paid": total_paid
        }

        return jsonify(result), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500
