import csv
import io
from flask import Response
import os
import uuid
import mysql.connector
from datetime import timedelta
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv

from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from flask_jwt_extended import get_jwt
from ml.prediction_service import predict_complaint

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
app = Flask(__name__)
CORS(app)
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)
jwt = JWTManager(app)


def get_db_connection():
    db = mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )
    return db


def create_admin_notification(
    title,
    message,
    notification_type="info",
    complaint_id=None
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT id
            FROM users
            WHERE role = 'admin' AND is_active = 1
        """)

        admins = cursor.fetchall()

        for admin in admins:
            cursor.execute("""
                INSERT INTO notifications (
                    user_id,
                    complaint_id,
                    title,
                    message,
                    notification_type
                )
                VALUES (%s, %s, %s, %s, %s)
            """, (
                admin[0],
                complaint_id,
                title,
                message,
                notification_type
            ))

        connection.commit()

    except Exception as e:
        if connection:
            connection.rollback()
        print("Admin notification creation error:", str(e))

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "project": "POWERGUARD AI",
        "status": "Backend running successfully"
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "PowerGuard AI API is healthy"
    })





@app.route("/api/complaints", methods=["POST"])
@jwt_required(optional=True)
def submit_complaint():
    data = request.get_json(silent=True) or {}

    required_fields = [
        "name", "mobile", "district",
        "complaintType", "address", "description"
    ]

    for field in required_fields:
        if not str(data.get(field, "")).strip():
            return jsonify({
                "status": "error",
                "message": f"{field} is required"
            }), 400

    reference_id = "PG" + uuid.uuid4().hex[:8].upper()

    # Generate actual ML predictions
    prediction = predict_complaint(data)
    print("POWERGUARD AI RESULT:", prediction, flush=True)

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Save complaint details
        query = """
        INSERT INTO complaints
        (user_id, reference_id, name, mobile, email, district,
         complaint_type, address, description)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """

        values = (
            get_jwt_identity(),
            reference_id,
            data["name"],
            data["mobile"],
            data.get("email", ""),
            data["district"],
            data["complaintType"],
            data["address"],
            data["description"]
        )

        cursor.execute(query, values)

        complaint_id = cursor.lastrowid

        # Save AI prediction

        prediction_query = """
             INSERT INTO complaint_ai_predictions
            (
                complaint_id,
                predicted_category,
                category_confidence,
                suggested_office,
                office_confidence,
                estimated_resolution_hours,
                estimated_resolution_days,
                safety_priority,
                deadline_risk,
                reason,
                model_type,
                metadata_complete,
                review_required,
                sla_deadline,
                sla_message,
                sla_priority
            )
            VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, %s
            )
        """

        prediction_values = (
            complaint_id,
        prediction["predicted_category"],
        prediction["category_confidence"],
        prediction["suggested_office"],
        prediction["office_confidence"],
        prediction["estimated_resolution_hours"],
        prediction["estimated_resolution_days"],
        prediction["safety_priority"],
        prediction["deadline_risk"],
        prediction["reason"],
        prediction["model_type"],
        prediction["metadata_complete"],
        prediction["review_required"],
        prediction.get("sla_deadline"),
        prediction.get("sla_message"),
        prediction.get("sla_priority", "NORMAL")
    )

        cursor.execute(prediction_query, prediction_values)

        connection.commit()
        create_admin_notification(
    title="New Complaint Received",
    message=f"New complaint {reference_id} has been submitted by a consumer.",
    notification_type="info",
    complaint_id=cursor.lastrowid
)
        create_admin_notification(
    title="Complaint Assigned",
    message=f"Complaint ID {complaint_id} has been assigned to an officer.",
    notification_type="info",
    complaint_id=complaint_id
)

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Complaint submitted successfully",
            "reference_id": reference_id,
            "prediction": prediction
        }), 201

    except mysql.connector.Error as error:
        print("COMPLAINT DATABASE ERROR:", repr(error))

        if connection:
            connection.rollback()

        if cursor:
            cursor.close()

        if connection:
            connection.close()

        return jsonify({
            "status": "error",
            "message": "Database error. Please try again."
        }), 500



@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")).strip()
    mobile = str(data.get("mobile", "")).strip()

    if not name or not email or not password:
        return jsonify({
            "status": "error",
            "message": "Name, email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "status": "error",
            "message": "Password must contain at least 8 characters"
        }), 400

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            cursor.close()
            connection.close()
            return jsonify({
                "status": "error",
                "message": "Email already registered"
            }), 409

        password_hash = generate_password_hash(password)

        cursor.execute("""
            INSERT INTO users (name, email, mobile, password_hash, role)
            VALUES (%s, %s, %s, %s, 'consumer')
        """, (name, email, mobile, password_hash))

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Consumer registered successfully"
        }), 201

    except mysql.connector.Error as error:
        print("REGISTRATION DATABASE ERROR:", repr(error))

        return jsonify({
            "status": "error",
            "message": "Registration failed. Please try again."
        }), 500

@app.route("/api/admin/create-officer", methods=["POST"])
@jwt_required()
def create_officer():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")).strip()
    mobile = str(data.get("mobile", "")).strip()

    if not name or not email or not password or not mobile:
        return jsonify({
            "status": "error",
            "message": "All fields are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "status": "error",
            "message": "Password must contain at least 8 characters"
        }), 400

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            cursor.close()
            connection.close()

            return jsonify({
                "status": "error",
                "message": "Email already registered"
            }), 409

        password_hash = generate_password_hash(password)

        cursor.execute("""
            INSERT INTO users
            (name, email, mobile, password_hash, role, is_active)
            VALUES (%s, %s, %s, %s, 'officer', 1)
        """, (name, email, mobile, password_hash))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Officer account created successfully"
        }), 201

    except mysql.connector.Error as e:
        print("Create officer error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to create officer account"
        }), 500


@app.route("/api/admin/create-admin", methods=["POST"])
@jwt_required()
def create_admin():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")).strip()
    mobile = str(data.get("mobile", "")).strip()

    if not name or not email or not password or not mobile:
        return jsonify({
            "status": "error",
            "message": "All fields are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "status": "error",
            "message": "Password must contain at least 8 characters"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            return jsonify({
                "status": "error",
                "message": "Email already registered"
            }), 409

        password_hash = generate_password_hash(password)

        cursor.execute("""
            INSERT INTO users
            (name, email, mobile, password_hash, role, is_active)
            VALUES (%s, %s, %s, %s, 'admin', 1)
        """, (name, email, mobile, password_hash))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Admin account created successfully"
        }), 201

    except mysql.connector.Error as e:
        if connection:
            connection.rollback()

        print("Create admin error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to create admin account"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")).strip()
    requested_role = str(data.get("role", "")).strip().lower()

    if not email or not password or requested_role not in [
        "consumer", "officer", "admin"
    ]:
        return jsonify({
            "status": "error",
            "message": "Valid email, password and role are required"
        }), 400

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, name, email, password_hash, role, is_active
            FROM users
            WHERE email = %s
        """, (email,))



        user = cursor.fetchone()
        print("LOGIN DIAGNOSTIC:", {
    "user_found": bool(user),
    "active": bool(user["is_active"]) if user else None,
    "database_role": user["role"] if user else None,
    "requested_role": requested_role,
    "role_match": user["role"] == requested_role if user else None,
    "password_match": check_password_hash(
        user["password_hash"], password
    ) if user else None
})
        cursor.close()
        connection.close()

        if (
            not user
            or not user["is_active"]
            or user["role"] != requested_role
            or not check_password_hash(user["password_hash"], password)
        ):
            return jsonify({
                "status": "error",
                "message": "Invalid email, password or account type"
            }), 401

        access_token = create_access_token(
            identity=str(user["id"]),
            additional_claims={"role": user["role"]}
        )

        return jsonify({
            "status": "success",
            "message": "Login successful",
            "token": access_token,
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "role": user["role"]
            }
        }), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        print("LOGIN ERROR:", repr(e))

    return jsonify({
        "status": "error",
        "message": "Login failed"
    }), 500



