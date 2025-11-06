import { useState, useRef, useEffect, useCallback } from 'react';
import { t } from 'i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Crop, RotateCcw, ZoomIn } from 'lucide-react';

interface ImageCropDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  onCrop: (croppedImageUrl: string) => void;
  aspectRatio?: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export const ImageCropDialog = ({
  open,
  onOpenChange,
  imageUrl,
  onCrop,
  aspectRatio = 1,
  minWidth = 100,
  minHeight = 100,
  maxWidth = 800,
  maxHeight = 800,
}: ImageCropDialogProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });

  const handleImageLoad = useCallback(() => {
    console.log('handleImageLoad called, checking refs...');
    if (!imageRef.current || !containerRef.current) {
      console.warn('Refs not ready in handleImageLoad');
      return;
    }
    
    const img = imageRef.current;
    const container = containerRef.current;
    
    // Ensure image is actually loaded
    if (!img.complete || img.naturalWidth === 0) {
      console.warn('Image not complete in handleImageLoad');
      return;
    }
    
    console.log('Image dimensions:', img.naturalWidth, 'x', img.naturalHeight);
    console.log('Container width:', container.clientWidth);
    
    // Calculate display size (allow larger images for better visibility, maintain aspect ratio)
    const maxDisplayHeight = 1200; // Increased significantly to allow much larger logos
    // Use container width or default to a reasonable size
    const containerWidth = container.clientWidth || 2000;
    const maxDisplayWidth = Math.max(containerWidth - 80, 1600); // Increased significantly for much larger header logos
    
    let displayWidth = img.naturalWidth;
    let displayHeight = img.naturalHeight;
    
    // Scale down if too large
    if (displayHeight > maxDisplayHeight) {
      const ratio = maxDisplayHeight / displayHeight;
      displayHeight = maxDisplayHeight;
      displayWidth = displayWidth * ratio;
    }
    
    if (displayWidth > maxDisplayWidth) {
      const ratio = maxDisplayWidth / displayWidth;
      displayWidth = maxDisplayWidth;
      displayHeight = displayHeight * ratio;
    }
    
    console.log('Display size calculated:', displayWidth, 'x', displayHeight);
    
    // Calculate initial crop area (centered, respecting aspect ratio if provided)
    let cropWidth: number;
    let cropHeight: number;
    
    if (aspectRatio) {
      // For aspect ratio crops, use nearly all available space (98% for much larger logos)
      const availableWidth = displayWidth * 0.98;
      const availableHeight = displayHeight * 0.98;
      
      if (displayWidth / displayHeight > aspectRatio) {
        // Image is wider than aspect ratio - fit to height
        cropHeight = Math.min(availableHeight, displayHeight);
        cropWidth = cropHeight * aspectRatio;
        // Ensure width doesn't exceed available space
        if (cropWidth > availableWidth) {
          cropWidth = availableWidth;
          cropHeight = cropWidth / aspectRatio;
        }
      } else {
        // Image is taller than aspect ratio - fit to width
        cropWidth = Math.min(availableWidth, displayWidth);
        cropHeight = cropWidth / aspectRatio;
        // Ensure height doesn't exceed available space
        if (cropHeight > availableHeight) {
          cropHeight = availableHeight;
          cropWidth = cropHeight * aspectRatio;
        }
      }
    } else {
      // For logos without aspect ratio constraint, default to landscape (3:1 width:height)
      // This makes the logo wider than tall, which is typical for most logos
      const availableWidth = displayWidth * 0.98;
      const availableHeight = displayHeight * 0.98;
      const defaultAspectRatio = 3; // 3:1 landscape ratio
      
      if (displayWidth / displayHeight > defaultAspectRatio) {
        // Image is wide enough - fit to height
        cropHeight = Math.min(availableHeight, displayHeight);
        cropWidth = cropHeight * defaultAspectRatio;
        if (cropWidth > availableWidth) {
          cropWidth = availableWidth;
          cropHeight = cropWidth / defaultAspectRatio;
        }
      } else {
        // Image is not wide enough - fit to width
        cropWidth = Math.min(availableWidth, displayWidth);
        cropHeight = cropWidth / defaultAspectRatio;
        if (cropHeight > availableHeight) {
          cropHeight = availableHeight;
          cropWidth = cropHeight * defaultAspectRatio;
        }
      }
    }
    
    const x = (displayWidth - cropWidth) / 2;
    const y = (displayHeight - cropHeight) / 2;
    
    console.log('Setting crop area:', { x, y, width: cropWidth, height: cropHeight });
    
    // Set all state at once
    setDisplaySize({ width: displayWidth, height: displayHeight });
    setCropArea({ x, y, width: cropWidth, height: cropHeight });
    setImageLoaded(true);
  }, [aspectRatio]);

  useEffect(() => {
    if (open && imageUrl) {
      setImageLoaded(false);
      setScale(1);
      setRotation(0);
      setDisplaySize({ width: 0, height: 0 });
      setCropArea({ x: 0, y: 0, width: 0, height: 0 });
    }
  }, [open, imageUrl]);

  // Handle image load directly via the img element's onLoad prop
  const handleImageElementLoad = useCallback(() => {
    console.log('Image onLoad event fired');
    // Use requestAnimationFrame to ensure image is fully loaded
    requestAnimationFrame(() => {
      handleImageLoad();
    });
  }, [handleImageLoad]);

  const handleImageElementError = useCallback((e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    console.error('Failed to load image:', imageUrl, e);
    setImageLoaded(false);
  }, [imageUrl]);

  // Check if image is already loaded when dialog opens (common with data URLs)
  useEffect(() => {
    if (!open || !imageUrl) return;
    
    // Wait for dialog to render and img element to be in DOM
    const timer = setTimeout(() => {
      const img = imageRef.current;
      if (img && img.complete && img.naturalWidth > 0 && !imageLoaded) {
        console.log('Image already loaded when dialog opened');
        handleImageElementLoad();
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [open, imageUrl, handleImageElementLoad, imageLoaded]);

  const drawCropOverlay = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw dark overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Clear crop area to show the image
    ctx.save();
    ctx.beginPath();
    ctx.rect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
    ctx.clip();
    
    // Redraw the image in the crop area
    const img = imageRef.current;
    if (img) {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    }
    ctx.restore();

    // Draw crop border
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);

    // Draw corner handles
    const handleSize = 8;
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(cropArea.x - handleSize/2, cropArea.y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(cropArea.x + cropArea.width - handleSize/2, cropArea.y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(cropArea.x - handleSize/2, cropArea.y + cropArea.height - handleSize/2, handleSize, handleSize);
    ctx.fillRect(cropArea.x + cropArea.width - handleSize/2, cropArea.y + cropArea.height - handleSize/2, handleSize, handleSize);
  }, [cropArea, scale, rotation]);

  const drawImage = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    
    // Check if image is actually loaded by checking naturalWidth
    const isImageReady = img && img.complete && img.naturalWidth > 0;
    const hasDisplaySize = displaySize.width > 0 && displaySize.height > 0;
    
    console.log('drawImage called, canvas:', !!canvas, 'img:', !!img, 'img.complete:', img?.complete, 'img.naturalWidth:', img?.naturalWidth, 'displaySize:', displaySize);
    
    if (!canvas || !img || !isImageReady || !hasDisplaySize) {
      console.warn('drawImage early return - canvas:', !!canvas, 'img:', !!img, 'isImageReady:', isImageReady, 'hasDisplaySize:', hasDisplaySize);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get canvas context');
      return;
    }

    console.log('Drawing image to canvas, size:', canvas.width, 'x', canvas.height);

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw the image (full size to fill canvas)
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    ctx.restore();

    // Draw crop overlay
    drawCropOverlay();
    
    console.log('drawImage completed');
  }, [scale, rotation, cropArea, displaySize, drawCropOverlay]);

  // Initialize canvas when displaySize is set and draw immediately
  useEffect(() => {
    if (!imageLoaded || displaySize.width === 0 || displaySize.height === 0) return;
    
    // Wait for canvas to be rendered in DOM
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== displaySize.width || canvas.height !== displaySize.height) {
          console.log('Initializing canvas size:', displaySize.width, 'x', displaySize.height);
          canvas.width = displaySize.width;
          canvas.height = displaySize.height;
        }
        // Draw immediately after canvas is ready
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            drawImage();
          });
        });
      } else {
        console.warn('Canvas not found in DOM yet');
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [displaySize, imageLoaded, drawImage]);

  useEffect(() => {
    console.log('drawImage useEffect - imageLoaded:', imageLoaded, 'displaySize:', displaySize);
    if (imageLoaded && displaySize.width > 0 && displaySize.height > 0) {
      console.log('drawImage useEffect triggered, calling drawImage');
      // Use double requestAnimationFrame to ensure everything is ready
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          drawImage();
        });
      });
    } else {
      console.log('drawImage useEffect skipped - imageLoaded:', imageLoaded, 'displaySize:', displaySize);
    }
  }, [scale, rotation, cropArea, imageLoaded, displaySize, drawImage]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // Check if clicking inside crop area
    if (x >= cropArea.x && x <= cropArea.x + cropArea.width &&
        y >= cropArea.y && y <= cropArea.y + cropArea.height) {
      setIsDragging(true);
      setDragStart({ x: x - cropArea.x, y: y - cropArea.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const newX = Math.max(0, Math.min(canvas.width - cropArea.width, x - dragStart.x));
    const newY = Math.max(0, Math.min(canvas.height - cropArea.height, y - dragStart.y));

    setCropArea(prev => ({ ...prev, x: newX, y: newY }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCrop = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !imageLoaded) return;

    // Crop directly from the canvas (which already has transformations applied)
    // This ensures the cropped image matches exactly what the user sees
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure crop area is within canvas bounds
    const clampedX = Math.max(0, Math.min(cropArea.x, canvas.width));
    const clampedY = Math.max(0, Math.min(cropArea.y, canvas.height));
    const clampedWidth = Math.min(cropArea.width, canvas.width - clampedX);
    const clampedHeight = Math.min(cropArea.height, canvas.height - clampedY);

    // Create a temporary canvas to extract the crop area
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Draw the full transformed canvas to the temp canvas
    tempCtx.drawImage(canvas, 0, 0);

    // Create the final cropped canvas
    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = clampedWidth;
    croppedCanvas.height = clampedHeight;
    const croppedCtx = croppedCanvas.getContext('2d');
    if (!croppedCtx) return;

    // Extract just the crop area from the temp canvas (no overlay)
    // We need to get the image without the dark overlay
    // So we'll recreate it: draw the image with transformations, then crop
    
    // Create a new canvas to draw the image with transformations
    const transformedCanvas = document.createElement('canvas');
    transformedCanvas.width = canvas.width;
    transformedCanvas.height = canvas.height;
    const transformedCtx = transformedCanvas.getContext('2d');
    if (!transformedCtx) return;

    // Draw the image with the same transformations as shown in the crop dialog
    transformedCtx.save();
    transformedCtx.translate(canvas.width / 2, canvas.height / 2);
    transformedCtx.rotate((rotation * Math.PI) / 180);
    transformedCtx.scale(scale, scale);
    transformedCtx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    transformedCtx.restore();

    // Now crop from the transformed canvas
    croppedCtx.drawImage(
      transformedCanvas,
      clampedX, clampedY, clampedWidth, clampedHeight,
      0, 0, clampedWidth, clampedHeight
    );

    // Convert to data URL for persistence
    const croppedDataUrl = croppedCanvas.toDataURL('image/png', 0.9);
    onCrop(croppedDataUrl);
    onOpenChange(false);
  };

  const resetCrop = () => {
    if (imageRef.current && displaySize.width && displaySize.height) {
      let cropWidth: number;
      let cropHeight: number;
      
      if (aspectRatio) {
        if (displaySize.width / displaySize.height > aspectRatio) {
          cropHeight = displaySize.height;
          cropWidth = cropHeight * aspectRatio;
        } else {
          cropWidth = displaySize.width;
          cropHeight = cropWidth / aspectRatio;
        }
      } else {
        cropWidth = Math.min(displaySize.width, displaySize.height);
        cropHeight = cropWidth;
      }
      
      const x = (displaySize.width - cropWidth) / 2;
      const y = (displaySize.height - cropHeight) / 2;
      
      setCropArea({ x, y, width: cropWidth, height: cropHeight });
      setScale(1);
      setRotation(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crop className="h-5 w-5" />
            {t('Crop Image')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Image container */}
          <div ref={containerRef} className="relative border rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center min-h-[600px] max-h-[1200px]">
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-muted-foreground">{t('Loading image...')}</p>
              </div>
            )}
            {imageLoaded && displaySize.width > 0 && displaySize.height > 0 ? (
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[1200px] cursor-move"
                style={{ width: displaySize.width, height: displaySize.height }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <p className="text-muted-foreground">{t('Preparing image...')}</p>
              </div>
            )}
            {imageUrl && (
              <img
                ref={imageRef}
                src={imageUrl}
                alt="Crop preview"
                className="hidden"
                key={imageUrl}
                onLoad={handleImageElementLoad}
                onError={handleImageElementError}
              />
            )}
          </div>

          {/* Controls */}
          <div className="space-y-4">
            {/* Scale */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <ZoomIn className="h-4 w-4" />
                {t('Scale')}: {Math.round(scale * 100)}%
              </label>
              <Slider
                value={[scale]}
                onValueChange={([value]) => {
                  setScale(value);
                }}
                min={0.1}
                max={3}
                step={0.1}
                className="w-full"
              />
            </div>

            {/* Rotation */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <RotateCcw className="h-4 w-4" />
                {t('Rotation')}: {rotation}°
              </label>
              <Slider
                value={[rotation]}
                onValueChange={([value]) => {
                  setRotation(value);
                }}
                min={-180}
                max={180}
                step={1}
                className="w-full"
              />
            </div>

            {/* Reset button */}
            <Button
              variant="outline"
              onClick={resetCrop}
              className="w-full"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              {t('Reset')}
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('Cancel')}
          </Button>
          <Button onClick={handleCrop} disabled={!imageLoaded}>
            {t('Save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

