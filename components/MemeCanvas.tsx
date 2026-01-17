
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MemeText } from '../types';

interface MemeCanvasProps {
  backgroundImage: string | null;
  texts: MemeText[];
  onTextUpdate: (id: string, updates: Partial<MemeText>) => void;
  selectedTextId: string | null;
  onSelectText: (id: string | null) => void;
}

const MemeCanvas: React.FC<MemeCanvasProps> = ({
  backgroundImage,
  texts,
  onTextUpdate,
  selectedTextId,
  onSelectText
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Handle background image loading separately
  useEffect(() => {
    if (!backgroundImage) {
      setLoadedImage(null);
      setImageError(null);
      return;
    }

    setIsLoading(true);
    setImageError(null);
    const img = new Image();
    
    // Crucial for allowing canvas save (toDataURL)
    if (backgroundImage.startsWith('http')) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      setLoadedImage(img);
      setIsLoading(false);
      setImageError(null);
    };

    img.onerror = () => {
      setLoadedImage(null);
      setIsLoading(false);
      setImageError("Failed to load image. This may be due to security (CORS) restrictions on the source website.");
      console.error("Canvas image load error for:", backgroundImage);
    };

    img.src = backgroundImage;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [backgroundImage]);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (loadedImage) {
      const container = containerRef.current;
      if (container) {
        const maxWidth = container.clientWidth;
        const scale = maxWidth / loadedImage.width;
        canvas.width = maxWidth;
        canvas.height = loadedImage.height * scale;
        ctx.drawImage(loadedImage, 0, 0, canvas.width, canvas.height);
      }

      // Draw texts
      texts.forEach(t => {
        const displayText = t.isUppercase ? t.text.toUpperCase() : t.text;
        ctx.font = `${t.fontWeight} ${t.fontSize}px Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Draw stroke
        ctx.strokeStyle = t.strokeColor;
        ctx.lineWidth = t.strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeText(displayText, t.x * canvas.width, t.y * canvas.height);

        // Draw fill
        ctx.fillStyle = t.color;
        ctx.fillText(displayText, t.x * canvas.width, t.y * canvas.height);

        // Selection indicator
        if (t.id === selectedTextId) {
          const metrics = ctx.measureText(displayText);
          const padding = 10;
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2;
          ctx.strokeRect(
            (t.x * canvas.width) - (metrics.width / 2) - padding,
            (t.y * canvas.height) - (t.fontSize / 2) - padding,
            metrics.width + (padding * 2),
            t.fontSize + (padding * 2)
          );
        }
      });
    } else {
      // Placeholder or Error
      const container = containerRef.current;
      if (container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientWidth; // Square placeholder
      }
      
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = imageError ? '#f87171' : '#94a3b8';
      ctx.font = '16px Inter';
      ctx.textAlign = 'center';
      
      if (isLoading) {
        ctx.fillText('Loading template...', canvas.width / 2, canvas.height / 2);
      } else if (imageError) {
        // Multi-line error text
        const words = imageError.split(' ');
        let line = '';
        let y = canvas.height / 2 - 20;
        for (let n = 0; n < words.length; n++) {
          let testLine = line + words[n] + ' ';
          let metrics = ctx.measureText(testLine);
          if (metrics.width > canvas.width - 40 && n > 0) {
            ctx.fillText(line, canvas.width / 2, y);
            line = words[n] + ' ';
            y += 20;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, canvas.width / 2, y);
      } else {
        ctx.fillText('Select or generate a template to start', canvas.width / 2, canvas.height / 2);
      }
    }
  }, [loadedImage, texts, selectedTextId, imageError, isLoading]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const mouseX = (clientX - rect.left) / canvas.width;
    const mouseY = (clientY - rect.top) / canvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let foundId: string | null = null;
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      const displayText = t.isUppercase ? t.text.toUpperCase() : t.text;
      ctx.font = `${t.fontWeight} ${t.fontSize}px Impact`;
      const metrics = ctx.measureText(displayText);
      const textHalfWidth = (metrics.width / 2) / canvas.width;
      const textHalfHeight = (t.fontSize / 2) / canvas.height;

      if (
        mouseX >= t.x - textHalfWidth &&
        mouseX <= t.x + textHalfWidth &&
        mouseY >= t.y - textHalfHeight &&
        mouseY <= t.y + textHalfHeight
      ) {
        foundId = t.id;
        setIsDragging(true);
        setDragOffset({
          x: mouseX - t.x,
          y: mouseY - t.y
        });
        break;
      }
    }

    onSelectText(foundId);
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !selectedTextId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const mouseX = (clientX - rect.left) / canvas.width;
    const mouseY = (clientY - rect.top) / canvas.height;

    onTextUpdate(selectedTextId, {
      x: mouseX - dragOffset.x,
      y: mouseY - dragOffset.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden shadow-2xl relative">
      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
        className="max-w-full h-auto cursor-move touch-none"
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
        </div>
      )}
    </div>
  );
};

export default MemeCanvas;
