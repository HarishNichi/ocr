"use client";

import { useState, useRef } from "react";
import { performOCR } from "./actions";

export default function Home() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef(null);

  const startCamera = async () => {
    setShowCamera(true);
    setPreview(null);
    setData(null);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError("Camera access denied or not available");
      setShowCamera(false);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setError("Video not ready. Please try again in a moment.");
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    console.log("Capturing photo from video feed:", canvas.width, "x", canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Failed to capture photo from video feed.");
        return;
      }
      console.log("Photo captured, blob size:", blob.size);
      const capturedFile = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
      setImage(capturedFile);
      setPreview(URL.createObjectURL(capturedFile));
      
      // Stop camera
      const stream = video.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      setShowCamera(false);
    }, "image/jpeg", 0.95);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
      setData(null);
      setError(null);
      setShowCamera(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) return;

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("image", image);

    const result = await performOCR(formData);

    if (result.error) {
      setError(result.error);
    } else {
      setData(result.data);
    }
    setLoading(false);
  };

  return (
    <main className="container">
      <header className="header">
        <h1>Gemini 3 OCR</h1>
        <p>Premium ID Data Extraction with AI</p>
      </header>

      <form onSubmit={handleSubmit}>
        <div 
          className={`upload-zone ${showCamera ? 'camera-active' : ''}`} 
          onClick={() => !showCamera && document.getElementById('fileInput').click()}
        >
          <input 
            id="fileInput"
            type="file" 
            accept="image/*" 
            onChange={handleImageChange} 
            style={{ display: 'none' }} 
          />
          
          {!showCamera && !preview && (
            <>
              <span className="upload-icon">📸</span>
              <p>Click to upload or use camera below</p>
            </>
          )}

          {preview && !showCamera && (
            <div className="preview-container">
              <img src={preview} alt="Preview" className="preview-img" />
              <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>{image?.name}</p>
            </div>
          )}

          {showCamera && (
            <div className="camera-wrapper">
              <video ref={videoRef} autoPlay playsInline className="video-feed"></video>
              <div className="camera-controls">
                <button type="button" className="btn capture-btn" onClick={(e) => { e.stopPropagation(); capturePhoto(); }}>
                  📸 Capture
                </button>
                <button type="button" className="btn cancel-btn" onClick={(e) => { e.stopPropagation(); setShowCamera(false); }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {!showCamera && (
          <button type="button" className="btn secondary-btn" onClick={startCamera}>
            📷 Use Camera
          </button>
        )}

        <button 
          className="btn main-btn" 
          type="submit" 
          disabled={!image || loading || showCamera}
        >
          {loading ? "Analyzing with Gemini 3..." : "Extract Information"}
        </button>
      </form>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Processing with AI...</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {data && (
        <div className="results">
          <div className="result-card">
            <span className="result-label">Full Name</span>
            <span className="result-value">{data.name}</span>
          </div>
          <div className="result-card">
            <span className="result-label">Gender</span>
            <span className="result-value">{data.gender}</span>
          </div>
          <div className="result-card">
            <span className="result-label">Date of Birth</span>
            <span className="result-value">{data.dob}</span>
          </div>
          <div className="result-card full-width">
            <span className="result-label">Address</span>
            <span className="result-value">{data.address}</span>
          </div>
        </div>
      )}
    </main>
  );
}
