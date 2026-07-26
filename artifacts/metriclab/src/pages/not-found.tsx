import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-background text-foreground font-mono">
      <div className="text-center max-w-md p-8 border border-destructive/30 bg-destructive/5 rounded-lg">
        <h1 className="text-4xl font-bold text-destructive mb-2">404</h1>
        <p className="text-muted-foreground mb-6">NULL GEODESIC DETECTED. NO EVENT HORIZON FOUND AT THIS COORDINATE.</p>
        <Link href="/" className="px-4 py-2 bg-primary/20 text-primary border border-primary/50 hover:bg-primary/40 rounded transition-colors inline-block">
          RETURN TO LAB
        </Link>
      </div>
    </div>
  );
}