@app.route("/api/my-complaints", methods=["GET"])
@jwt_required()
def get_my_complaints():
    user_id = get_jwt_identity()

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                id, reference_id, district, complaint_type,
                description, status, created_at
            FROM complaints
            WHERE user_id = %s
            ORDER BY created_at DESC
        """, (user_id,))

        complaints = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "complaints": complaints
        }), 200

    except mysql.connector.Error:
        return jsonify({
            "status": "error",
            "message": "Unable to fetch complaints"
        }), 500

@app.route("/api/track-complaint", methods=["POST"])
def track_complaint():
    try:
        data = request.get_json(silent=True) or {}

        reference_id = (data.get("reference_id") or "").strip()
        mobile = (data.get("mobile") or "").strip()

        if not reference_id or not mobile:
            return jsonify({
                "status": "error",
                "message": "Complaint reference number and mobile number are required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                reference_id,
                complaint_type,
                district,
                status,
                created_at
            FROM complaints
            WHERE reference_id = %s
              AND mobile = %s
            LIMIT 1
        """, (reference_id, mobile))

        complaint = cursor.fetchone()

        cursor.close()
        connection.close()

        if not complaint:
            return jsonify({
                "status": "error",
                "message": "No complaint found. Please check your reference number and mobile number."
            }), 404

        return jsonify({
            "status": "success",
            "complaint": complaint
        }), 200

    except mysql.connector.Error as error:
        print("TRACK COMPLAINT DATABASE ERROR:", error, flush=True)
        return jsonify({
            "status": "error",
            "message": "Unable to track complaint due to a database error"
        }), 500

    except Exception as error:
        print("TRACK COMPLAINT ERROR:", error, flush=True)
        return jsonify({
            "status": "error",
            "message": "Unable to track complaint"
        }), 500


