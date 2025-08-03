from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from pymongo import MongoClient
from config import MONGO_URI, DB_NAME

auth_routes = Blueprint('auth_routes', __name__, url_prefix='/api/auth')

client = MongoClient(MONGO_URI)
db = client[DB_NAME]
users = db["users"]

role_limits = {
    "employee": (1, 100),
    "manager": (101, 110),
    "finance": (1001, 1005),
    "admin": (0, 0)
}

@auth_routes.route("/register", methods=["POST"])
def register():
    data = request.json
    role = data.get("role")
    email = data.get("email")
    department = data.get("department")
    password = data.get("password")

    if not all([role, email, department, password]):
        return jsonify({"message": "All fields are required."}), 400

    if role not in role_limits:
        return jsonify({"message": "Invalid role."}), 400

    if users.find_one({"email": email}):
        return jsonify({"message": "Email already registered."}), 400

    start, end = role_limits[role]
    count = users.count_documents({"role": role})
    if count >= (end - start + 1):
        return jsonify({"message": f"{role.capitalize()} registration limit reached."}), 400

    existing_ids = users.find({"role": role}, {"user_id": 1})
    used_ids = {u["user_id"] for u in existing_ids}
    for uid in range(start, end + 1):
        if uid not in used_ids:
            user_id = uid
            break
    else:
        return jsonify({"message": "No available ID."}), 400

    hashed_password = generate_password_hash(password)

    users.insert_one({
        "user_id": user_id,
        "role": role,
        "email": email,
        "department": department,
        "password": hashed_password,
        "approved": True if role == "admin" else False  
    })

    return jsonify({
        "message": f"{role.capitalize()} registered successfully with ID {user_id}. Awaiting admin approval." if role != "admin" else f"{role.capitalize()} registered successfully with ID {user_id}.",
        "user_id": user_id,
        "role": role
    }), 200

@auth_routes.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    user = users.find_one({"email": email})
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"message": "Invalid credentials"}), 401

    if not user.get("approved", False):
        return jsonify({"message": "Your account is pending admin approval."}), 403

    return jsonify({
        "message": "Login successful",
        "user_id": user["user_id"],
        "role": user["role"],
        "email": user["email"]
    }), 200

@auth_routes.route("/change-password", methods=["PUT"])
def change_password():
    data = request.json
    email = data.get("email")
    old_password = data.get("oldPassword")
    new_password = data.get("newPassword")

    if not all([email, old_password, new_password]):
        return jsonify({"message": "All fields are required."}), 400

    user = users.find_one({"email": email})
    if not user:
        return jsonify({"message": "User not found."}), 404

    if not check_password_hash(user["password"], old_password):
        return jsonify({"message": "Incorrect current password."}), 401

    hashed_password = generate_password_hash(new_password)
    users.update_one({"email": email}, {"$set": {"password": hashed_password}})

    return jsonify({"message": "Password updated successfully."}), 200


@auth_routes.route("/pending-users", methods=["GET"])
def get_pending_users():
    pending = list(users.find(
        {
            "$or": [{"approved": False}, {"approved": {"$exists": False}}],
            "role": {"$ne": "admin"}
        },
        {"password": 0}
    ))

    for user in pending:
        user["_id"] = str(user["_id"])
    return jsonify(pending), 200

@auth_routes.route("/approve-user", methods=["POST"])
def approve_user():
    email = request.json.get("email")
    result = users.update_one({"email": email}, {"$set": {"approved": True}})
    if result.modified_count == 1:
        return jsonify({"message": "User approved"}), 200
    return jsonify({"message": "User not found or already approved"}), 404

@auth_routes.route("/reject-user", methods=["DELETE"])
def reject_user():
    email = request.json.get("email")
    result = users.delete_one({"email": email, "approved": False})
    if result.deleted_count == 1:
        return jsonify({"message": "User rejected and deleted"}), 200
    return jsonify({"message": "User not found or already approved"}), 404

@auth_routes.route("/role-rules", methods=["GET"])
def role_rules():
    rules = {
        "employee": [
            "Can submit reimbursement requests",
            "Can view status of their own requests"
        ],
        "manager": [
            "Can view and approve/reject reimbursement requests of employees in their department"
        ],
        "finance": [
            "Can process approved reimbursement requests",
            "Can view all financial transactions"
        ],
        "admin": [
            "Can approve new user registrations",
            "Can define rules and access policies",
            "Has full system access"
        ]
    }
    return jsonify(rules), 200


@auth_routes.route('/verify-email', methods=["POST"])
def verify_email():
    data = request.get_json()
    email = data.get("email")
    if not email:
        return jsonify({"error": "Email is required"}), 400
    if not users.find_one({"email": email}):
        return jsonify({"error": "Email not registered"}), 404
    return jsonify({"message": "Email found"}), 200


@auth_routes.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.json
    email = data.get("email")
    new_password = data.get("new_password")

    if not email or not new_password:
        return jsonify({"message": "Email and new password are required"}), 400
    if not users.find_one({"email": email}):
        return jsonify({"message": "Email not registered"}), 404

    hashed_password = generate_password_hash(new_password)
    result = users.update_one({"email": email}, {"$set": {"password": hashed_password}})
    if result.modified_count == 1:
        return jsonify({"message": "Password updated successfully"}), 200
    return jsonify({"message": "User not found or password unchanged"}), 404

projects = db["projects"]
@auth_routes.route("/create-project", methods=["POST"])
def create_project():
    data = request.json
    name = data.get("name", "").strip()

    if not name:
        return jsonify({"message": "Project name is required."}), 400

    if projects.find_one({"name": name}):
        return jsonify({"message": "Project already exists."}), 400

    result = projects.insert_one({"name": name})
    return jsonify({"message": "Project created successfully!", "id": str(result.inserted_id)}), 200
@auth_routes.route("/projects", methods=["GET"])
def get_projects():
    all_projects = list(projects.find({}, {"name": 1}))
    for proj in all_projects:
        proj["_id"] = str(proj["_id"])
    return jsonify(all_projects), 200


permissions_col = db["permissions"]
@auth_routes.route("/permissions", methods=["GET"])
def get_permissions():
    all_perms = list(permissions_col.find({}))
    for perm in all_perms:
        perm["_id"] = str(perm["_id"])
    return jsonify(all_perms), 200
@auth_routes.route("/update-permissions", methods=["POST"])
def update_permissions():
    updates = request.json  
    if not isinstance(updates, dict):
        return jsonify({"message": "Invalid payload"}), 400

    for role, perms in updates.items():
        permissions_col.update_one(
            {"role": role},
            {"$set": {"permissions": perms}},
            upsert=True
        )

    return jsonify({"message": "Permissions updated successfully"}), 200


@auth_routes.route("/get-permissions-for-user", methods=["GET"])
def get_permissions_for_user():
    email = request.args.get("email")
    user = users.find_one({"email": email})
    if not user:
        return jsonify({"message": "User not found"}), 404

    role = user.get("role")
    role_perms = permissions_col.find_one({"role": role})
    return jsonify(role_perms.get("permissions", {})), 200


policies_collection = db.policies
@auth_routes.route("/policies", methods=["GET", "POST"])
def policies():
    if request.method == "GET":
        policy = policies_collection.find_one()
        if policy:
            policy['_id'] = str(policy['_id'])
            return jsonify(policy)
        return jsonify({"message": "No policies set"}), 404

    elif request.method == "POST":
        data = request.get_json()
        if not data:
            return jsonify({"message": "No data provided"}), 400

        
        policies_collection.delete_many({})
        policies_collection.insert_one(data)
        return jsonify({"message": "Policies updated successfully"})
