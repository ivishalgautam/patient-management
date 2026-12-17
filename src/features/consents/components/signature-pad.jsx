"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";

// Finger, stylus or mouse signature. The parent reads it with ref.toDataURL()
// (a PNG) and knows it's empty through onChange(false).
const SignaturePad = forwardRef(function SignaturePad({ onChange }, ref) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const [empty, setEmpty] = useState(true);

  const setup = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = c.getBoundingClientRect();
    c.width = Math.round(width * ratio);
    c.height = Math.round(height * ratio);
    const ctx = c.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111827";
    setEmpty(true);
    onChange?.(false);
  }, [onChange]);

  useEffect(() => {
    setup();
  }, [setup]);

  useImperativeHandle(ref, () => ({
    toDataURL: () => canvas.current.toDataURL("image/png"),
    clear: setup,
  }));

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e) => {
    e.preventDefault();
    canvas.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
    const ctx = canvas.current.getContext("2d");
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const p = point(e);
    const ctx = canvas.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (empty) {
      setEmpty(false);
      onChange?.(true);
    }
  };
  const up = () => {
    drawing.current = false;
  };

  return (
    <div className="space-y-1">
      <div className="relative rounded-lg border-2 border-dashed border-neutral-300 bg-white">
        <canvas
          ref={canvas}
          className="h-44 w-full touch-none cursor-crosshair"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          aria-label="Signature box: sign with your finger, stylus or mouse"
        />
        {empty ? <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-sm text-neutral-400">Sign here</p> : null}
        <div className="pointer-events-none absolute inset-x-6 bottom-10 border-b border-neutral-200" />
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={setup} disabled={empty}>
        <Eraser className="size-4" /> Clear
      </Button>
    </div>
  );
});

export default SignaturePad;