@app.route("/api/officer/complaints", methods=["GET"])
@jwt_required()
def get_officer_complaints():
    user_id = get_jwt_identity()
    claims = get_jwt()

    if claims.get("role") != "officer":
        return jsonify({
            "status": "error",
            "message": "Officer access only"
        }), 403

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)


        cursor.execute("""
            SELECT
                c.id,
                c.reference_id,
                c.name,
                c.mobile,
                c.district,
                c.complaint_type,
                c.address,
                c.description,
                c.status,
                c.created_at,
                p.predicted_category,
                p.category_confidence,
                p.suggested_office,
                p.office_confidence,
                p.estimated_resolution_hours,
                p.estimated_resolution_days,
                p.safety_priority,
                p.deadline_risk,
                p.reason,
                p.review_required,
                p.sla_deadline,
                p.sla_message,
                p.sla_priority
            FROM complaints c
            LEFT JOIN complaint_ai_predictions p
                ON c.id = p.complaint_id
            WHERE c.assigned_officer_id = %s
            ORDER BY c.created_at DESC
        """, (user_id,))

        complaints = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "complaints": complaints
        }), 200

    except mysql.connector.Error as e:
        print("OFFICER COMPLAINT ERROR:", repr(e))
        return jsonify({
            "status": "error",
            "message": "Unable to fetch officer complaints"
        }), 500


