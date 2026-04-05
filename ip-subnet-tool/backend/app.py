from flask import Flask, request, jsonify
from flask_cors import CORS
from subnet_logic import calculate_subnet, split_network, vlsm_allocation, check_overlap

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

@app.route('/api/calculate', methods=['POST'])
def api_calculate():
    """Calculate subnet details"""
    data = request.json
    ip_cidr = data.get('ip_cidr')
    
    if not ip_cidr:
        return jsonify({"success": False, "error": "IP/CIDR required"}), 400
    
    result = calculate_subnet(ip_cidr)
    return jsonify(result)

@app.route('/api/split', methods=['POST'])
def api_split():
    """Split network into subnets"""
    data = request.json
    ip_cidr = data.get('ip_cidr')
    num_subnets = data.get('num_subnets')
    
    if not ip_cidr or not num_subnets:
        return jsonify({"success": False, "error": "Missing parameters"}), 400
    
    result = split_network(ip_cidr, int(num_subnets))
    return jsonify(result)

@app.route('/api/vlsm', methods=['POST'])
def api_vlsm():
    """VLSM allocation"""
    data = request.json
    base_network = data.get('base_network')
    hosts = data.get('hosts', [])
    
    if not base_network or not hosts:
        return jsonify({"success": False, "error": "Missing parameters"}), 400
    
    result = vlsm_allocation(hosts, base_network)
    return jsonify(result)

@app.route('/api/overlap', methods=['POST'])
def api_overlap():
    """Check subnet overlap"""
    data = request.json
    subnet1 = data.get('subnet1')
    subnet2 = data.get('subnet2')
    
    result = check_overlap(subnet1, subnet2)
    return jsonify(result)

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)