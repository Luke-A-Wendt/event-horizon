// Each line is a row in the two-column gallery and stays consecutive on mobile.
const galleryRows=[
 ['disk','horizon-watch'],
 ['nasa-shuttle','warp-lab'],
 ['warp-orbit','warp-excursion'],
 ['warp-cruise','gravity-anomaly'],
 ['bridge-planets','earth-vulcan'],
 ['bridge','janus-solar-tour'],
 ['earth-proxima-gates','earth-andromeda-bridge'],
 ['nearby-wormhole-loop','bridge-nebulae'],
 ['solar-system','enterprise-solar-tour'],
 ['shuttle-earth-moon-loop','shuttle-earth-mars-loop'],
 ['shuttle-proxima-direct','warp-proxima-direct'],
 ['shuttle-sgra-direct','warp-sgra-direct'],
 ['solar-system-natural','alpha-centauri-tour'],
 ['proxima-centauri','alpha-centauri'],
 ['iss-earth-orbit','earth-mars-station-ferry'],
 ['empty-space','shuttle-space'],
 ['orbital-expedition','oneill-cylinder'],
 ['ringworld','dyson-swarm'],
 ['toroid-swarm','dyson-garden'],
 ['matrioshka-brain','kardashev-1'],
 ['thorne-zytkow','sagittarius-a'],
 ['ton-618','nebula'],
 ['dust-cathedral','prism-disc'],
 ['rainbow-disc','polar'],
 ['braided-jets','radio-observatory'],
 ['gamma-engine','radiant-descent'],
 ['disruption','planet'],
 ['binary','xray-binary'],
 ['lens-alignment','horizon-hierarchy'],
 ['collapse-cycle','extreme-kerr'],
 ['geometry-orbit','geometry-freefall'],
 ['geometry-freefall-kerr','grid-kerr'],
 ['geometry','white-hole'],
 ['grid-binary','merger'],
 ['mixed-pair-geometry','mixed-merger'],
 ['bridge-blackhole','bridge-whitehole']
];

export function sceneGalleryOrder(presets){
 const remaining=new Set(presets.map(scene=>scene.id));
 const ordered=galleryRows.flat().filter(id=>remaining.delete(id));
 return [...ordered,...remaining];
}