@app.route("/api/officer/update-status", methods=["PUT"])
@jwt_required()
def update_officer_complaint_status():
    claims = get_jwt()
    user_id = get_jwt_identity()

    if claims.get("role") != "officer":
        return jsonify({
            "status": "error",
            "message": "Officer access only"
        }), 403

    data = request.get_json(silent=True) or {}

    complaint_id = data.get("complaint_id")
    new_status = str(data.get("status", "")).strip()

    allowed_statuses = ["In Progress", "Resolved"]

    if not complaint_id or new_status not in allowed_statuses:
        return jsonify({
            "status": "error",
            "message": "Invalid complaint ID or status"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Verify that this complaint belongs to the logged-in officer
        cursor.execute("""
            SELECT id, status
            FROM complaints
            WHERE id = %s AND assigned_officer_id = %s
        """, (complaint_id, user_id))

        complaint = cursor.fetchone()

        if not complaint:
            return jsonify({
                "status": "error",
                "message": "Complaint not found or not assigned to you"
            }), 404

        if complaint[1] not in ["Assigned", "In Progress"]:
            return jsonify({
                "status": "error",
                "message": "This complaint cannot be updated from its current status"
            }), 400

        cursor.execute("""
            UPDATE complaints
            SET status = %s
            WHERE id = %s AND assigned_officer_id = %s
        """, (new_status, complaint_id, user_id))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Complaint status updated successfully",
            "new_status": new_status
        }), 200

    except mysql.connector.Error as error:
        if connection:
            connection.rollback()

        print("OFFICER STATUS UPDATE ERROR:", repr(error))

        return jsonify({
            "status": "error",
            "message": "Unable to update complaint status"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/admin/complaints", methods=["GET"])
@jwt_required()
def get_admin_complaints():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)


        cursor.execute("""
            SELECT
                c.id,
                c.reference_id,
                c.name,
                c.mobile,
                c.district,
                c.complaint_type,
                c.description,
                c.status,
                c.assigned_officer_id,
                c.created_at,
                p.predicted_category,
                p.category_confidence,
                p.suggested_office,
                p.office_confidence,
                p.estimated_resolution_hours,
                p.estimated_resolution_days,
                p.safety_priority,
                p.deadline_risk,
                p.reason,
                p.review_required,
                p.sla_deadline,
                p.sla_message,
                p.sla_priority
            FROM complaints c
            LEFT JOIN complaint_ai_predictions p
                ON c.id = p.complaint_id
            ORDER BY c.created_at DESC
        """)
        complaints = cursor.fetchall()

        cursor.execute("""
            SELECT id, name, email
            FROM users
            WHERE role = 'officer' AND is_active = TRUE
            ORDER BY name
        """)
        officers = cursor.fetchall()


        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "complaints": complaints,
            "officers": officers
        }), 200

    except mysql.connector.Error as e:
        print("ADMIN COMPLAINT ERROR:", repr(e))
        return jsonify({
            "status": "error",
            "message": "Unable to load admin data"
        }), 500


