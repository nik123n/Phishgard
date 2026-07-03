from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import json
import socket

app = Flask(__name__)
CORS(app)

# --- 1. CONFIGURATION ---
MODEL_PATH = os.environ.get('MODEL_PATH', 'phishing_model.pkl')
LOGS_PATH  = os.environ.get('LOGS_PATH',  'mock_network_logs.json')

# --- 2. LOAD RESOURCES ---
print("[AI] Attempting to load the AI Model...")
try:
    if os.path.exists(MODEL_PATH):
        model = joblib.load(MODEL_PATH)
        print("[AI] [OK] Real AI Model loaded!")
    else:
        model = None
        print("[AI] [WARN] 'phishing_model.pkl' not found. Running in Simulation Mode.")
except Exception as e:
    model = None
    print(f"[AI] [ERR] Could not load model: {e}")

# Load Mock Network Logs
network_logs = []
if os.path.exists(LOGS_PATH):
    try:
        with open(LOGS_PATH, 'r') as f:
            network_logs = json.load(f)
        print(f"[AI] [OK] Loaded {len(network_logs)} mock network logs.")
    except Exception as e:
        print(f"[AI] [ERR] Could not load mock network logs: {e}")
else:
    print("[AI] [WARN] 'mock_network_logs.json' not found. Network simulation limited.")

# --- 3. HELPER FUNCTIONS ---
def resolve_domain_to_ip(input_val):
    if not input_val:
        return None
    try:
        socket.inet_aton(input_val)
        return input_val
    except socket.error:
        try:
            ip = socket.gethostbyname(input_val)
            return ip
        except Exception:
            return input_val

def check_network_threats(ip_address):
    if not ip_address:
        return 0, None
    for log in network_logs:
        if log['ip'] == ip_address:
            if log['status'] == 'blocked':
                return 2, log
            elif log['status'] == 'safe':
                return 1, log
    return 0, None

def predict_phishing(text, model):
    if model:
        probabilities = model.predict_proba([text])[0]
        phishing_score = probabilities[1] * 100
        result = "Phishing" if phishing_score > 50 else "Safe"
        return result, phishing_score
    else:
        if "urgent" in text.lower() or "verify" in text.lower():
            return "Phishing", 85.0
        else:
            return "Safe", 10.0

# --- 4. ROUTES ---
@app.route('/', methods=['GET'])
def home():
    status = "Active (Real AI)" if model else "Active (Simulation Mode)"
    return jsonify({"status": status, "service": "PhishGuard AI"})

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok"})

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    email_text   = data.get('text', '')
    raw_sender_ip = data.get('sender_ip', None)

    if not email_text:
        return jsonify({"error": "No text provided"}), 400

    sender_ip = resolve_domain_to_ip(raw_sender_ip)
    content_result, content_score = predict_phishing(email_text, model)
    network_status, threat_log    = check_network_threats(sender_ip)
    content_score = round(content_score, 2)

    network_score  = 40.0
    forensic_alert = None
    analysis_text  = f"Analyzed {len(email_text.split())} words."
    ip_status    = 'unknown'
    threat_type  = ''
    threat_level = ''
    threat_source = ''

    if network_status == 2:
        network_score  = 100.0
        ip_status      = 'blocked'
        threat_type    = threat_log.get('threat_type', 'Unknown Threat')
        threat_level   = threat_log.get('threat_level', 'Unknown')
        threat_source  = threat_log.get('source', 'Unknown')
        forensic_alert = (
            f"CRITICAL: Sender IP {sender_ip} matched a known {threat_type} "
            f"[{threat_level} threat] — Source: {threat_source}."
        )
        analysis_text += f" Network Verification: FAILED ({threat_log['description']})."
    elif network_status == 1:
        network_score = 0.0
        ip_status     = 'safe'
        analysis_text += " Network Verification: SUCCESS (Verified Safe Sender)."
    elif sender_ip:
        network_score = 40.0
        ip_status     = 'unknown'
        extra_info = f"(Resolved from {raw_sender_ip})" if raw_sender_ip != sender_ip else ""
        analysis_text += f" Network Verification: CAUTION. IP {sender_ip} {extra_info} is not in the threat database — treat as unverified."

    if network_score >= 90:
        final_result = "Phishing"
        final_score  = 99.9
    elif content_score > 50:
        final_result = "Phishing"
        final_score  = content_score
    else:
        final_result = "Safe"
        final_score  = content_score

    return jsonify({
        "result":         final_result,
        "classification": final_result,
        "final_score":    final_score,
        "content_score":  content_score,
        "network_score":  network_score,
        "ip_status":      ip_status,
        "threat_type":    threat_type,
        "threat_level":   threat_level,
        "threat_source":  threat_source,
        "analysis":       analysis_text,
        "forensic_alert": forensic_alert
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    debug = os.environ.get('FLASK_ENV', 'production') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)
