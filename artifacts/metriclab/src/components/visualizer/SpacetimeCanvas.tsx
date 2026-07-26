import React, { useRef, useEffect } from 'react';
import { PhysicsResult } from '@workspace/api-client-react';

interface SpacetimeCanvasProps {
  mass: number;
  spin: number;
  observerRadius: number;
  metricType: string;
  result?: PhysicsResult;
}

export function SpacetimeCanvas({ mass, spin, observerRadius, metricType, result }: SpacetimeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const render = () => {
      time += 0.01;
      
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;
      
      // Clear canvas
      ctx.fillStyle = '#040810'; // Deep obsidian
      ctx.fillRect(0, 0, width, height);
      
      if (!result) {
        // Draw placeholder if no result
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px "Space Mono"';
        ctx.textAlign = 'center';
        ctx.fillText('Awaiting metric calculation...', cx, cy);
        return;
      }
      
      // Base scale: Map the observerRadius to near the edge of the canvas, 
      // but ensure the horizon isn't too small or too large.
      // E.g., 50M maps to 400px.
      const scale = Math.min(width, height) * 0.4 / observerRadius;
      
      const r_horizon = result.outerHorizon * scale;
      const r_photon = result.photonSphereRadius * scale;
      const r_isco = result.iscoRadius * scale;
      const r_ergosphere = result.ergosphereRadius ? result.ergosphereRadius * scale : null;
      
      // Draw background noise / space texture (simplified)
      ctx.globalCompositeOperation = 'source-over';
      
      // 1. ISCO (Innermost Stable Circular Orbit)
      ctx.strokeStyle = 'hsl(40, 100%, 40%)'; // Amber
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, r_isco, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // 2. Ergosphere (Kerr only)
      if (r_ergosphere && metricType === 'kerr') {
        // Render as an ellipse (in equatorial plane it's a circle, but let's give it an oblate feel to distinguish)
        // or just a larger circle representing equatorial ergosphere.
        ctx.strokeStyle = 'hsl(330, 80%, 40%)'; // Magenta/Red haze
        ctx.fillStyle = 'hsla(330, 80%, 30%, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Slightly squashed to look cool if we imagine looking from slight angle, or just a circle.
        // The API returns equatorial radius.
        ctx.ellipse(cx, cy, r_ergosphere, r_ergosphere * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      
      // 3. Photon Sphere (electric blue glow)
      ctx.beginPath();
      ctx.arc(cx, cy, r_photon, 0, Math.PI * 2);
      ctx.strokeStyle = 'hsl(200, 100%, 70%)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'hsl(200, 100%, 50%)';
      ctx.shadowBlur = 15;
      ctx.stroke();
      ctx.shadowBlur = 0; // reset
      
      // 4. Event Horizon (pure black)
      ctx.beginPath();
      ctx.arc(cx, cy, r_horizon, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.shadowBlur = 0; // reset
      
      // 5. Geodesic light rays (animated)
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = 'hsla(180, 100%, 80%, 0.6)';
      ctx.lineWidth = 1.5;
      
      const numRays = 8;
      for (let i = 0; i < numRays; i++) {
        const angleOffset = (i / numRays) * Math.PI * 2 + (spin * time * 0.5); 
        // Frame dragging effect (spin * time)
        
        ctx.beginPath();
        // Start from observer radius
        const startX = cx + Math.cos(angleOffset) * (observerRadius * scale);
        const startY = cy + Math.sin(angleOffset) * (observerRadius * scale);
        ctx.moveTo(startX, startY);
        
        // Deflection angle from API
        const deflect = result.lightDeflectionAngle;
        
        // Parametric curve simulating bending
        // We'll draw a bezier curve that bends towards the horizon
        const ctrlR = observerRadius * scale * 0.5;
        const endR = r_photon * 1.05; // hits near photon sphere
        
        const ctrlAngle = angleOffset + (deflect * 0.5) * (i % 2 === 0 ? 1 : -1);
        const endAngle = angleOffset + deflect * (i % 2 === 0 ? 1 : -1);
        
        const ctrlX = cx + Math.cos(ctrlAngle) * ctrlR;
        const ctrlY = cy + Math.sin(ctrlAngle) * ctrlR;
        
        const endX = cx + Math.cos(endAngle) * endR;
        const endY = cy + Math.sin(endAngle) * endR;
        
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        
        // Add a pulsing effect to the tips
        const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
        gradient.addColorStop(0, `hsla(180, 100%, 80%, ${0.1 + 0.2*Math.sin(time*3 + i)})`);
        gradient.addColorStop(1, `hsla(180, 100%, 100%, ${0.6 + 0.4*Math.sin(time*5 + i)})`);
        ctx.strokeStyle = gradient;
        
        ctx.stroke();
        
        // Draw little "photons" traveling
        const t = (time * 0.5 + i / numRays) % 1;
        // quadratic bezier interpolation
        const px = Math.pow(1-t, 2)*startX + 2*(1-t)*t*ctrlX + t*t*endX;
        const py = Math.pow(1-t, 2)*startY + 2*(1-t)*t*ctrlY + t*t*endY;
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI*2);
        ctx.fill();
      }
      
      // Observer position marker
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'hsl(120, 100%, 60%)'; // Green dot for observer
      ctx.beginPath();
      ctx.arc(cx + observerRadius * scale, cy, 4, 0, Math.PI*2);
      ctx.fill();
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px "Space Mono"';
      ctx.fillText('OBS', cx + observerRadius * scale, cy - 10);
      
      animationFrameId = requestAnimationFrame(render);
    };

    // Handle resize
    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    
    window.addEventListener('resize', resize);
    resize(); // init
    
    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [mass, spin, observerRadius, metricType, result]);

  return (
    <div className="w-full h-full relative bg-[#040810] overflow-hidden rounded-lg border border-border">
      <canvas ref={canvasRef} className="block w-full h-full" />
      {/* HUD overlay */}
      <div className="absolute top-4 left-4 font-mono text-xs text-primary/80 pointer-events-none">
        <div>SYS.VIS.WEBGL2_EMULATION</div>
        <div>METRIC: {metricType.toUpperCase()}</div>
        {result && (
          <>
            <div className="text-secondary mt-1">ISCO_R: {result.iscoRadius.toFixed(4)}M</div>
            <div className="text-[hsl(200,100%,70%)]">PHOTON_R: {result.photonSphereRadius.toFixed(4)}M</div>
          </>
        )}
      </div>
    </div>
  );
}
