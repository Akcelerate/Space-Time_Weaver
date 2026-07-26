import React from 'react';
import { PhysicsResult } from '@workspace/api-client-react';

interface InstrumentReadoutProps {
  result?: PhysicsResult;
  isLoading: boolean;
}

const ReadoutItem = ({ label, value, unit, color = 'text-foreground' }: { label: string, value: number | string | null, unit?: string, color?: string }) => {
  if (value === null) return null;
  
  const displayValue = typeof value === 'number' 
    ? (Math.abs(value) < 0.0001 || Math.abs(value) > 10000) && value !== 0 
      ? value.toExponential(4) 
      : value.toFixed(4)
    : value;

  return (
    <div className="flex justify-between items-baseline border-b border-border/50 py-1">
      <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      <span className={`font-mono text-sm font-bold ${color}`}>
        {displayValue} {unit && <span className="text-[10px] text-muted-foreground ml-1">{unit}</span>}
      </span>
    </div>
  );
};

export function InstrumentReadout({ result, isLoading }: InstrumentReadoutProps) {
  if (isLoading && !result) {
    return (
      <div className="h-full flex items-center justify-center font-mono text-primary text-sm animate-pulse">
        CALCULATING TENSORS...
      </div>
    );
  }

  if (!result) {
    return (
      <div className="h-full flex items-center justify-center font-mono text-muted-foreground text-sm">
        NO DATA
      </div>
    );
  }

  const { tensorComponents: tc } = result;

  return (
    <div className="flex flex-col h-full overflow-y-auto space-y-6">
      
      {/* Metric Tensor Matrix */}
      <div>
        <h3 className="text-xs font-bold text-primary mb-2 border-b border-primary/30 pb-1">METRIC TENSOR (g_μν)</h3>
        <div className="bg-card p-3 rounded font-mono text-[11px] grid grid-cols-4 gap-2 text-right">
          <div className="text-accent">{tc.g_tt.toExponential(3)}</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-accent">{tc.g_t_phi ? tc.g_t_phi.toExponential(3) : '0'}</div>
          
          <div className="text-muted-foreground">0</div>
          <div className="text-foreground">{tc.g_rr.toExponential(3)}</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-muted-foreground">0</div>
          
          <div className="text-muted-foreground">0</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-foreground">{tc.g_theta_theta.toExponential(3)}</div>
          <div className="text-muted-foreground">0</div>
          
          <div className="text-accent">{tc.g_t_phi ? tc.g_t_phi.toExponential(3) : '0'}</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-muted-foreground">0</div>
          <div className="text-foreground">{tc.g_phi_phi.toExponential(3)}</div>
        </div>
      </div>

      {/* Core Observables */}
      <div>
        <h3 className="text-xs font-bold text-primary mb-2 border-b border-primary/30 pb-1">OBSERVABLES</h3>
        <div className="space-y-1">
          <ReadoutItem label="Horizon (r+)" value={result.outerHorizon} unit="M" color="text-destructive" />
          <ReadoutItem label="Inner Horizon (r-)" value={result.innerHorizon} unit="M" color="text-destructive" />
          <ReadoutItem label="Photon Sphere" value={result.photonSphereRadius} unit="M" color="text-[hsl(200,100%,70%)]" />
          <ReadoutItem label="ISCO" value={result.iscoRadius} unit="M" color="text-secondary" />
          <ReadoutItem label="Ergosphere" value={result.ergosphereRadius} unit="M" color="text-[hsl(330,80%,60%)]" />
          <ReadoutItem label="Shadow Radius" value={result.shadowRadius} unit="M" color="text-foreground" />
        </div>
      </div>

      {/* Relativistic Effects */}
      <div>
        <h3 className="text-xs font-bold text-primary mb-2 border-b border-primary/30 pb-1">RELATIVISTIC EFFECTS @ OBS</h3>
        <div className="space-y-1">
          <ReadoutItem label="Time Dilation (dt/dτ)" value={result.timeDilationFactor} />
          <ReadoutItem label="Grav Redshift (z)" value={result.gravitationalRedshift} />
          <ReadoutItem label="Deflection Angle (δ)" value={result.lightDeflectionAngle} unit="rad" />
          <ReadoutItem label="Escape Velocity" value={result.escapeVelocity} unit="c" color="text-accent" />
          <ReadoutItem label="Orbital Velocity" value={result.orbitalVelocity} unit="c" color="text-accent" />
          <ReadoutItem label="Frame Dragging (Ω)" value={result.framesDraggingRate} unit="rad/s" color="text-primary" />
        </div>
      </div>

    </div>
  );
}
