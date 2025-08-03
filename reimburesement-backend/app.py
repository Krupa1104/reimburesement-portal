from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from werkzeug.security import generate_password_hash
from config import MONGO_URI, DB_NAME
from routes.claim_routes import claim_routes         
from routes.auth_routes import auth_routes           
from routes.finance_routes import finance_routes
from flask_cors import CORS
app = Flask(__name__)
CORS(app)


client = MongoClient(MONGO_URI)
db = client[DB_NAME]
app.config["db"] = db 
users = db["users"]


role_limits = {
    "employee": (1, 100),
    "manager": (101, 110),
    "finance": (1001, 1005),
    "admin": (0, 0)
}

@app.route("/register", methods=["POST"])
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
    existing_ids = users.find({"role": role}, {"user_id": 1})
    used_ids = {u["user_id"] for u in existing_ids}
    for uid in range(start, end + 1):
        if uid not in used_ids:
            user_id = uid
            break
    else:
        return jsonify({"message": f"No available IDs for role {role}."}), 400

    hashed_password = generate_password_hash(password)

    users.insert_one({
        "user_id": user_id,
        "role": role,
        "email": email,
        "department": department,
        "password": hashed_password
    })

    return jsonify({
        "message": f"{role.capitalize()} registered successfully with ID {user_id}.",
        "user_id": user_id
    }), 200



app.register_blueprint(auth_routes)     
app.register_blueprint(claim_routes)    
app.register_blueprint(finance_routes) 


if __name__ == "__main__":
    app.run(debug=True)
