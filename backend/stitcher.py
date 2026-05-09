import cv2
import numpy as np

def resize_if_too_large(images, max_dim=1600):
    resized = []
    for img in images:
        h, w = img.shape[:2]
        if max(h, w) > max_dim:
            scale = max_dim / max(h, w)
            img = cv2.resize(img, (int(w * scale), int(h * scale)))
        resized.append(img)
    return resized

def stitch_images(image_paths, output_path):
    """
    Reads multiple images and stitches them together using OpenCV.
    Includes fallback mechanisms for challenging image sets.
    """
    images = []
    for path in image_paths:
        img = cv2.imread(path)
        if img is not None:
            images.append(img)
            
    if len(images) < 2:
        return False, "Need at least 2 images to stitch."
        
    # Resize large images to avoid homography failures and speed up processing
    images = resize_if_too_large(images)
        
    # Attempt 1: Default Panorama Mode
    stitcher = cv2.Stitcher_create(cv2.Stitcher_PANORAMA)
    status, stitched = stitcher.stitch(images)
    
    # Attempt 2: Lower Confidence Threshold (helps with poor overlap)
    if status != cv2.Stitcher_OK:
        print("Attempt 1 failed. Trying with lower confidence threshold...")
        stitcher.setPanoConfidenceThresh(0.6)
        status, stitched = stitcher.stitch(images)

    # Attempt 3: Scans Mode (handles translation-only well)
    if status != cv2.Stitcher_OK:
        print("Attempt 2 failed. Trying SCANS mode...")
        stitcher = cv2.Stitcher_create(cv2.Stitcher_SCANS)
        stitcher.setPanoConfidenceThresh(0.6)
        status, stitched = stitcher.stitch(images)
    
    if status == cv2.Stitcher_OK:
        cv2.imwrite(output_path, stitched)
        return True, "Stitching successful."
    else:
        error_msg = "Unknown error."
        if status == cv2.Stitcher_ERR_NEED_MORE_IMGS:
            error_msg = "Not enough overlap between images. Ensure images share at least 30% of their content."
        elif status == cv2.Stitcher_ERR_HOMOGRAPHY_EST_FAIL:
            error_msg = "Could not align images. There may be too much movement or distinct features are missing."
        elif status == cv2.Stitcher_ERR_CAMERA_PARAMS_ADJUST_FAIL:
            error_msg = "Failed to adjust camera parameters. The images might have extreme exposure or lens distortion differences."
            
        return False, f"Stitching failed: {error_msg}"
