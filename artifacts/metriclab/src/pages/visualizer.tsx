import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useCalculatePhysics, useCreatePreset, useGetPreset, getGetPresetQueryKey } from '@workspace/api-client-react';
import { SpacetimeCanvas } from '@/components/visualizer/SpacetimeCanvas';
import { InstrumentReadout } from '@/components/visualizer/InstrumentReadout';
import { Controls } from '@/components/visualizer/Controls';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

export default function VisualizerPage() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const presetId = searchParams.get('preset');
  
  const [mass, setMass] = useState(10);
  const [spin, setSpin] = useState(0);
  const [observerRadius, setObserverRadius] = useState(20);
  const [metricType, setMetricType] = useState<'schwarzschild' | 'kerr'>('schwarzschild');
  
  const calculatePhysics = useCalculatePhysics();
  const createPreset = useCreatePreset();
  const queryClient = useQueryClient();

  const { data: presetData } = useGetPreset(Number(presetId), {
    query: {
      enabled: !!presetId && !isNaN(Number(presetId)),
      queryKey: getGetPresetQueryKey(Number(presetId))
    }
  });

  // Load preset on mount if available
  useEffect(() => {
    if (presetData) {
      setMass(presetData.mass);
      setSpin(presetData.spin);
      setObserverRadius(presetData.observerRadius);
      setMetricType(presetData.metricType as 'schwarzschild' | 'kerr');
      toast.success(`Loaded configuration: ${presetData.name}`);
      // Remove query param without triggering full reload
      window.history.replaceState({}, '', '/');
    }
  }, [presetData]);

  const [presetName, setPresetName] = useState('');

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Debounced API call for physics calc
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      calculatePhysics.mutate({
        data: {
          mass,
          spin: metricType === 'schwarzschild' ? 0 : spin,
          observerRadius,
          metricType
        }
      });
    }, 100);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [mass, spin, observerRadius, metricType]);

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    createPreset.mutate({
      data: {
        name: presetName,
        mass,
        spin: metricType === 'schwarzschild' ? 0 : spin,
        observerRadius,
        metricType
      }
    }, {
      onSuccess: () => {
        toast.success("Preset saved to databanks.");
        setIsDialogOpen(false);
        setPresetName('');
      },
      onError: (err) => {
        toast.error(`Error saving preset: ${err.error?.error || 'Unknown error'}`);
      }
    });
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans">
      
      {/* Left panel: Controls */}
      <div className="w-80 border-r border-border bg-card/50 backdrop-blur flex flex-col z-10 shrink-0">
        <div className="p-4 border-b border-border">
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            MetricLab AI
          </h1>
          <p className="text-xs text-muted-foreground font-mono mt-1">GENERAL RELATIVITY ENGINE v1.0</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          <Controls 
            mass={mass} setMass={setMass}
            spin={spin} setSpin={setSpin}
            observerRadius={observerRadius} setObserverRadius={setObserverRadius}
            metricType={metricType} setMetricType={setMetricType}
          />
        </div>
        
        <div className="p-4 border-t border-border mt-auto">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full font-mono text-xs uppercase" variant="outline">
                Save Config to Databanks
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] border-primary/30">
              <DialogHeader>
                <DialogTitle className="font-mono uppercase text-primary">Save Metric Configuration</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4 font-mono text-sm">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right text-muted-foreground">
                    IDENTIFIER
                  </Label>
                  <Input 
                    id="name" 
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    className="col-span-3 bg-card border-border" 
                    placeholder="e.g. Near-Extremal Kerr"
                  />
                </div>
                <div className="bg-muted/50 p-3 rounded text-xs space-y-1 text-muted-foreground ml-16">
                  <div>TYPE: {metricType.toUpperCase()}</div>
                  <div>MASS: {mass.toFixed(1)} M☉</div>
                  {metricType === 'kerr' && <div>SPIN: {spin.toFixed(3)}</div>}
                  <div>OBS DIST: {observerRadius.toFixed(1)} M</div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSavePreset} disabled={createPreset.isPending} className="font-mono text-xs uppercase">
                  {createPreset.isPending ? 'TRANSMITTING...' : 'COMMIT TO MEMORY'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main panel: WebGL Canvas */}
      <div className="flex-1 relative p-4 flex flex-col">
        <div className="flex-1 relative border border-border/50 rounded-lg overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]">
          <SpacetimeCanvas 
            mass={mass} 
            spin={spin} 
            observerRadius={observerRadius} 
            metricType={metricType}
            result={calculatePhysics.data}
          />
        </div>
      </div>

      {/* Right panel: Data Readouts */}
      <div className="w-80 border-l border-border bg-card/50 backdrop-blur flex flex-col z-10 shrink-0">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-xs font-bold font-mono tracking-widest text-muted-foreground uppercase">Telemetry</h2>
          {calculatePhysics.isPending && (
            <span className="text-[10px] font-mono text-primary animate-pulse">CALCULATING...</span>
          )}
        </div>
        <div className="flex-1 p-4 overflow-hidden">
          <InstrumentReadout 
            result={calculatePhysics.data} 
            isLoading={calculatePhysics.isPending} 
          />
        </div>
      </div>

    </div>
  );
}
