(function(){
 if(!window.structuredClone) window.structuredClone=function(v){return JSON.parse(JSON.stringify(v))};
 if(!Object.hasOwn) Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
 if(!String.prototype.replaceAll) String.prototype.replaceAll=function(a,b){return this.split(a).join(b)};
 if(!Array.prototype.flatMap) Array.prototype.flatMap=function(fn){return [].concat.apply([],this.map(fn))};
 function report(message){
  var box=document.getElementById('tv-error');
  if(!box){box=document.createElement('div');box.id='tv-error';box.style.cssText='position:fixed;bottom:0;left:0;background:#601f28;color:white;padding:14px;font:18px sans-serif;z-index:99999';document.body.appendChild(box)}
  box.textContent='电视测试版 · '+message;
 }
 window.addEventListener('error',function(e){if(e.message)report(e.message+' · '+(e.filename||'').split('/').pop()+':'+e.lineno)});
 function buttons(){
  var root=document.querySelector('dialog[open]')||document;
  return Array.from(root.querySelectorAll('button:not(:disabled),a[href],select,input')).filter(function(el){return el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=='hidden'});
 }
 window.addEventListener('load',function(){
  var css=document.createElement('style');css.textContent='button:focus,a:focus,input:focus,select:focus{outline:5px solid #ffad00!important;outline-offset:-4px!important}';
  document.head.appendChild(css);
  var first=document.getElementById('drive')||document.getElementById('inside')||buttons()[0];
  if(first)first.focus()
 });
})();

window.tvFrameCounter = (function () {
 var label, frames = 0, start = performance.now();
 return function () {
  frames++;
  var now = performance.now();
  if (now - start < 1500) return;
  if (!label) {
   label = document.createElement('span');
   label.style.cssText = 'position:fixed;bottom:4px;left:50%;z-index:4;color:white;background:#18384dcc;padding:2px 7px;font:14px sans-serif;pointer-events:none';
   document.body.appendChild(label);
  }
  label.textContent = Math.round(frames * 1000 / (now - start)) + ' FPS · '+tvHeight+'p';
  start = now;
  frames = 0;
 };
})();

var tvHeights = [600,720,900];
var tvHeight = Number(localStorage.getItem('yunwan.tv.height'));
if (tvHeights.indexOf(tvHeight) < 0) tvHeight = 720;
function tvPixelBudget() { return tvHeight * tvHeight * 16 / 9; }
var nextMapPaint = 0;
function tvMapDue() {
 var now = performance.now();
 if (now < nextMapPaint) return false;
 nextMapPaint = now + 140;
 return true;
}
window.addEventListener('load',function(){
 var settings = document.getElementById('settings');
 if (!settings) return;
 var button = document.createElement('button');
 button.className = 'switch';
 button.textContent = '电视画质　'+tvHeight+'p';
 button.onclick = function(){
  tvHeight = tvHeights[(tvHeights.indexOf(tvHeight)+1)%tvHeights.length];
  localStorage.setItem('yunwan.tv.height',String(tvHeight));
  resize();
  button.textContent = '电视画质　'+tvHeight+'p';
 };
 settings.appendChild(button);
});

// Small static batches share a draw call within each district. Large repeated
// meshes stay instanced. Only plain, untextured materials use this path.
function tvMergeStaticDetails(batches,scene) {
 var tiles = new Map(), materials = new Map();
 var point = new T.Vector3(), normalMatrix = new T.Matrix3();
 batches.forEach(function(batch,key){
  var mat = batch.mat, geo = batch.geo;
  if (!batch.tile || batch.items.length > 160 || mat.map || mat.transparent ||
      (mat !== solid && mat !== windows) || !geo.attributes.normal) return;
  var bucketKey = batch.tile + mat.uuid, tile = tiles.get(bucketKey);
  if (!tile) {
   tile = {pos:[], normals:[], colors:[], indices:[], range:tvCellRange(batch.tile), mat:mat};
   tiles.set(bucketKey,tile);
  }
  batch.items.forEach(function(item){
   var matrix=item[0], color=item[1], offset=tile.pos.length/3;
   normalMatrix.getNormalMatrix(matrix);
   for (var i=0;i<geo.attributes.position.count;i++){
    point.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(matrix);
    tile.pos.push(point.x,point.y,point.z);
    point.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normalMatrix);
    tile.normals.push(point.x,point.y,point.z);
    tile.colors.push(color.r,color.g,color.b);
   }
   var count=geo.index?geo.index.count:geo.attributes.position.count;
   for(var j=0;j<count;j++) tile.indices.push(offset+(geo.index?geo.index.getX(j):j));
  });
  batches.delete(key);
 });
 tiles.forEach(function(tile){
  var geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(tile.pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(tile.normals,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tile.colors,3));
  geo.setIndex(tile.indices);
  if(!materials.has(tile.mat)){
   var mat=tile.mat.clone();mat.vertexColors=true;materials.set(tile.mat,mat);
  }
  var mesh=new T.Mesh(geo,materials.get(tile.mat));
  geo.computeBoundingBox();mesh.matrixAutoUpdate=false;
  sceneryTiles.push({mesh:mesh,bounds:geo.boundingBox,range:tile.range});scene.add(mesh);
 });
}

// Classify only baked scenery. Moving vehicles, people, signs and the driving
// simulation use separate objects. Long road surfaces keep their full extent.
function tvSceneryCell(x,y,z,w,h,d,geo,mat) {
 var span=Math.max(w,h,d);
 if(span>=70 || (mat!==solid && mat!==windows && mat!==glow && mat!==darkGlass)) return '';
 var range=0;
 if(y>.16 && span<5.5) {
  var thin=Math.min(w,h,d);
  if(span<=1.25 || (thin<.38 && span<3.6)) range=48;
  else if(mat===windows || thin<.5) range=74;
  else if(span<3 && geo!==ball) range=94;
 }
 if(!range && mat!==solid && mat!==windows) return '';
 var size=range?34:105;
 return range+'|'+Math.floor(x/size)+','+Math.floor(z/size);
}
function tvCellRange(cell) {return Number(cell.split('|')[0])||0}
function tvUpdateScenery(volume,eye,tiles) {
 for(var i=0;i<tiles.length;i++){
  var tile=tiles[i], box=tile.bounds,visible=volume.intersectsBox(box);
  if(visible && tile.range){
   var dx=Math.max(0,box.min.x-eye.x,eye.x-box.max.x);
   var dz=Math.max(0,box.min.z-eye.z,eye.z-box.max.z);
   var limit=tile.range+(tile.mesh.visible?6:0);
   visible=dx*dx+dz*dz<=limit*limit;
  }
  tile.mesh.visible=visible;
 }
}


// Keep the station sign and shelter at all distances. This parent controls
// rendering only; each rider keeps its own boarding pose and visibility.
function tvGroupWaitingPassengers(station,platform,people,exiting) {
 var crowd=new T.Group();
 platform.add(crowd);
 people.forEach(function(person){crowd.add(person.a)});
 crowd.add(exiting);
 station.tvCrowd=crowd;
}
function tvShowWaitingPassengers(eye,stops) {
 for(var i=0;i<stops.length;i++){
  var station=stops[i], crowd=station.tvCrowd;
  var reach=crowd.visible?76:68;
  crowd.visible=station.platform.position.distanceToSquared(eye)<reach*reach;
 }
}
