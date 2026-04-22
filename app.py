import os
import sqlite3
import re
import cv2
import numpy as np
import uuid
import torch
from datetime import datetime
from functools import wraps
from transformers import GPT2LMHeadModel, GPT2Tokenizer
import torch.nn.functional as F
from flask import Flask, request, jsonify, render_template, redirect, url_for, session, g
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    SiglipForImageClassification,
    AutoImageProcessor
)
from PIL import Image
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

# ----------------------------
# FLASK SETUP
# ----------------------------

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "realitycheck.db")

app.secret_key = os.environ.get("FLASK_SECRET_KEY", "realitycheck-dev-secret")

MODEL_DIR = os.path.join(BASE_DIR, "models")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")

os.makedirs(os.path.join(UPLOAD_DIR, "images"), exist_ok=True)
os.makedirs(os.path.join(UPLOAD_DIR, "videos"), exist_ok=True)


def get_db():

    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row

    return g.db


@app.teardown_appcontext
def close_db(exception):

    db = g.pop("db", None)

    if db is not None:
        db.close()


def init_db():

    db = get_db()

    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS analysis_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            content_type TEXT NOT NULL,
            ai_probability REAL NOT NULL,
            input_excerpt TEXT,
            file_name TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """
    )

    db.commit()


def get_current_user_id():

    user_id = session.get("user_id")

    if isinstance(user_id, int):
        return user_id

    return None


def login_required(view_func):

    @wraps(view_func)
    def wrapped_view(*args, **kwargs):
        if not get_current_user_id():
            return redirect(url_for("login"))
        return view_func(*args, **kwargs)

    return wrapped_view


def save_analysis_history(user_id, content_type, ai_probability, input_excerpt=None, file_name=None):

    if not user_id:
        return

    db = get_db()

    excerpt = (input_excerpt or "").strip()

    db.execute(
        """
        INSERT INTO analysis_history (
            user_id,
            content_type,
            ai_probability,
            input_excerpt,
            file_name,
            created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            content_type,
            float(ai_probability),
            excerpt[:280] if excerpt else None,
            (file_name or "").strip()[:200] if file_name else None,
            datetime.utcnow().isoformat(),
        ),
    )

    db.commit()


@app.context_processor
def inject_auth_state():

    return {
        "is_authenticated": bool(get_current_user_id()),
        "auth_email": session.get("user_email", ""),
    }


with app.app_context():
    init_db()

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ----------------------------
#     LOAD TEXT MODEL
# ----------------------------

print("Loading perplexity model...")

ppl_tokenizer = GPT2Tokenizer.from_pretrained("gpt2")
ppl_model = GPT2LMHeadModel.from_pretrained("gpt2")

ppl_model.to(device)
ppl_model.eval()

print("Perplexity model loaded.")

print("Loading text model...")

text_tokenizer = AutoTokenizer.from_pretrained(
    os.path.join(MODEL_DIR, "text_model")
)

text_model = AutoModelForSequenceClassification.from_pretrained(
    os.path.join(MODEL_DIR, "text_model")
)

text_model.to(device)
text_model.eval()

print("Text model loaded.")

# ----------------------------
# LOAD IMAGE MODEL
# ----------------------------

print("Loading image detection model...")

image_model = SiglipForImageClassification.from_pretrained(
    os.path.join(MODEL_DIR, "image_model")
)

image_processor = AutoImageProcessor.from_pretrained(
    os.path.join(MODEL_DIR, "image_model")
)

image_model.to(device)
image_model.eval()

print("Image model loaded.")

# ----------------------------
# PAGE ROUTES
# ----------------------------

@app.route("/")
def home():
    return render_template("home.html")


