/**
 * General Relativity physics engine.
 * Computes metric quantities, GR observables, and tensor components
 * for Schwarzschild and Kerr black hole spacetimes.
 * All units: G = c = 1, radii in units of M.
 */

export interface PhysicsInputParams {
  mass: number;          // in solar masses (for display only; math is dimensionless)
  spin: number;          // dimensionless a/M in [0, 0.998]
  observerRadius: number; // r/M
  metricType: "schwarzschild" | "kerr";
}

export interface MetricTensorComponents {
  g_tt: number;
  g_rr: number;
  g_theta_theta: number;
  g_phi_phi: number;
  g_t_phi: number | null;
}

export interface PhysicsResultData {
  metricType: string;
  mass: number;
  spin: number;
  observerRadius: number;
  schwarzschildRadius: number;
  innerHorizon: number | null;
  outerHorizon: number;
  photonSphereRadius: number;
  iscoRadius: number;
  ergosphereRadius: number | null;
  gravitationalRedshift: number;
  timeDilationFactor: number;
  shadowRadius: number;
  lightDeflectionAngle: number;
  orbitalVelocity: number | null;
  framesDraggingRate: number | null;
  specificAngularMomentum: number;
  escapeVelocity: number;
  tensorComponents: MetricTensorComponents;
}

/** Clamp spin to avoid coordinate singularities near extremal Kerr */
function clampSpin(a: number): number {
  return Math.min(Math.max(a, 0), 0.998);
}

/** Schwarzschild spacetime calculation */
function calculateSchwarzschild(params: PhysicsInputParams): PhysicsResultData {
  const { mass, observerRadius } = params;
  // r_s = 2M (Schwarzschild radius)
  const rs = 2.0;
  const r = observerRadius;

  // Prevent observer inside horizon
  const rSafe = Math.max(r, rs + 0.01);

  // Metric factor f = 1 - r_s/r
  const f = 1 - rs / rSafe;

  // Photon sphere: r = 3M
  const photonSphere = 3.0;

  // ISCO: r = 6M
  const isco = 6.0;

  // Shadow radius: r_sh = 3√3 M ≈ 5.196 M
  const shadowRadius = 3 * Math.sqrt(3);

  // Gravitational redshift factor (received/emitted frequency ratio at infinity)
  const timeDilationFactor = Math.sqrt(f);

  // Gravitational redshift z = 1/sqrt(f) - 1
  const gravitationalRedshift = 1 / timeDilationFactor - 1;

  // Light deflection angle (first-order): α = 4M/b where b ≈ r for far-field
  // More precisely for photon at periapsis b: α = 4M/b ≈ 4M/r for large r
  const lightDeflectionAngle = 4.0 / rSafe; // in radians (units of M, r)

  // Circular orbital velocity: v = sqrt(M/r) / (1 - rs/r) ... Kepler + GR correction
  // For equatorial circular orbits: v_circ = sqrt(M/(r - 3M)) ... requires r > 3M
  let orbitalVelocity: number | null = null;
  if (rSafe > isco) {
    // v in units of c: v = sqrt(M/r) / (1 + sqrt(M/r))  (approximate for r >> rs)
    // Proper GR: v_circ = sqrt(M/r^3) * r / (1 - 3M/r) ... simplified
    orbitalVelocity = Math.sqrt(1 / rSafe) / (1 - 3 / rSafe);
    orbitalVelocity = Math.min(orbitalVelocity, 0.9999);
  }

  // Escape velocity: v_esc = sqrt(2M/r) = sqrt(rs/r)
  const escapeVelocity = Math.sqrt(rs / rSafe);

  // Metric tensor at (r, θ=π/2):
  const g_tt = -(1 - rs / rSafe);
  const g_rr = 1 / (1 - rs / rSafe);
  const g_theta_theta = rSafe * rSafe;
  const g_phi_phi = rSafe * rSafe; // sin²θ = 1 at equator

  return {
    metricType: "schwarzschild",
    mass,
    spin: 0,
    observerRadius: rSafe,
    schwarzschildRadius: rs,
    innerHorizon: null,
    outerHorizon: rs,
    photonSphereRadius: photonSphere,
    iscoRadius: isco,
    ergosphereRadius: null,
    gravitationalRedshift,
    timeDilationFactor,
    shadowRadius,
    lightDeflectionAngle,
    orbitalVelocity,
    framesDraggingRate: null,
    specificAngularMomentum: 0,
    escapeVelocity,
    tensorComponents: {
      g_tt,
      g_rr,
      g_theta_theta,
      g_phi_phi,
      g_t_phi: null,
    },
  };
}

