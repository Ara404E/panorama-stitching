import os
import uuid
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from stitcher import stitch_images

app = Flask(__name__)
CORS(app)  # Allow frontend to communicate with backend

# Setup folders for saving uploads and stitched results
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
RESULT_FOLDER = os.path.join(BASE_DIR, 'results')

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RESULT_FOLDER'] = RESULT_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB limit

@app.route('/api/stitch', methods=['POST'])
def stitch():
    if 'images' not in request.files:
        return jsonify({"error": "No images uploaded"}), 400
        
    files = request.files.getlist('images')
    if len(files) < 2:
        return jsonify({"error": "Please upload at least 2 images"}), 400
        
    session_id = str(uuid.uuid4())
    session_upload_dir = os.path.join(app.config['UPLOAD_FOLDER'], session_id)
    os.makedirs(session_upload_dir, exist_ok=True)
    
    saved_paths = []
    for file in files:
        if file and file.filename:
            filename = secure_filename(file.filename)
            filepath = os.path.join(session_upload_dir, filename)
            file.save(filepath)
            saved_paths.append(filepath)
            
    # Output file
    output_filename = f"stitched_{session_id}.jpg"
    output_path = os.path.join(app.config['RESULT_FOLDER'], output_filename)
    
    # Process images using OpenCV
    success, message = stitch_images(saved_paths, output_path)
    
    if success:
        return send_file(output_path, mimetype='image/jpeg')
    else:
        return jsonify({"error": message}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
