import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';

function App() {
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [stitchedUrl, setStitchedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setImages((prev) => [...prev, ...newFiles]);
      
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));
      setPreviewUrls((prev) => [...prev, ...newPreviews]);
      setError(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const newFiles = Array.from(e.dataTransfer.files);
      setImages((prev) => [...prev, ...newFiles]);
      
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));
      setPreviewUrls((prev) => [...prev, ...newPreviews]);
      setError(null);
    }
  };

  const clearImages = () => {
    setImages([]);
    setPreviewUrls([]);
    setStitchedUrl(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const stitchImages = async () => {
    if (images.length < 2) {
      setError("Please upload at least 2 images to stitch.");
      return;
    }

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    images.forEach((image) => {
      formData.append('images', image);
    });

    try {
      // Assuming Flask runs on localhost:5000
      const response = await fetch('http://127.0.0.1:5000/api/stitch', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to stitch images');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setStitchedUrl(url);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-slate-800 tracking-tight">Panorama Stitching Viewer</h1>
          <p className="text-slate-500">Upload overlapping photographs to generate a seamless panorama.</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Upload Zone */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <h2 className="text-xl font-semibold text-slate-700 flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload Zone
              </h2>
              
              <div 
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
                  ${images.length > 0 ? 'border-slate-300 bg-slate-50' : 'border-blue-300 bg-blue-50 hover:bg-blue-100'}
                `}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                <input 
                  type="file" 
                  multiple 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                <div className="flex flex-col items-center gap-3">
                  <ImageIcon className="w-10 h-10 text-slate-400" />
                  <p className="text-sm text-slate-600">
                    <span className="font-semibold text-blue-600">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-slate-400">Requires 2+ overlapping images</p>
                </div>
              </div>

              {/* Uploaded Previews */}
              {previewUrls.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">{images.length} images selected</span>
                    <button onClick={clearImages} className="text-sm text-red-500 hover:text-red-600 font-medium">Clear All</button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {previewUrls.map((url, i) => (
                      <div key={i} className="aspect-square rounded-lg overflow-hidden border border-slate-200">
                        <img src={url} alt={`Preview ${i}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={stitchImages}
                disabled={isLoading || images.length < 2}
                className={`w-full py-3 px-4 rounded-xl font-medium text-white shadow-sm flex items-center justify-center gap-2 transition-all
                  ${(isLoading || images.length < 2) 
                    ? 'bg-slate-300 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700 hover:shadow-md active:scale-[0.98]'
                  }
                `}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Stitching...
                  </>
                ) : (
                  'Generate Panorama'
                )}
              </button>

              {error && (
                <div className="p-4 rounded-lg bg-red-50 text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Viewer */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 h-full min-h-[500px] flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h2 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  Interactive Viewer
                </h2>
                {stitchedUrl && (
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                    Success
                  </span>
                )}
              </div>
              
              <div className="flex-1 p-4 bg-slate-100/50 flex items-center justify-center relative overflow-auto">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-4 text-slate-400">
                    <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
                    <p className="font-medium animate-pulse">Processing images with OpenCV...</p>
                  </div>
                ) : stitchedUrl ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <img 
                      src={stitchedUrl} 
                      alt="Stitched Panorama" 
                      className="max-w-full max-h-[800px] object-contain shadow-lg rounded-md"
                    />
                  </div>
                ) : (
                  <div className="text-center space-y-2 text-slate-400">
                    <ImageIcon className="w-16 h-16 mx-auto opacity-50" />
                    <p>Upload images and click Generate to see the result here.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
        </main>
      </div>
    </div>
  );
}

export default App;
