// Native module entry. The packaged editions use their release-bound notebook loader.
export function loadNotebook(){
 return import('./math-experiment-suite.js').then(module=>module.MATH_EXPERIMENTS);
}
