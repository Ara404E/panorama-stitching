import React, { useState, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, Loader2, AlertCircle, ZoomIn, ZoomOut, Maximize, Play, Pause } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

const loadingMessages = [
  "Uploading images...",
  "Extracting features...",
  "Aligning and blending...",
  "Running homography estimation...",
  "Finalizing panorama..."
];

const playSound = (type: 'success' | 'error') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'success') {
      // Pleasant chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(1046.50, ctx.currentTime + 0.1); // C6
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } else if (type === 'error') {
      // Error buzz
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

function App() {
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [stitchedUrl, setStitchedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState(loadingMessages[0]);
  const [error, setError] = useState<string | null>(null);
  const [isCinematic, setIsCinematic] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cycle loading messages
  useEffect(() => {
    if (!isLoading) {
      setLoadingText(loadingMessages[0]);
      return;
    }
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % loadingMessages.length;
      setLoadingText(loadingMessages[i]);
    }, 1800);
    return () => clearInterval(interval);
  }, [isLoading]);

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
    setIsCinematic(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const stitchImages = async () => {
    if (images.length < 2) {
      setError("Please upload at least 2 images to stitch.");
      playSound('error');
      return;
    }

    setIsLoading(true);
    setError(null);
    setStitchedUrl(null);
    setIsCinematic(false);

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
      playSound('success');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      playSound('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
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
                  <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                    {previewUrls.map((url, i) => (
                      <div key={i} className="aspect-square rounded-lg overflow-hidden border border-slate-200 shadow-sm">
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
                <div className="p-4 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
                  <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <strong className="block font-semibold mb-1">Stitching Failed</strong>
                    <p>{error}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Viewer */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 h-full min-h-[600px] flex flex-col overflow-hidden relative">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 z-20 relative">
                <h2 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  Interactive Viewer
                </h2>
                {stitchedUrl && (
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setIsCinematic(!isCinematic)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${isCinematic ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                    >
                      {isCinematic ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isCinematic ? 'Stop 360 Pan' : 'Cinematic 360 Pan'}
                    </button>
                    <span className="px-3 py-1.5 bg-green-100 border border-green-200 text-green-700 text-xs font-semibold rounded-full">
                      Success
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex-1 bg-slate-100/80 flex items-center justify-center relative overflow-hidden group">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-4 text-slate-500 animate-in fade-in duration-500">
                    <div className="relative">
                      <Loader2 className="w-14 h-14 animate-spin text-blue-500 opacity-20" />
                      <Loader2 className="w-14 h-14 animate-spin text-blue-500 absolute top-0 left-0" style={{ animationDirection: 'reverse', animationDuration: '3s' }} />
                    </div>
                    <p className="font-medium text-lg min-w-[200px] text-center">{loadingText}</p>
                  </div>
                ) : stitchedUrl ? (
                  <div className="w-full h-full absolute inset-0 animate-in fade-in duration-700">
                    {!isCinematic ? (
                      <TransformWrapper
                        initialScale={1}
                        minScale={0.5}
                        maxScale={4}
                        centerOnInit
                      >
                        {({ zoomIn, zoomOut, resetTransform }) => (
                          <>
                            <div className="absolute bottom-6 right-6 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              <button onClick={() => zoomIn()} className="p-2.5 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-200 hover:bg-blue-50 text-slate-700 transition-colors" title="Zoom In"><ZoomIn className="w-5 h-5"/></button>
                              <button onClick={() => zoomOut()} className="p-2.5 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-200 hover:bg-blue-50 text-slate-700 transition-colors" title="Zoom Out"><ZoomOut className="w-5 h-5"/></button>
                              <button onClick={() => resetTransform()} className="p-2.5 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-200 hover:bg-blue-50 text-slate-700 transition-colors" title="Reset View"><Maximize className="w-5 h-5"/></button>
                            </div>
                            <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }}>
                              <img 
                                src={stitchedUrl} 
                                alt="Stitched Panorama" 
                                className="max-w-none shadow-2xl rounded-sm cursor-grab active:cursor-grabbing" 
                                style={{ maxHeight: '85vh' }}
                              />
                            </TransformComponent>
                          </>
                        )}
                      </TransformWrapper>
                    ) : (
                      <div className="w-full h-full bg-slate-900 flex items-center justify-center overflow-hidden">
                        <img 
                          src={stitchedUrl} 
                          alt="Cinematic View" 
                          className="w-full h-full animate-cinematic"
                        />
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/50 backdrop-blur text-white/80 rounded-full text-sm font-medium tracking-wide">
                          Cinematic 360 Mode
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center space-y-3 text-slate-400">
                    <ImageIcon className="w-20 h-20 mx-auto opacity-30 mb-4" />
                    <p className="text-lg font-medium text-slate-500">Ready to Stitch</p>
                    <p className="text-sm">Upload images and click Generate to see the result here.</p>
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