@app.route("/api/admin/analytics", methods=["GET"])
@jwt_required()
def get_admin_analytics():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # 1. Complaint distribution by category
        cursor.execute("""
            SELECT complaint_type AS category,
                   COUNT(*) AS total
            FROM complaints
            GROUP BY complaint_type
            ORDER BY total DESC
        """)
        category_stats = cursor.fetchall()

        # 2. Complaint distribution by status
        cursor.execute("""
            SELECT status, COUNT(*) AS total
            FROM complaints
            GROUP BY status
            ORDER BY total DESC
        """)
        status_stats = cursor.fetchall()

        # 3. District-wise complaint statistics
        cursor.execute("""
            SELECT district, COUNT(*) AS total
            FROM complaints
            GROUP BY district
            ORDER BY total DESC
        """)
        district_stats = cursor.fetchall()

        # 4. Officer workload
        cursor.execute("""
            SELECT
                u.id AS officer_id,
                u.name AS officer_name,
                COUNT(c.id) AS assigned_complaints,
                SUM(CASE WHEN LOWER(c.status) = 'resolved'
                    THEN 1 ELSE 0 END) AS resolved_complaints,
                SUM(CASE WHEN LOWER(c.status) = 'in progress'
                    THEN 1 ELSE 0 END) AS in_progress_complaints
            FROM users u
            LEFT JOIN complaints c
                ON c.assigned_officer_id = u.id
            WHERE u.role = 'officer'
              AND u.is_active = TRUE
            GROUP BY u.id, u.name
            ORDER BY assigned_complaints DESC
        """)
        officer_stats = cursor.fetchall()

        # 5. Safety priority statistics
        cursor.execute("""
            SELECT
                COALESCE(p.safety_priority, 'NOT AVAILABLE') AS priority,
                COUNT(*) AS total
            FROM complaints c
            LEFT JOIN complaint_ai_predictions p
                ON c.id = p.complaint_id
            GROUP BY p.safety_priority
            ORDER BY total DESC
        """)
        safety_stats = cursor.fetchall()

        return jsonify({
            "status": "success",
            "category_stats": category_stats,
            "status_stats": status_stats,
            "district_stats": district_stats,
            "officer_stats": officer_stats,
            "safety_stats": safety_stats
        }), 200

    except mysql.connector.Error as error:
        print("ADMIN ANALYTICS ERROR:", repr(error))

        return jsonify({
            "status": "error",
            "message": "Unable to load analytics"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/admin/assign-complaint", methods=["POST"])
@jwt_required()
def assign_complaint():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    data = request.get_json(silent=True) or {}
    complaint_id = data.get("complaint_id")
    officer_id = data.get("officer_id")

    if not complaint_id or not officer_id:
        return jsonify({
            "status": "error",
            "message": "Complaint and officer are required"
        }), 400

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id FROM users
            WHERE id = %s AND role = 'officer' AND is_active = TRUE
        """, (officer_id,))
        officer = cursor.fetchone()

        if not officer:
            cursor.close()
            connection.close()
            return jsonify({
                "status": "error",
                "message": "Invalid or inactive officer"
            }), 404

        cursor.execute("""
            SELECT id FROM complaints WHERE id = %s
        """, (complaint_id,))
        complaint = cursor.fetchone()

        if not complaint:
            cursor.close()
            connection.close()
            return jsonify({
                "status": "error",
                "message": "Complaint not found"
            }), 404

        cursor.execute("""
            UPDATE complaints
            SET assigned_officer_id = %s,
                status = 'Assigned'
            WHERE id = %s
        """, (officer_id, complaint_id))

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Complaint assigned successfully"
        }), 200

    except mysql.connector.Error as e:
        print("ASSIGN COMPLAINT ERROR:", repr(e))
        return jsonify({
            "status": "error",
            "message": "Unable to assign complaint"
        }), 500

@app.route("/api/admin/users", methods=["GET"])
@jwt_required()
def get_admin_users():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                mobile,
                role,
                is_active,
                created_at
            FROM users
            WHERE role = 'consumer'
            ORDER BY created_at DESC
        """)

        users = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "users": users
        }), 200

    except Exception as e:
        print("Admin users error:", str(e))
        return jsonify({
            "status": "error",
            "message": "Unable to load users"
        }), 500
@app.route("/api/admin/users/<int:user_id>/status", methods=["PUT"])
@jwt_required()
def update_consumer_status(user_id):
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    data = request.get_json() or {}
    is_active = data.get("is_active")

    if not isinstance(is_active, bool):
        return jsonify({
            "status": "error",
            "message": "Valid account status is required"
        }), 400

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE users
            SET is_active = %s
            WHERE id = %s AND role = 'consumer'
        """, (is_active, user_id))

        if cursor.rowcount == 0:
            connection.rollback()
            return jsonify({
                "status": "error",
                "message": "Consumer account not found"
            }), 404

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Consumer account status updated"
        }), 200

    except Exception as e:
        print("Update consumer status error:", str(e))
        return jsonify({
            "status": "error",
            "message": "Unable to update account status"
        }), 500
@app.route("/api/admin/officers", methods=["GET"])
@jwt_required()
def get_admin_officers():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                mobile,
                role,
                is_active,
                created_at
            FROM users
            WHERE role = 'officer'
            ORDER BY created_at DESC
        """)

        officers = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "officers": officers
        }), 200

    except Exception as e:
        print("Admin officers error:", str(e))
        return jsonify({
            "status": "error",
            "message": "Unable to load officers"
        }), 500
