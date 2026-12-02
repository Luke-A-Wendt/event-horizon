// The key is also the permanent lesson address. Equations use geometric units
// (G = c = 1) for compact objects unless conventional units are written out.
function note(equation,...paragraphs){return {equation,paragraphs};}
export const STUDY_NOTES={
 'tidal-stretching':note(
  'd²ξᵣ/dτ² = 2Mξᵣ/r³     ·     d²ξ⊥/dτ² = −Mξ⊥/r³',
  'Imagine releasing a cloud of beads whose members initially have zero velocity relative to its center. Each bead is freely falling. A ruler carried by the center measures a separation ξ between neighboring beads. Its second derivative with respect to proper time τ measures their relative acceleration.',
  'With G = c = 1, M is the central mass and r is the falling center’s areal radius. Curvature stretches a radial separation and compresses each of the two transverse separations. Halving r multiplies those tidal coefficients by eight. The dashed circle records the initial shape so you can see both changes in the falling frame.'),
 'photon-sphere':note(
  'd²u/dφ² + u = 3Mu²     ·     u = 1/r     ·     bcrit = 3√3 M',
  'An equatorial light ray in Schwarzschild spacetime can be plotted against its azimuth φ using the reciprocal radius u. For a circular ray the second derivative is zero, giving u = 3Mu². Its positive root gives r = 3M. A small disturbance then grows. To first order its perturbation obeys δu″ = δu.',
  'The impact parameter b is angular momentum divided by energy for a ray arriving from far away. Reduce the separation between the three launch parameters. Near the threshold, a ray can sweep through a large angle before its eventual capture or escape. Playback advances all rays by the same angle.'),
 'isco-stability':note(
  'V(r) = (1 − 2M/r)(1 + ℓ²/r²)     ·     (dr/dτ)² = E² − V(r)',
  'Here ℓ and E are angular momentum and energy per unit rest mass. Differentiate the radial energy equation along the orbit to obtain d²r/dτ² = −½ dV/dr. A circular orbit sits at zero slope. At a minimum, displacement to either side produces acceleration back toward the circular radius. At r = 6M the minimum and maximum meet and the restoring term vanishes.',
  'Give all three particles the same small inward velocity. The outer tracer at 7.9M oscillates about a stable orbit. At 5.3M the disturbance grows, and even the tracer starting exactly at 6M can plunge after a finite inward kick.'),
 'kerr-orbit-comparison':note(
  'Tpro/M = 2π(Rpro³ᐟ² + χ)     ·     Tretro/M = 2π(Rretro³ᐟ² − χ)',
  'R = r/M is the equatorial orbit radius in mass units, and χ = J/M² is the dimensionless spin. Each particle is placed at its own innermost stable circular orbit. These periods refer to time measured at infinity.',
  'Turn the spin down to zero. Both radii reach 6M and both periods agree, even though the particles still travel in opposite directions. Increasing spin draws the prograde orbit inward and pushes the retrograde orbit outward.'),
 'kerr-ergosphere':note(
  'rstatic(θ) = M + √(M² − a² cos²θ)     ·     r₊ = M + √(M² − a²)',
  'The spin length a = J/M sets two distinct surfaces. The horizon r₊ has constant coordinate radius. The outer static limit depends on latitude θ. They touch at the poles and separate at the equator.',
  'At fixed radius and latitude, insert Ω = dφ/dt into ds² = 0. The two roots of gφφΩ² + 2gtφΩ + gtt = 0 give the angular speeds of light. A massive observer must lie strictly between them. Move the equatorial observer into the ergosphere. Both bounds then point in the spin direction, and the zero mark falls outside the allowed interval.'),
 'black-holes-head-on-parallel':note(
  'Jinitial = 2χm²     ·     χf ≈ Jinitial/(2m)² = χ/2',
  'Take two equal masses m, each carrying spin angular momentum χm² along the collision axis. A straight approach contributes zero orbital angular momentum. With parallel arrows their angular momenta add.',
  'The spin readout divides by the square of the final mass. At χ = 0.8, doubling both the angular momentum and the component mass gives an estimated remnant spin of 0.4. This estimate neglects radiated energy and angular momentum.'),
 'black-holes-head-on-opposite':note(
  'Jinitial = (+χm²) + (−χm²) + 0 = 0',
  'Equal masses and equal, opposite axial spins allow a half-turn about a transverse axis that exchanges the holes and reverses the collision axis. Add the two signed spins and the zero orbital term. The net angular momentum vanishes even when the individual spins are large.',
  'Increase the component spin and follow the final marker. The remnant stays nonrotating in this symmetric configuration. Outgoing radiation can carry energy even when its net angular momentum vanishes.'),
 'merger':note(
  'Jf = S₁ + S₂ + L − Jrad     ·     χf = Jf/Mf²',
  'For this aligned inspiral, both spin vectors S and the orbital angular momentum L point along the same axis. At initial separation 15M the leading circular estimate gives L/M² = √15/4 for equal masses. Here M is the sum of the initial masses.',
  'The remnant readout uses a fit to numerical black-hole mergers by Barausse and Rezzolla. The orbit drawn on the grid is prescribed. Set the component spin to zero and the final marker still rotates because the orbit supplied angular momentum.'),
 'black-holes-spiral-opposite':note(
  'S₁ + S₂ = 0     ·     Jf = L − Jrad',
  'One hole spins with the orbit and the other spins against it. For equal masses and equal spin magnitudes, the intrinsic spins cancel. The initial orbital angular momentum points perpendicular to the plane and survives that cancellation.',
  'The fit first averages the two signed spins. Their mean stays zero as the slider changes. The orbital contribution then gives a fitted dimensionless remnant spin of about 0.69. Compare the opposite-spin head-on case, whose orbital contribution is zero.'),
 'white-holes-head-on-parallel':note(
  'L = 0     ·     (S₁ + S₂)/M² = χ/2',
  'A white-hole horizon reverses the causal orientation of the black-hole boundary. A positive mass m still contributes positively to the total mass M = 2m. Here the two spins point along the same global axis, giving 2χm² of intrinsic angular momentum.',
  'Watch the gap reach its minimum and compare the orbital and spin readouts. The diagram prescribes the approach up to this separation. A physical continuation would require initial data for the surrounding spacetime and its radiation.'),
 'white-holes-head-on-opposite':note(
  'L = 0     ·     S₁/M² = +χ/4     ·     S₂/M² = −χ/4',
  'Using the total mass M = 2m to scale each component’s angular momentum gives equal and opposite contributions. The two spin arrows remain visible while their sum stays zero through the straight approach.',
  'Zero total angular momentum is one constraint on initial data. It does not select a unique spacetime evolution for two approaching white-hole boundaries. The experiment holds the pair at a finite gap.'),
 'white-holes-spiral-parallel':note(
  'Jinitial/M² ≈ χ/2 + ¼√(d/M)',
  'At separation d the leading circular estimate is L = μ√(Md), where the reduced mass μ equals M/4 for an equal-mass pair. Both white-hole spins are parallel to the orbital normal, so their signed sum adds to L.',
  'Compare the initial orbital marker with the same-spin head-on experiment. The prescribed sweep introduces the orbital contribution. The displayed number describes the starting orbit, while the drawn boundary motion illustrates a hypothetical encounter.'),
 'white-holes-spiral-opposite':note(
  '(S₁ + S₂)/M² = 0     ·     Linitial/M² ≈ √15/4',
  'The two white-hole spins cancel along the orbital normal. Their centers still circle a common midpoint, carrying a leading orbital angular momentum of √15/4 in units of M² at d = 15M.',
  'Change the spin magnitude and watch which readout responds. Each component changes by the same amount in opposite directions, while the prescribed starting orbit retains its original angular momentum estimate. The subsequent strong-field outcome is unspecified.'),
 'mixed-holes-head-on-parallel':note(
  'M = mBH + mWH = 2m     ·     S₁ + S₂ = 2χm²',
  'The horizon symbols distinguish a future black-hole boundary and a past white-hole boundary. For this experiment each component has the same positive mass m. Aligned spins therefore add with the same sign despite the different horizon types.',
  'Along a straight line the two centers have no orbital angular momentum about their midpoint. The approach stops with a gap. The two opposite causal orientations alone give no mechanism for mass or spin annihilation.'),
 'mixed-holes-head-on-opposite':note(
  'S₁ + S₂ = 0     ·     Linitial = 0     ·     Minitial = 2m',
  'Here the black-hole spin and white-hole spin point in opposite directions along the collision line. Equal magnitudes cancel in the angular momentum sum. The initial masses still add.',
  'Scrub to closest approach and compare the spin arrows with the mass scale. Vanishing net spin by itself cannot establish a flat exterior or the formation of a Schwarzschild remnant in this hypothetical mixed pair.'),
 'mixed-merger':note(
  'Jinitial/M² ≈ χ/2 + √15/4',
  'Both equally massive components rotate with the orbital motion. The first term measures their combined intrinsic spin in units of total mass squared. The second estimates the initial orbital contribution at d = 15M.',
  'Follow the dark and light boundaries as they spiral inward. Their shapes designate black and white horizons. The curve is prescribed and ends at a finite separation, so the exercise assigns an initial angular momentum budget without assuming a final remnant.'),
 'mixed-holes-spiral-opposite':note(
  'Jinitial ≈ L     ·     L ≈ (M/4)√(Md)',
  'The signed intrinsic spins of the black and white components cancel normal to the orbital plane. Each moving center also contributes position crossed with momentum. Those two orbital contributions point in the same direction.',
  'Increasing the two spin magnitudes leaves the initial net budget unchanged. Compare the straight mixed encounter to isolate the effect of the orbit. Both reach a prescribed minimum separation.'),
 'white-hole-fission':note(
  't → −t     ·     p → −p     ·     J → −J',
  'Reversing a merger reverses the momenta p of matter and the angular momentum J. It also reverses the radiation boundary conditions. Outgoing wavefronts in the merger become incoming wavefronts in the reversed history.',
  'Watch a pulse converge and the single white-hole marker resolve into two separating daughters. This is a specially prepared time reversal of an axial trajectory. Generic perturbations of an isolated white hole pose a separate stability problem.'),
 'schwarzschild-bridge-slice':note(
  'z(r) = ±2√[2M(r − 2M)]     ·     dT = ±dX for radial light',
  'On the time-symmetric slice of the extended Schwarzschild spacetime, the embedding height z reproduces proper lengths around the equator. The two signs give two exterior sheets joined at the sphere r = 2M. The vertical embedding direction represents geometry of the slice.',
  'Now follow either inward light ray in Kruskal coordinates X and T. Future-directed radial light follows a 45° line and meets the future singularity. The spatial connection seen on the left therefore provides no causal route between the exteriors.'),
 'two-bridges-approach':note(
  'dlocal = (dside, dup, dnormal) → (−dside, dup, −dnormal)',
  'Each circular aperture has a local side, up, and outward-normal axis. On crossing, the ray direction d undergoes a half-turn about the up axis and is expressed in its partner’s frame. Applying the reverse map brings the ray back to its original orientation.',
  'Follow a landmark inside a cyan aperture as an amber rim approaches. Cyan links to cyan and amber to amber throughout. Only the positions and viewing angles change. This window construction illustrates two independent pairings in a flat exterior.'),
 'nearby-wormhole-mouths':note(
  'pexit = B + R(pentry − A)     ·     dexit = R dentry',
  'Here A and B are the mouth centers, and R carries a point offset or ray direction from one mouth frame to its partner’s frame with a half-turn. A ray emerging into the common exterior can strike a mouth again and undergo the same mapping.',
  'Vary orientation while holding the minimum separation fixed. The beacon can appear directly and through a mouth, while facing apertures can frame smaller views of each other. The renderer follows up to three links. The finite-gap trajectory supplies an optical experiment without prescribing a topology change.'),
 'wormhole-light-travel':note(
  'texterior = D/c     ·     tthroat = L/c     ·     |Δt| = |D − L|/c',
  'A single emission event sends two pulses to the same stationary receiver. D is the exterior optical length and L is the throat optical length. In this ultrastatic example synchronized clocks share a common time and each travel time equals path length divided by c.',
  'Lengths on the controls are light-seconds, so the numerical values also give travel times in seconds. Make the routes equally long to see both pulses register together. The curve drawn between the mouths illustrates the route and carries no independent distance scale.'),
 'gw-plus':note(
  'δLₐ/L = ½h₊ cos(2α)     ·     δLᵦ/L = −½h₊ cos(2α)',
  'Along the two transverse axes the squared length factors are 1 + h₊ and 1 − h₊. Taking their square roots to first order gives fractional length changes +h₊/2 and −h₊/2. For two equal arms of length L, α is the angle of arm A to the plus axis. In the long-wavelength limit a strain h₊ of 10⁻²¹ gives a 2-attometre change in each aligned 4 km arm.',
  'Rotate the arms to 45°. The ring still deforms, but the differential arm response vanishes. Visual gain magnifies the ring while the physical strain and arm readouts keep their original scale.'),
 'gw-cross':note(
  '(δLₐ − δLᵦ)/L = h× sin(2α)',
  'Cross polarization shears a transverse ring along axes rotated 45° from the plus axes. Its strain h× contributes to the differential arm signal through sin(2α), where α is the orientation of arm A in the drawing.',
  'Start with horizontal and vertical arms. Their first-order length changes vanish even as the ring shears. Rotate the detector by 45° and the same wave now produces the maximum differential response.'),
 'gw-circular':note(
  'h₊ = h₀ cos(ωt)     ·     h× = h₀ sin(ωt)',
  'Equal amplitudes h₀ with a quarter-cycle phase offset produce circular polarization. The principal stretching direction turns through half the strain phase because an ellipse has the same axes after a 180° turn.',
  'Follow a single mass around its reference position, then watch the whole ring. Rotating the arms shifts the phase of their differential signal. For this normally incident ideal circular wave the response amplitude stays the same.'),
 'gw-merger-waveform':note(
  'Δt = 1/4096 s     ·     ΔLₐ − ΔLᵦ = L hdet',
  'Each sampled value hdet is the dimensionless strain of the published GW150914 numerical-relativity template projected onto Hanford. The display interpolates between 1,009 samples spaced about 0.244 milliseconds apart. The source sketch follows the template phase.',
  'Scrub across the crest of the chirp and compare the spacing and height of peaks during ringdown. The arm diagram treats this single projected component as a plus wave to illustrate a response. Recovering both sky polarizations would require more information.'),
 'gw-memory':note(
  'Δh = hafter − hbefore     ·     ΔLₐ/L = ½Δh cos(2α)',
  'An oscillatory burst rides on a gradual strain step in this model. After the oscillations decay, the step leaves a net change Δh between the initial and final states. The distance between free masses can retain a permanent offset.',
  'Scrub past the end of the burst. Compare the final ring with the dashed initial ring and read the remaining differential arm displacement. Its size depends on detector angle, even though the imposed wave memory is unchanged.'),
 'rindler-horizon':note(
  'x = L cosh(aτ/c)     ·     ct = L sinh(aτ/c)     ·     L = c²/a',
  'A rocket with constant proper acceleration a traces a hyperbola in inertial coordinates x and ct. Its own clock reads τ. A right-moving light pulse obeys x − ct = k, fixed by its emission event. The rocket’s x − ct approaches zero from above.',
  'A pulse emitted with k ≤ 0 can never catch the rocket. The accelerated-coordinate plot puts the rocket at a fixed position and covers only its Rindler wedge. Compare which pulses intersect the rocket in the two coordinate systems.'),
 'cosmic-string-lensing':note(
  'δ = 8πGμ/c²     ·     Δθ = δ Dₗₛ/Dₛ',
  'An ideal thin, straight cosmic string with mass per unit length μ produces a conical angular deficit δ. With the string perpendicular to the line of sight, a point source behind the string can send light along two paths. Their apparent angular separation Δθ depends on the lens–source distance relative to the observer–source distance.',
  'The diagram fixes Dₗₛ/Dₛ at one half. Raise the dimensionless tension Gμ/c² to widen the duplicated strip. Follow a spiral arm as the string passes over it. Each portion that appears twice retains its original surface brightness.'),
 'flrw-expansion':note(
  'a(t) ∝ t²ᐟ³     ·     dχ/dt = c/a(t)     ·     1 + z = λobs/λemit = aobs/aemit',
  'In this flat, matter-dominated universe the two galaxies have fixed comoving coordinates χ. Their proper separation grows with the scale factor a(t). A radial light ray covers progressively less comoving distance per unit cosmic time, although its locally measured speed is c.',
  'The emitted wavelength is 450 nm. Select arrival redshift z = 1 and the scale factor doubles over the trip, giving a received wavelength of 900 nm. Compare the increasing separation of the galaxies with the short local rulers, whose proper lengths stay fixed.'),
 'de-sitter-horizon':note(
  'dD/dt = HD − c     ·     D(t) = c/H + (D₀ − c/H) eᴴᵗ',
  'D is an inward photon’s proper distance from the observer on a slice of constant cosmic time. De Sitter expansion has constant H. Write D = aχ. Differentiating gives dD/dt = HD + a dχ/dt. For an inward ray a dχ/dt = −c, so the two terms cancel at D = c/H.',
  'Move the gold emitter across the horizon and compare its pulse with the two references. An interior pulse eventually reaches D = 0. A pulse emitted exactly on the horizon stays there, and an exterior pulse moves to greater proper distance.'),
 'charged-black-hole':note(
  'f(r) = 1 − 2M/r + Q²/r²     ·     r± = M ± √(M² − Q²)',
  'The static Reissner–Nordström solution describes a spherically symmetric charged black hole in electrovacuum. In geometric units M and charge Q have dimensions of length. Set f(r) = 0 and multiply by r² to obtain r² − 2Mr + Q² = 0. Its positive roots give the horizon radii.',
  'At Q = 0 only the Schwarzschild horizon at 2M remains. Increasing |Q| separates the inner horizon from the singular center and moves the outer horizon inward. At |Q| = M both roots coincide and the curve touches zero. The diagram displays the ideal solution’s interior.')
};