@app.route("/login", methods=["GET", "POST"])
def login():

    status_message = None
    status_type = "info"
    email_value = ""
    active_tab = request.args.get("tab", "login")

    if request.method == "POST":
        active_tab = request.form.get("auth_mode", "login")
        if active_tab not in {"login", "signup"}:
            active_tab = "login"

        email_value = request.form.get("email", "").strip()
        password_value = request.form.get("password", "").strip()
        confirm_password_value = request.form.get("confirm_password", "").strip()

        if not email_value or not password_value:
            status_message = "Please enter both an email address and a password."
            status_type = "error"
        elif "@" not in email_value:
            status_message = "Please enter a valid email address."
            status_type = "error"
        elif active_tab == "signup" and not re.search(r"[A-Z]", password_value):
            status_message = "Password must include at least one uppercase letter."
            status_type = "error"
        elif active_tab == "signup" and not re.search(r"[^a-zA-Z0-9]", password_value):
            status_message = "Password must include at least one special character."
            status_type = "error"
        elif active_tab == "signup" and password_value != confirm_password_value:
            status_message = "Passwords do not match. Please try again."
            status_type = "error"
        else:
            db = get_db()

            if active_tab == "signup":
                existing_user = db.execute(
                    "SELECT id FROM users WHERE email = ?",
                    (email_value.lower(),),
                ).fetchone()

                if existing_user:
                    status_message = "An account with this email already exists."
                    status_type = "error"
                else:
                    password_hash = generate_password_hash(password_value)

                    db.execute(
                        """
                        INSERT INTO users (email, password_hash, created_at)
                        VALUES (?, ?, ?)
                        """,
                        (email_value.lower(), password_hash, datetime.utcnow().isoformat()),
                    )
                    db.commit()

                    created_user = db.execute(
                        "SELECT id, email FROM users WHERE email = ?",
                        (email_value.lower(),),
                    ).fetchone()

                    session["user_id"] = int(created_user["id"])
                    session["user_email"] = created_user["email"]
                    return redirect(url_for("profile_page"))
            else:
                user = db.execute(
                    "SELECT id, email, password_hash FROM users WHERE email = ?",
                    (email_value.lower(),),
                ).fetchone()

                if user and check_password_hash(user["password_hash"], password_value):
                    session["user_id"] = int(user["id"])
                    session["user_email"] = user["email"]
                    return redirect(url_for("profile_page"))
                else:
                    status_message = "Invalid email or password."
                    status_type = "error"

    return render_template(
        "login.html",
        status_message=status_message,
        status_type=status_type,
        email_value=email_value,
        active_tab=active_tab,
    )


@app.route("/logout")
def logout():

    session.pop("user_id", None)
    session.pop("user_email", None)

    return redirect(url_for("login"))


@app.route("/profile")
@login_required
def profile_page():

    user_id = get_current_user_id()
    db = get_db()

    user = db.execute(
        """
        SELECT id, email, created_at
        FROM users
        WHERE id = ?
        """,
        (user_id,),
    ).fetchone()

    if not user:
        session.pop("user_id", None)
        session.pop("user_email", None)
        return redirect(url_for("login"))

    summary_rows = db.execute(
        """
        SELECT content_type, COUNT(*) AS total
        FROM analysis_history
        WHERE user_id = ?
        GROUP BY content_type
        """,
        (user_id,),
    ).fetchall()

    recent_history = db.execute(
        """
        SELECT content_type, ai_probability, input_excerpt, file_name, created_at
        FROM analysis_history
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 8
        """,
        (user_id,),
    ).fetchall()

    summary_map = {"text": 0, "image": 0, "video": 0}
    for row in summary_rows:
        summary_map[row["content_type"]] = row["total"]

    return render_template(
        "profile.html",
        user=user,
        summary_map=summary_map,
        recent_history=recent_history,
    )


@app.route("/history")
@login_required
def history_page():

    user_id = get_current_user_id()
    db = get_db()

    history_rows = db.execute(
        """
        SELECT id, content_type, ai_probability, input_excerpt, file_name, created_at
        FROM analysis_history
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 250
        """,
        (user_id,),
    ).fetchall()

    return render_template("history.html", history_rows=history_rows)


@app.route("/text")
def text_page():
    return render_template("text.html")

@app.route("/image")
def image_page():
    return render_template("image.html")

@app.route("/video")
def video_page():
    return render_template("video.html")

# ----------------------------
# TEXT API
# ----------------------------

def split_text_segments(text, segment_size=120):

    words = text.split()

    segments = []

    for i in range(0, len(words), segment_size):

        segment = " ".join(words[i:i+segment_size])

        if len(segment.strip()) > 20:
            segments.append(segment)

    return segments

def calculate_perplexity(text):

    encodings = ppl_tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        max_length=512
    ).to(device)

    with torch.no_grad():

        outputs = ppl_model(**encodings, labels=encodings["input_ids"])

        loss = outputs.loss

    perplexity = torch.exp(loss).item()

    return perplexity