@app.route("/api/admin/officers/<int:officer_id>/status", methods=["PUT"])
@jwt_required()
def update_officer_status(officer_id):
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    data = request.get_json(silent=True) or {}
    is_active = data.get("is_active")

    if not isinstance(is_active, bool):
        return jsonify({
            "status": "error",
            "message": "Valid account status is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM users WHERE id = %s AND role = 'officer'",
            (officer_id,)
        )
        officer = cursor.fetchone()

        if not officer:
            return jsonify({"status": "error", "message": "Officer not found"}), 404

        cursor.execute(
            "UPDATE users SET is_active = %s WHERE id = %s AND role = 'officer'",
            (1 if is_active else 0, officer_id)
        )
        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Officer account status updated successfully"
        }), 200

    except mysql.connector.Error as e:
        connection.rollback()
        print("Officer status error:", str(e))
        return jsonify({"status": "error", "message": "Unable to update officer status"}), 500

    finally:
        cursor.close()
        connection.close()
@app.route("/api/admin/officers/<int:officer_id>", methods=["DELETE"])
@jwt_required()
def delete_officer(officer_id):
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT id FROM users WHERE id = %s AND role = 'officer'",
            (officer_id,)
        )
        officer = cursor.fetchone()

        if not officer:
            return jsonify({"status": "error", "message": "Officer not found"}), 404


        cursor.execute(
            "DELETE FROM users WHERE id = %s AND role = 'officer'",
            (officer_id,)
        )
        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Officer removed successfully"
        }), 200

    except mysql.connector.Error as e:
        connection.rollback()
        print("Delete officer error:", str(e))
        return jsonify({"status": "error", "message": "Unable to remove officer"}), 500

    finally:
        cursor.close()
        connection.close()