// Evidence describes the particular claim being illustrated, independently
// of whether its equation is exact for the chosen geometry.
function evidence(label,condition){return {label,condition};}
const ideal=condition=>evidence('Idealized solution',condition);
const hypothetical=condition=>evidence('Speculative construction',condition);
const headOn=condition=>evidence('Idealized encounter',condition);
const inspiral=condition=>evidence('Observed phenomenon · modeled example',condition);
const whitePair=hypothetical('Requires a spacetime containing two white-hole past horizons. Their approach is prescribed. No initial data or evolution establishing this encounter is supplied, and no white hole has been identified.');
const mixedPair=hypothetical('Requires initial data containing a black-hole future horizon and a white-hole past horizon. A white hole has no established astrophysical formation mechanism. The plotted paths specify a viewing geometry only.');
export const STUDY_EVIDENCE={
 'newton-einstein-apple':evidence('Experimentally tested','An accelerometer measures support while the apple is held and reads zero during free fall in vacuum. The uniform-field approximation applies over a short drop. Tidal differences require measurements at separated points.'),
 'tidal-stretching':evidence('Tested effect · idealized field','Gravity gradients are measurable. These coefficients follow for nearby freely falling particles around a spherical, nonrotating mass, with a cloud small enough for linear geodesic deviation.'),
 'photon-sphere':ideal('The radius 3GM/c² follows for a spherical, nonrotating black hole. Telescope images resolve emission around a central brightness depression. The colored lines here are calculated individual light rays.'),
 'isco-stability':ideal('Assumes freely orbiting particles outside a Schwarzschild black hole. Interpreting real disk emission using the innermost stable orbit also requires a model of gas pressure, radiation, and magnetic stresses.'),
 'kerr-orbit-comparison':ideal('These radii and periods follow for test particles on equatorial circular geodesics of an isolated Kerr black hole. Astronomers infer spin from observations using additional orbit or emission models.'),
 'kerr-ergosphere':ideal('An isolated rotating Kerr geometry predicts a region outside the horizon where holding fixed azimuth is impossible. Its exact plotted boundary is calculated from the metric.'),
 'black-holes-head-on-parallel':headOn('The illustration assumes equal masses, parallel axial spins and zero orbital angular momentum. Its spin estimate neglects losses to gravitational radiation.'),
 'black-holes-head-on-opposite':headOn('An exactly axial collision with equal and opposite spins has a symmetry that forces the final angular momentum to vanish. A small departure from those conditions can leave a rotating remnant.'),
 merger:inspiral('Gravitational-wave observations establish that black holes inspiral and merge. The drawn orbit is schematic and the final spin comes from a fit to numerical solutions for binaries.'),
 'black-holes-spiral-opposite':inspiral('Gravitational waves establish binary black-hole mergers. Equal masses and exactly opposite spins are chosen here to isolate the angular momentum contributed by the orbit.'),
 'white-holes-head-on-parallel':whitePair,
 'white-holes-head-on-opposite':whitePair,
 'white-holes-spiral-parallel':whitePair,
 'white-holes-spiral-opposite':whitePair,
 'mixed-holes-head-on-parallel':mixedPair,
 'mixed-holes-head-on-opposite':mixedPair,
 'mixed-merger':mixedPair,
 'mixed-holes-spiral-opposite':mixedPair,
 'white-hole-fission':hypothetical('A time-reversed merger requires reversing the radiation and the initial and final boundary data as well as the velocities. No such astrophysical system has been identified.'),
 'schwarzschild-bridge-slice':ideal('The eternal vacuum Schwarzschild solution has two exterior regions. Its time-symmetric spatial connection is nontraversable. An ordinary star collapsing in one exterior does not supply the second exterior drawn here.'),
 'two-bridges-approach':hypothetical('Two independent, open traversable throats are assumed. Classical static flaring throats require a violation of the null energy condition. This optical mapping provides no stress tensor, stability calculation, or mechanism to move them.'),
 'nearby-wormhole-mouths':hypothetical('Requires one stable traversable throat opening twice into the same exterior. Classical static flaring throats need stresses violating the null energy condition. The rotating apertures demonstrate possible sightlines in an imposed geometry.'),
 'wormhole-light-travel':hypothetical('Requires stationary synchronized mouths, an open traversable throat and a common time coordinate with unit lapse along both routes. No traversable throat has been observed.'),
 'gw-plus':evidence('Tested theory · idealized signal','Detectors measure differential strain. This pure plus component is one basis pattern in weak-field general relativity, evaluated for a plane wave perpendicular to short detector arms.'),
 'gw-cross':evidence('Tested theory · idealized signal','Plus and cross are two basis tensors defined relative to chosen sky axes. This pure cross waveform isolates how rotating the arms changes their differential signal.'),
 'gw-circular':evidence('Tested theory · idealized signal','Equal-amplitude tensor components in quadrature give this ideal circular wave. Inferring a real source’s polarization requires detector projections and a source or signal model.'),
 'gw-merger-waveform':evidence('Observed event · fitted waveform','Hanford and Livingston recorded GW150914. The curve here samples a numerical-relativity waveform projected onto Hanford, so it shows the modeled signal without the detector noise.'),
 'gw-memory':evidence('Predicted effect · illustrative signal','General relativity predicts a lasting displacement after some wave bursts. The size and shape of the step in this exercise are chosen to show how two freely falling masses retain a new separation.'),
 'rindler-horizon':ideal('This horizon belongs to an observer who continues to accelerate forever in flat spacetime. Ending the acceleration changes which later signals can reach the observer.'),
 'cosmic-string-lensing':hypothetical('Requires a nearly straight cosmic string with the specified tension crossing the line of sight. No confirmed cosmic string has been identified. The model treats its core as negligibly thin.'),
 'flrw-expansion':evidence('Observed expansion · idealized model','Galaxy redshifts and distance measurements support cosmic expansion. The plotted power law applies in a spatially flat universe filled with pressureless matter and a vanishing cosmological constant.'),
 'de-sitter-horizon':ideal('An empty universe with a positive cosmological constant has constant H and an event horizon at c/H. Our measured expansion history includes matter and has a changing H.'),
 'charged-black-hole':ideal('This solution requires spherical symmetry, a persistent electric charge, and electrovacuum outside the source. Astrophysical plasma tends to neutralize large charge. The inner horizon is sensitive to perturbations.')
};
