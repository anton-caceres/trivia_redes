from flask import Flask, render_template, request, jsonify
import random
import csv
import datetime
import os

app = Flask(__name__)

# Preguntas de ejemplo (podés agregar más)
TRIVIA_QUESTIONS = [
    {
        "id": 1,
        "category": "Geografía",
        "difficulty": "Fácil",
        "question": "¿Cuál es la capital de Francia?",
        "options": ["Madrid", "París", "Roma", "Berlín"],
        "answer_index": 1,
    },
    {
        "id": 2,
        "category": "Historia",
        "difficulty": "Media",
        "question": "¿En qué año llegó el hombre a la Luna?",
        "options": ["1969", "1975", "1955", "1980"],
        "answer_index": 0,
    },
    {
        "id": 3,
        "category": "Ciencia",
        "difficulty": "Fácil",
        "question": "¿Qué planeta es conocido como el planeta rojo?",
        "options": ["Marte", "Venus", "Júpiter", "Mercurio"],
        "answer_index": 0,
    },
    {
        "id": 4,
        "category": "Tecnología",
        "difficulty": "Media",
        "question": "¿Qué significa la sigla CPU?",
        "options": [
            "Central Process Unit",
            "Central Processing Unit",
            "Computer Personal Unit",
            "Control Processing Unit",
        ],
        "answer_index": 1,
    },
    {
        "id": 5,
        "category": "Deportes",
        "difficulty": "Fácil",
        "question": "¿Cuántos jugadores hay en un equipo de fútbol en cancha?",
        "options": ["9", "10", "11", "12"],
        "answer_index": 2,
    },
    {
        "id": 6,
        "category": "Arte",
        "difficulty": "Media",
        "question": "¿Quién pintó la Mona Lisa?",
        "options": [
            "Pablo Picasso",
            "Leonardo da Vinci",
            "Vincent van Gogh",
            "Claude Monet",
        ],
        "answer_index": 1,
    },
    {
        "id": 7,
        "category": "Geografía",
        "difficulty": "Media",
        "question": "¿Cuál es el río más largo del mundo?",
        "options": ["Nilo", "Amazonas", "Yangtsé", "Misisipi"],
        "answer_index": 1,
    },
    {
        "id": 8,
        "category": "Ciencia",
        "difficulty": "Difícil",
        "question": "¿Cuál es el elemento químico con el símbolo 'Au'?",
        "options": ["Plata", "Oro", "Aluminio", "Argón"],
        "answer_index": 1,
    },
]

SCORES_FILE = "scores.csv"


def save_score(player_name, score, total, client_ip, user_agent):
    """Guarda resultado en CSV para auditoría de red."""
    file_exists = os.path.isfile(SCORES_FILE)
    with open(SCORES_FILE, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(
                [
                    "timestamp",
                    "player_name",
                    "score",
                    "total",
                    "client_ip",
                    "user_agent",
                ]
            )
        writer.writerow(
            [
                datetime.datetime.now().isoformat(timespec="seconds"),
                player_name,
                score,
                total,
                client_ip,
                user_agent,
            ]
        )


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/questions")
def api_questions():
    """Devuelve un subconjunto aleatorio de preguntas."""
    amount = int(request.args.get("amount", 5))
    questions = random.sample(TRIVIA_QUESTIONS, min(amount, len(TRIVIA_QUESTIONS)))
    # No mandamos el índice de respuesta correcta al cliente
    client_questions = []
    for q in questions:
        client_questions.append(
            {
                "id": q["id"],
                "category": q["category"],
                "difficulty": q["difficulty"],
                "question": q["question"],
                "options": q["options"],
            }
        )
    return jsonify({"questions": client_questions})


@app.route("/api/submit", methods=["POST"])
def api_submit():
    """Recibe respuestas del jugador, calcula puntaje y lo registra."""
    data = request.get_json()
    player_name = data.get("playerName", "Anónimo")
    answers = data.get("answers", [])

    correct = 0
    total = len(answers)

    # Mapeo rápido id -> pregunta
    question_map = {q["id"]: q for q in TRIVIA_QUESTIONS}

    for ans in answers:
        qid = ans.get("questionId")
        selected = ans.get("selectedIndex")
        q = question_map.get(qid)
        if q and selected == q["answer_index"]:
            correct += 1

    client_ip = request.remote_addr
    user_agent = request.headers.get("User-Agent", "Unknown")

    save_score(player_name, correct, total, client_ip, user_agent)

    return jsonify(
        {
            "playerName": player_name,
            "score": correct,
            "total": total,
            "clientIp": client_ip,
            "userAgent": user_agent,
        }
    )


if __name__ == "__main__":
    # host=0.0.0.0 para que otras máquinas lo puedan ver
    app.run(host="0.0.0.0", port=8081, debug=True)