@app.route("/api/analyze-text", methods=["POST"])
def analyze_text():

    data = request.get_json()

    if not data or "text" not in data:
        return jsonify({"error": "No text provided"}), 400

    text = data["text"].strip()

    if len(text) < 20:
        return jsonify({"error": "Text too short"}), 400

    segments = split_text_segments(text)

    probabilities = []

    for segment in segments:

        inputs = text_tokenizer(
            segment,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=512
        ).to(device)

        with torch.no_grad():
            outputs = text_model(**inputs)

        probs = F.softmax(outputs.logits, dim=1)

        ai_prob = probs[0][1].item()

        # classifier probability
        classifier_score = ai_prob

        # perplexity score
        ppl = calculate_perplexity(segment)

        # normalize perplexity (lower = more AI-like)
        ppl_score = 1 / (1 + ppl)

        # combined score
        combined_score = (classifier_score * 0.7) + (ppl_score * 0.3)

        probabilities.append(combined_score)

    # average probability across segments
    final_ai_probability = sum(probabilities) / len(probabilities)
    ai_probability_percent = round(final_ai_probability * 100, 2)

    save_analysis_history(
        get_current_user_id(),
        "text",
        ai_probability_percent,
        input_excerpt=text,
    )

    return jsonify({
        "ai_probability": ai_probability_percent
    })

# ----------------------------
# IMAGE API (NEW MODEL)
# ----------------------------

@app.route("/api/analyze-image", methods=["POST"])
def analyze_image():

    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]
    original_name = secure_filename(file.filename or "uploaded_image")

    filename = str(uuid.uuid4()) + ".png"
    filepath = os.path.join(UPLOAD_DIR, "images", filename)
    file.save(filepath)

    image = Image.open(filepath).convert("RGB")

    inputs = image_processor(
        images=image,
        return_tensors="pt"
    ).to(device)

    with torch.no_grad():
        outputs = image_model(**inputs)

    probs = torch.nn.functional.softmax(outputs.logits, dim=1)[0]

    
    ai_prob = probs[0].item()
    real_prob = (probs[2] + probs[1]).item()

    ai_percentage = round(ai_prob * 100, 2)

    save_analysis_history(
        get_current_user_id(),
        "image",
        ai_percentage,
        file_name=original_name,
    )

    return jsonify({
        "ai_probability": ai_percentage
    })

# ----------------------------
# VIDEO API (Placeholder)
# ----------------------------

def extract_frames(video_path, frame_skip=30):

    cap = cv2.VideoCapture(video_path)

    frames = []
    frame_id = 0

    while cap.isOpened():

        ret, frame = cap.read()

        if not ret:
            break

        if frame_id % frame_skip == 0:

            frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            frame = Image.fromarray(frame)

            frames.append(frame)

        frame_id += 1

    cap.release()

    return frames

@app.route("/api/analyze-video", methods=["POST"])
def analyze_video():

    if "video" not in request.files:
        return jsonify({"error": "No video uploaded"}), 400

    file = request.files["video"]

    original_name = secure_filename(file.filename or "")
    ext = os.path.splitext(original_name)[1].lower() or ".mp4"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(UPLOAD_DIR, "videos", filename)
    file.save(filepath)

    frames = extract_frames(filepath)

    if len(frames) == 0:
        return jsonify({"error": "Could not extract frames"}), 400

    probabilities = []

    for frame in frames:

        inputs = image_processor(
            images=frame,
            return_tensors="pt"
        ).to(device)

        with torch.no_grad():
            outputs = image_model(**inputs)

        probs = torch.softmax(outputs.logits, dim=1)[0]

        ai_prob = probs[0].item()

        probabilities.append(ai_prob)

    final_score = sum(probabilities) / len(probabilities)
    ai_percentage = round(final_score * 100, 2)

    save_analysis_history(
        get_current_user_id(),
        "video",
        ai_percentage,
        file_name=original_name,
    )

    return jsonify({
        "ai_probability": ai_percentage
    })


@app.route("/api/history", methods=["GET"])
def get_history():

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({"error": "Unauthorized"}), 401

    db = get_db()
    rows = db.execute(
        """
        SELECT id, content_type, ai_probability, input_excerpt, file_name, created_at
        FROM analysis_history
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 100
        """,
        (user_id,),
    ).fetchall()

    return jsonify({
        "history": [
            {
                "id": row["id"],
                "content_type": row["content_type"],
                "ai_probability": row["ai_probability"],
                "input_excerpt": row["input_excerpt"],
                "file_name": row["file_name"],
                "created_at": row["created_at"],
            }
            for row in rows
        ]
    })

if __name__ == "__main__":
    app.run(debug=True)