/** Kerr spacetime calculation (Boyer-Lindquist coordinates) */
function calculateKerr(params: PhysicsInputParams): PhysicsResultData {
  const { mass, observerRadius } = params;
  const a = clampSpin(params.spin); // dimensionless a/M
  const r = observerRadius;

  // Schwarzschild radius (always 2M regardless of spin)
  const rs = 2.0;

  // Event horizons: r± = M ± sqrt(M² - a²)  (M=1 in dimensionless units)
  const discriminant = 1 - a * a;
  const sqrtDisc = Math.sqrt(Math.max(discriminant, 0));
  const rPlus = 1 + sqrtDisc;  // outer horizon
  const rMinus = 1 - sqrtDisc; // inner (Cauchy) horizon

  // Observer must be outside outer horizon
  const rSafe = Math.max(r, rPlus + 0.01);

  // Kerr metric functions at equatorial plane (θ = π/2, cos θ = 0)
  // Σ = r² + a²cos²θ = r² at equator
  const Sigma = rSafe * rSafe; // equatorial
  // Δ = r² - 2Mr + a²  (M=1)
  const Delta = rSafe * rSafe - 2 * rSafe + a * a;

  // Metric components (equatorial, θ=π/2):
  // g_tt = -(1 - 2r/Σ) = -(1 - 2/r) at equator
  const g_tt = -(1 - rs / rSafe); // same as Schwarzschild at equator in t-direction
  // g_rr = Σ/Δ = r²/Δ at equator
  const g_rr = Sigma / Delta;
  // g_θθ = Σ = r² at equator
  const g_theta_theta = Sigma;
  // g_φφ = (r² + a² + 2a²r/Σ)sin²θ = r² + a² + 2a²/r at equator
  const g_phi_phi = rSafe * rSafe + a * a + 2 * a * a / rSafe;
  // g_tφ = -2ar/Σ * sin²θ = -2a/r at equator (frame-dragging off-diagonal)
  const g_t_phi = -(2 * a) / rSafe;

  // Ergosphere at equatorial plane: r_erg = 2M (always, for equatorial plane)
  const ergosphereRadius = 2.0;

  // Photon sphere (prograde equatorial):
  // r_ph = 2M(1 + cos(2/3 * arccos(-a/M)))
  const photonSphere = 2 * (1 + Math.cos((2 / 3) * Math.acos(-a)));

  // ISCO (Bardeen, Press, Teukolsky 1972):
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  // Prograde ISCO: r_isco = M(3 + Z2 - sqrt((3-Z1)(3+Z1+2*Z2)))
  const iscoRadius = 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));

  // Shadow radius: r_sh ≈ sqrt(27) for Schwarzschild, slightly modified for Kerr
  // Approximate: r_shadow ≈ sqrt(27) - a * 0.5 for prograde
  const shadowRadius = Math.sqrt(27) - a * 0.5;

  // Time dilation at observer location (equatorial Kerr):
  // sqrt(-g_tt - 2Ω g_tφ - Ω² g_φφ) where Ω is angular velocity
  // For a static observer approximation: sqrt(Δ * Σ / (r² + a²)²) at equator
  const timeDilationFactor = Math.sqrt((Delta * Sigma) / Math.pow(rSafe * rSafe + a * a, 2));

  // Gravitational redshift (z = 1/timeDilationFactor - 1)
  const gravitationalRedshift = 1 / Math.max(timeDilationFactor, 1e-10) - 1;

  // Frame-dragging angular velocity (Lense-Thirring): Ω_LT = 2Mar/Σ² ... at equator:
  // Ω_LT = 2Ma/r³
  const framesDraggingRate = 2 * a / (rSafe * rSafe * rSafe);

  // Light deflection (Kerr equatorial, prograde approximation):
  const lightDeflectionAngle = 4 / rSafe + (4 * a) / (rSafe * rSafe);

  // Orbital velocity (prograde, equatorial Kerr):
  let orbitalVelocity: number | null = null;
  if (rSafe > iscoRadius + 0.1) {
    // v_circ = (sqrt(M) ± a/sqrt(r^3)) / (sqrt(r) ∓ a * sqrt(M/r^3))
    // Prograde approximation:
    const sqrtR = Math.sqrt(rSafe);
    orbitalVelocity = (sqrtR - a / rSafe) / (rSafe - 3 + 2 * a / sqrtR);
    orbitalVelocity = Math.abs(orbitalVelocity);
    orbitalVelocity = Math.min(orbitalVelocity, 0.9999);
  }

  // Escape velocity (Kerr equatorial):
  const escapeVelocity = Math.min(Math.sqrt(rs / rSafe), 0.9999);

  return {
    metricType: "kerr",
    mass,
    spin: a,
    observerRadius: rSafe,
    schwarzschildRadius: rs,
    innerHorizon: rMinus,
    outerHorizon: rPlus,
    photonSphereRadius: photonSphere,
    iscoRadius,
    ergosphereRadius,
    gravitationalRedshift,
    timeDilationFactor,
    shadowRadius,
    lightDeflectionAngle,
    orbitalVelocity,
    framesDraggingRate,
    specificAngularMomentum: a,
    escapeVelocity,
    tensorComponents: {
      g_tt,
      g_rr,
      g_theta_theta,
      g_phi_phi,
      g_t_phi,
    },
  };
}

export function calculateGR(params: PhysicsInputParams): PhysicsResultData {
  if (params.metricType === "kerr" && params.spin > 0) {
    return calculateKerr(params);
  }
  return calculateSchwarzschild({ ...params, spin: 0 });
}
