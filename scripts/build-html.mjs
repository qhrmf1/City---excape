import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Package the already-built game as one offline HTML file with no file:// imports.
const dist=new URL('../dist/',import.meta.url);
let html=await readFile(new URL('index.html',dist),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)];
if(scripts.length!==1)throw new Error('Expected exactly one JavaScript bundle. Update the packager for split bundles.');
const js=await readFile(new URL(scripts[0][1].replace(/^\//,''),dist),'utf8');
// Fail clearly if a later build introduces imports, exports or another module-only feature.
new vm.Script(js,{filename:'city-escape-bundle.js'});
html=html.replace(scripts[0][0],'');
const styles=[...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
for(const style of styles){
  const css=await readFile(new URL(style[1].replace(/^\//,''),dist),'utf8');
  html=html.replace(style[0],()=>`<style>${css.replace(/<\/style/gi,'<\\/style')}</style>`);
}
const inline=`(()=>{\n${js.replace(/<\/script/gi,'<\\/script')}\n})();`;
new vm.Script(inline,{filename:'city-escape-offline.js'});
html=html.replace('</body>',()=>`<script>\n${inline}\n</script></body>`);
const output=new URL('../../도시대탈출.html',import.meta.url);
await writeFile(output,html,'utf8');
const repositoryOutput=new URL('../play.html',import.meta.url);
await writeFile(repositoryOutput,html,'utf8');
console.log(`Repository HTML: ${fileURLToPath(repositoryOutput)}`);
console.log(`Offline HTML: ${fileURLToPath(output)}`);
