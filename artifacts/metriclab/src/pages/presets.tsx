import React from 'react';
import { Link, useLocation } from 'wouter';
import { useListPresets, useGetPhysicsSummary, useDeletePreset, getListPresetsQueryKey, getGetPhysicsSummaryQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Trash2, ExternalLink } from 'lucide-react';

export default function PresetsPage() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: summary, isLoading: isSummaryLoading } = useGetPhysicsSummary();
  const { data: presets, isLoading: isPresetsLoading } = useListPresets();
  const deletePreset = useDeletePreset();

  const handleDelete = (id: number) => {
    deletePreset.mutate({ id }, {
      onSuccess: () => {
        toast.success("Preset purged from databanks.");
        queryClient.invalidateQueries({ queryKey: getListPresetsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPhysicsSummaryQueryKey() });
      },
      onError: (err) => {
        toast.error("Purge failed.");
      }
    });
  };

  const loadPreset = (id: number) => {
    setLocation(`/?preset=${id}`);
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-background overflow-hidden font-sans">
      <div className="p-6 border-b border-border bg-card/30">
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <span className="text-primary font-mono">{'>'}</span> DATABANKS
        </h1>
        <p className="text-sm text-muted-foreground font-mono mt-1">SAVED METRIC CONFIGURATIONS</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        
        {/* Summary Stats */}
        <section>
          <h2 className="text-xs font-bold font-mono text-muted-foreground mb-4 uppercase tracking-widest border-b border-border/50 pb-2">Global Telemetry</h2>
          {isSummaryLoading ? (
            <div className="font-mono text-sm text-primary animate-pulse">FETCHING TELEMETRY...</div>
          ) : summary ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-card border border-border p-4 rounded-lg flex flex-col justify-center">
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Total Configurations</div>
                <div className="text-2xl font-bold font-mono text-foreground mt-1">{summary.totalPresets}</div>
              </div>
              <div className="bg-card border border-border p-4 rounded-lg flex flex-col justify-center">
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Schwarzschild vs Kerr</div>
                <div className="text-xl font-bold font-mono text-primary mt-1">
                  {summary.schwarzschildCount} <span className="text-muted-foreground font-normal text-sm">/</span> {summary.kerrCount}
                </div>
              </div>
              <div className="bg-card border border-border p-4 rounded-lg flex flex-col justify-center">
                <div className="text-[10px] text-[hsl(330,80%,60%)] font-mono uppercase">Extremal Geometries (a {'>'} 0.9)</div>
                <div className="text-2xl font-bold font-mono text-foreground mt-1">{summary.extremalCount}</div>
              </div>
              <div className="bg-card border border-border p-4 rounded-lg flex flex-col justify-center">
                <div className="text-[10px] text-muted-foreground font-mono uppercase">Avg Spin Parameter</div>
                <div className="text-2xl font-bold font-mono text-secondary mt-1">{summary.averageSpin.toFixed(3)}</div>
              </div>
            </div>
          ) : (
            <div className="font-mono text-sm text-muted-foreground">DATA UNAVAILABLE</div>
          )}
        </section>

        {/* Presets List */}
        <section>
          <h2 className="text-xs font-bold font-mono text-muted-foreground mb-4 uppercase tracking-widest border-b border-border/50 pb-2">Saved Records</h2>
          
          {isPresetsLoading ? (
            <div className="font-mono text-sm text-primary animate-pulse">ACCESSING RECORDS...</div>
          ) : presets && presets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {presets.map(preset => (
                <Card key={preset.id} className="bg-card/50 hover:bg-card transition-colors border-border relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(preset.id)}>
                      <Trash2 size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/20" onClick={() => loadPreset(preset.id)}>
                      <ExternalLink size={14} />
                    </Button>
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-mono text-foreground truncate pr-16">{preset.name}</CardTitle>
                    <div className="text-[10px] text-muted-foreground font-mono">
                      ID: {preset.id.toString().padStart(4, '0')} | {format(new Date(preset.createdAt), 'yyyy-MM-dd HH:mm:ss')}
                    </div>
                  </CardHeader>
                  <CardContent className="font-mono text-xs text-muted-foreground space-y-1">
                    <div className="flex justify-between">
                      <span>TYPE</span>
                      <span className="text-primary">{preset.metricType.toUpperCase()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>MASS</span>
                      <span className="text-foreground">{preset.mass.toFixed(2)} M</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SPIN</span>
                      <span className="text-foreground">{preset.spin.toFixed(3)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>OBS DIST</span>
                      <span className="text-foreground">{preset.observerRadius.toFixed(2)} M</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center border border-dashed border-border rounded-lg bg-card/20">
              <p className="font-mono text-muted-foreground">NO RECORDS FOUND IN DATABANKS.</p>
              <Button variant="outline" className="mt-4 font-mono text-xs uppercase" onClick={() => setLocation('/')}>
                RETURN TO LAB
              </Button>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
