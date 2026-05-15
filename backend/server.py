from flask import Flask, jsonify
from flask_cors import CORS
from risk_monitor import SupplyChainMonitor # Imports your previous logic
import os
from dotenv import load_dotenv
load_dotenv()
app = Flask(__name__)
CORS(app) # Allows the React frontend to talk to this Python backend

# Initialize your monitor
# Note: Add your API Key here if you have one, e.g., SupplyChainMonitor(api_key="...")
monitor = SupplyChainMonitor(api_key=os.getenv("d0a6fc5c17004a0d9351c58db675b94d"))

@app.route('/scan', methods=['GET'])
def scan_risks():
    print("Received request from Dashboard...")
    # 1. Run the analysis
    risks = monitor.analyze_risks()
    
    # 2. Return the results as JSON (data format React understands)
    return jsonify({
        "status": "success",
        "timestamp": "Now",
        "alerts": risks
    })

if __name__ == '__main__':
    print("Starting Python Server on port 5000...")
    app.run(debug=True, port=5000)