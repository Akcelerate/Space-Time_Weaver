import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface ControlsProps {
  mass: number;
  setMass: (v: number) => void;
  spin: number;
  setSpin: (v: number) => void;
  observerRadius: number;
  setObserverRadius: (v: number) => void;
  metricType: 'schwarzschild' | 'kerr';
  setMetricType: (v: 'schwarzschild' | 'kerr') => void;
}

export function Controls({ 
  mass, setMass, 
  spin, setSpin, 
  observerRadius, setObserverRadius, 
  metricType, setMetricType 
}: ControlsProps) {
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border border-border p-3 rounded-md bg-card">
        <div className="space-y-0.5">
          <Label className="text-xs text-muted-foreground uppercase">Metric Type</Label>
          <div className="font-mono text-sm font-bold text-primary">
            {metricType.toUpperCase()}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`text-xs font-mono ${metricType === 'schwarzschild' ? 'text-primary' : 'text-muted-foreground'}`}>SCHW</span>
          <Switch 
            checked={metricType === 'kerr'} 
            onCheckedChange={(c) => setMetricType(c ? 'kerr' : 'schwarzschild')}
          />
          <span className={`text-xs font-mono ${metricType === 'kerr' ? 'text-primary' : 'text-muted-foreground'}`}>KERR</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <Label className="text-xs text-muted-foreground uppercase flex items-center gap-1">
              Mass <span className="font-mono text-foreground font-bold">M</span>
            </Label>
            <span className="font-mono text-sm">{mass.toFixed(1)} M☉</span>
          </div>
          <Slider 
            value={[mass]} 
            min={1} max={100} step={0.1} 
            onValueChange={([v]) => setMass(v)}
          />
        </div>

        <div className={`space-y-2 transition-opacity ${metricType === 'schwarzschild' ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
          <div className="flex justify-between items-end">
            <Label className="text-xs text-muted-foreground uppercase flex items-center gap-1">
              Spin <span className="font-mono text-foreground font-bold">a/M</span>
            </Label>
            <span className="font-mono text-sm">{spin.toFixed(3)}</span>
          </div>
          <Slider 
            value={[spin]} 
            min={0} max={0.998} step={0.001} 
            onValueChange={([v]) => setSpin(v)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-end">
            <Label className="text-xs text-muted-foreground uppercase flex items-center gap-1">
              Observer Dist <span className="font-mono text-foreground font-bold">r</span>
            </Label>
            <span className="font-mono text-sm">{observerRadius.toFixed(1)} M</span>
          </div>
          <Slider 
            value={[observerRadius]} 
            min={3} max={50} step={0.1} 
            onValueChange={([v]) => setObserverRadius(v)}
          />
        </div>
      </div>
    </div>
  );
}
