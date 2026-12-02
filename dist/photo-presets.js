// Picture mode resolves procedural structure unavailable to live variants,
// with progressively finer ray integration and genuinely distinct subpixel rays.
// It does not wait out a timer or change the interactive quality preset.
export const PHOTO_PRESETS = Object.freeze([
 Object.freeze({id:'quick',label:'Quick · current frame',width:0,samples:1,steps:0,detail:0,budgetMs:0}),
 Object.freeze({id:'high',label:'Studio · up to 4K · 8 samples',width:3840,samples:8,steps:1536,detail:2,budgetMs:Infinity}),
 Object.freeze({id:'maximum',label:'Exhibition · up to 5K · 32 samples',width:5120,samples:32,steps:3072,detail:3,budgetMs:Infinity})
]);
