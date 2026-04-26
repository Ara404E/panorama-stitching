import cv2
import numpy as np

def stitch_images(image_paths, output_path):
    """
    Reads multiple images and stitches them together using OpenCV.
    """
    images = []
    for path in image_paths:
        img: MatLike = cv2.imread(path)
        if img is not None:
            images.append(img)
            
    if len(images) < 2:
        return False, "Need at least 2 images to stitch."
        
    # OpenCV 4.x Stitcher
    stitcher = cv2.Stitcher_create()
    
    # Perform stitching
    status, stitched = stitcher.stitch(images)
    
    if status == cv2.Stitcher_OK:
        cv2.imwrite(output_path, stitched)
        return True, "Stitching successful."
    else:
        error_msg = "Unknown error."
        if status == cv2.Stitcher_ERR_NEED_MORE_IMGS:
            error_msg = "Not enough good features to stitch the images."
        elif status == cv2.Stitcher_ERR_HOMOGRAPHY_EST_FAIL:
            error_msg = "Homography estimation failed."
        elif status == cv2.Stitcher_ERR_CAMERA_PARAMS_ADJUST_FAIL:
            error_msg = "Camera parameter adjustment failed."
            
        return False, f"Stitching failed: {error_msg}"