@app.route("/api/admin/profile", methods=["GET"])
@jwt_required()
def get_admin_profile():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    try:
        admin_id = get_jwt_identity()

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, name, email, mobile, role, created_at
            FROM users
            WHERE id = %s AND role = 'admin'
        """, (admin_id,))

        admin = cursor.fetchone()

        cursor.close()
        connection.close()

        if not admin:
            return jsonify({"status": "error", "message": "Admin not found"}), 404

        if admin.get("created_at"):
            admin["created_at"] = admin["created_at"].isoformat()

        return jsonify({"status": "success", "admin": admin}), 200

    except Exception as e:
        print("Admin profile error:", str(e))
        return jsonify({"status": "error", "message": "Unable to load profile"}), 500
@app.route("/api/admin/change-password", methods=["PUT"])
@jwt_required()
def change_admin_password():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"status": "error", "message": "Admin access only"}), 403

    data = request.get_json(silent=True) or {}

    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))

    if not current_password or not new_password:
        return jsonify({
            "status": "error",
            "message": "Both passwords are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "status": "error",
            "message": "New password must contain at least 8 characters"
        }), 400

    connection = None
    cursor = None

    try:
        admin_id = get_jwt_identity()

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT password_hash
            FROM users
            WHERE id = %s AND role = 'admin'
        """, (admin_id,))

        admin = cursor.fetchone()

        if not admin:
            return jsonify({"status": "error", "message": "Admin not found"}), 404

        if not check_password_hash(admin["password_hash"], current_password):
            return jsonify({
                "status": "error",
                "message": "Current password is incorrect"
            }), 401

        new_hash = generate_password_hash(new_password)

        cursor.execute("""
            UPDATE users
            SET password_hash = %s
            WHERE id = %s AND role = 'admin'
        """, (new_hash, admin_id))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Password changed successfully"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("Change admin password error:", str(e))
        return jsonify({
            "status": "error",
            "message": "Unable to change password"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

@app.route("/api/admin/export-reports", methods=["GET"])
@jwt_required()
def export_admin_reports():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({
            "status": "error",
            "message": "Admin access only"
        }), 403

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                c.reference_id,
                c.district,
                c.complaint_type,
                c.status,
                u.name AS assigned_officer,
                c.created_at
            FROM complaints c
            LEFT JOIN users u
                ON c.assigned_officer_id = u.id
                AND u.role = 'officer'
            ORDER BY c.created_at DESC
        """)

        complaints = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Complaint Reference",
            "District",
            "Complaint Type",
            "Status",
            "Assigned Officer",
            "Submitted Date"
        ])

        for complaint in complaints:
            created_at = complaint.get("created_at")

            writer.writerow([
                complaint.get("reference_id", ""),
                complaint.get("district", ""),
                complaint.get("complaint_type", ""),
                complaint.get("status", ""),
                complaint.get("assigned_officer") or "Unassigned",
                created_at.strftime("%Y-%m-%d %H:%M:%S")
                if created_at else ""
            ])

        return Response(
            output.getvalue(),
            mimetype="text/csv",
            headers={
                "Content-Disposition":
                    "attachment; filename=powerguard_complaint_report.csv"
            }
        )

    except Exception as e:
        print("Admin report export error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to export report"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()

# ================= ADMIN NOTIFICATIONS =================

@app.route("/api/admin/notifications", methods=["GET"])
@jwt_required()
def get_admin_notifications():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"message": "Admin access required"}), 403

    connection = None
    cursor = None

    try:
        admin_id = int(get_jwt_identity())

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                id,
                complaint_id,
                title,
                message,
                notification_type,
                is_read,
                created_at
            FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
        """, (admin_id,))

        notifications = cursor.fetchall()

        for notification in notifications:
            if notification.get("created_at"):
                notification["created_at"] = notification["created_at"].isoformat()

        cursor.execute("""
            SELECT COUNT(*) AS unread_count
            FROM notifications
            WHERE user_id = %s AND is_read = 0
        """, (admin_id,))

        unread_count = cursor.fetchone()["unread_count"]

        return jsonify({
            "status": "success",
            "notifications": notifications,
            "unread_count": unread_count
        }), 200

    except Exception as e:
        print("Admin notifications error:", str(e))
        return jsonify({"message": "Unable to load notifications"}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/admin/notifications/<int:notification_id>/read", methods=["PUT"])
@jwt_required()
def mark_admin_notification_read(notification_id):
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"message": "Admin access required"}), 403

    connection = None
    cursor = None

    try:
        admin_id = int(get_jwt_identity())

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE notifications
            SET is_read = 1
            WHERE id = %s AND user_id = %s
        """, (notification_id, admin_id))

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Notification not found"}), 404

        return jsonify({
            "status": "success",
            "message": "Notification marked as read"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()
        print("Mark notification read error:", str(e))
        return jsonify({"message": "Unable to update notification"}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/admin/notifications/read-all", methods=["PUT"])
@jwt_required()
def mark_all_admin_notifications_read():
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"message": "Admin access required"}), 403

    connection = None
    cursor = None

    try:
        admin_id = int(get_jwt_identity())

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE notifications
            SET is_read = 1
            WHERE user_id = %s AND is_read = 0
        """, (admin_id,))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "All notifications marked as read"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()
        print("Mark all notifications read error:", str(e))
        return jsonify({"message": "Unable to update notifications"}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.route("/api/admin/notifications/<int:notification_id>", methods=["DELETE"])
@jwt_required()
def delete_admin_notification(notification_id):
    claims = get_jwt()

    if claims.get("role") != "admin":
        return jsonify({"message": "Admin access required"}), 403

    connection = None
    cursor = None

    try:
        admin_id = int(get_jwt_identity())

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            DELETE FROM notifications
            WHERE id = %s AND user_id = %s
        """, (notification_id, admin_id))

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Notification not found"}), 404

        return jsonify({
            "status": "success",
            "message": "Notification deleted"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()
        print("Delete notification error:", str(e))
        return jsonify({"message": "Unable to delete notification"}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
