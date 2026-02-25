'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import { XMarkIcon, CameraIcon } from '@heroicons/react/24/outline';
import jsQR from 'jsqr';

interface QRScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
  title?: string;
}

export function QRScanner({ onScan, onClose, title = "Scan Aadhaar QR Code" }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const [stream, setStream] = useState<MediaStream | null>(null);
            //   const animationFrameRef = useRef<number>();
    const animationFrameRef = useRef<number>();
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment', // Use back camera for better QR scanning
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
        videoRef.current.onloadedmetadata = () => {
          setIsScanning(true);
          scanQRCode();
        };
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Could not access camera. Please ensure camera permissions are granted.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsScanning(false);
  };

  const scanQRCode = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    if (!canvas || !video || !isScanning || video.readyState !== video.HAVE_ENOUGH_DATA) {
      if (isScanning) {
        animationFrameRef.current = requestAnimationFrame(scanQRCode);
      }
      return;
    }
    
    const context = canvas.getContext('2d');
    if (!context) return;
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get image data for QR detection
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    
    // Try to detect QR code
    const qrResult = jsQR(imageData.data, imageData.width, imageData.height);
    
    if (qrResult && qrResult.data) {
      // QR code found!
      console.log('QR Code detected:', qrResult.data);
      
      // For Aadhaar QR codes, the data is usually XML format
      // We'll accept any QR data and let the parent handle validation
      onScan(qrResult.data);
      stopCamera();
      return;
    }
    
    // Continue scanning
    if (isScanning) {
      animationFrameRef.current = requestAnimationFrame(scanQRCode);
    }
  };

  const handleManualInput = () => {
    // For testing - simulate manual QR input with realistic Aadhaar XML structure
    const mockAadhaarXML = `<?xml version="1.0" encoding="UTF-8"?>
      <PrintLetterBarcodeData uid="1234567890123" name="Demo User" gender="M" 
      yob="1990" co="S/O: Father Name" house="123" street="Main Street" 
      lm="Near Market" loc="Demo Colony" vtc="Demo City" po="Demo PO" 
      dist="Delhi" state="Delhi" pc="110001" dob="01/01/1990"/>`;
    
    onScan(mockAadhaarXML);
    stopCamera();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-white">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Scanner Area */}
          <div className="mb-4">
            {error ? (
              <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            ) : (
              <div className="relative">
                <video
                  ref={videoRef}
                  className="w-full h-64 bg-gray-900 rounded-lg object-cover"
                  playsInline
                  muted
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
                
                {/* Scanning Overlay */}
                {isScanning && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="border-2 border-yellow-400 w-48 h-48 rounded-lg">
                      <div className="w-full h-full border border-dashed border-yellow-400 rounded-lg flex items-center justify-center">
                        <div className="text-yellow-400 text-center animate-pulse">
                          <CameraIcon className="h-8 w-8 mx-auto mb-2" />
                          <div className="text-sm font-medium">
                            Scanning QR Code...
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mb-6">
            <p className="text-sm text-gray-600 text-center">
              Position your Aadhaar card QR code within the scanner area. 
              The QR code is usually found on the back of your Aadhaar card.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {error && (
              <Button
                onClick={startCamera}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                Try Again
              </Button>
            )}
            
            <Button
              onClick={handleManualInput}
              variant="outline"
              className="w-full"
            >
              Demo: Use Sample Data
            </Button>
            
            <Button
              onClick={onClose}
              variant="outline"
              className="w-full text-gray-600"
            >
              Cancel
            </Button>
          </div>

          {/* Help Text */}
          <div className="mt-4 text-xs text-gray-500 text-center">
            <p>• Ensure good lighting for better scanning</p>
            <p>• Keep the QR code flat and within the frame</p>
            <p>• Your data is processed locally and securely</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
