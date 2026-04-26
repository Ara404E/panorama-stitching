import cv2
import numpy as np
import urllib.request
import os

# Download a sample wide landscape image
url = "https://picsum.photos/1200/400"
print("Downloading sample image...")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
resp = urllib.request.urlopen(req)
arr = np.asarray(bytearray(resp.read()), dtype=np.uint8)
img = cv2.imdecode(arr, -1)

height, width = img.shape[:2]

# Calculate overlapping regions (roughly 40% overlap)
piece_width = int(width * 0.45)
overlap = int(width * 0.15)

# Crop the image into 3 pieces
left = img[:, :piece_width]
center = img[:, piece_width - overlap : piece_width * 2 - overlap]
right = img[:, width - piece_width:]

# Save them
os.makedirs("test_images", exist_ok=True)
cv2.imwrite("test_images/1_left.jpg", left)
cv2.imwrite("test_images/2_center.jpg", center)
cv2.imwrite("test_images/3_right.jpg", right)

print("Created 3 overlapping images in the 'test_images' folder!")
