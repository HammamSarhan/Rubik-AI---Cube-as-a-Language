import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { turnFace } from '../cube/state'
const dirs = { R:[1,0,0], L:[-1,0,0], U:[0,1,0], D:[0,-1,0], F:[0,0,1], B:[0,0,-1] }
const signature = c => JSON.stringify(c.map(x=>[x.pos,Object.entries(x.stickers).sort()]).sort((a,b)=>a[0].join().localeCompare(b[0].join())))
export default function CubeView({ cube, onTurn, disabled=false, isArabic=false }) {
  const mount=useRef(null), api=useRef(null), latest=useRef({cube,onTurn,disabled}), mode=useRef(false)
  const [orbit,setOrbit]=useState(false),[inverse,setInverse]=useState(false)
  useEffect(()=>{latest.current={cube,onTurn,disabled};api.current?.update(cube)},[cube,onTurn,disabled])
  useEffect(()=>{
    const host=mount.current,scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;host.appendChild(renderer.domElement)
    const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(5,4.3,6)
    const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=5;controls.maxDistance=14
    scene.add(new THREE.HemisphereLight(0xe4f4ff,0x44413b,3))
    const light=new THREE.DirectionalLight(0xfff7e7,4);light.position.set(4,8,5);light.castShadow=true;light.shadow.mapSize.set(1024,1024);scene.add(light)
    const rim=new THREE.DirectionalLight(0x9bbfff,2);rim.position.set(-5,3,-4);scene.add(rim)
    const root=new THREE.Group();scene.add(root)
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.58;floor.receiveShadow=true;scene.add(floor)
    const bodyGeo=new RoundedBoxGeometry(.97,.97,.97,3,.075),tileGeo=new RoundedBoxGeometry(.79,.79,.025,3,.055),bodyMat=new THREE.MeshPhysicalMaterial({color:'#edece5',roughness:.29,clearcoat:.5}),mats=new Map(),tiles=[]
    let shown=latest.current.cube,animation=null
    function build(value){root.clear();tiles.length=0;for(const c of value){if(!Object.keys(c.stickers).length)continue;const piece=new THREE.Group();piece.position.set(...c.pos);piece.userData.pos=c.pos;root.add(piece);const body=new THREE.Mesh(bodyGeo,bodyMat);body.castShadow=true;body.receiveShadow=true;piece.add(body);for(const [normal,color]of Object.entries(c.stickers)){if(!mats.has(color))mats.set(color,new THREE.MeshPhysicalMaterial({color,roughness:.23,clearcoat:.8}));const tile=new THREE.Mesh(tileGeo,mats.get(color)),n=new THREE.Vector3(...normal.split(',').map(Number));tile.position.copy(n).multiplyScalar(.493);tile.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);tile.userData.face=Object.keys(dirs).find(f=>dirs[f].join()===normal);piece.add(tile);tiles.push(tile)}}}
    build(shown)
    function update(next){if(signature(shown)===signature(next))return;if(animation){animation=null;build(next);shown=next;return}let match;for(const face of Object.keys(dirs))for(const clockwise of[true,false])if(signature(turnFace(shown,face,clockwise))===signature(next))match={face,clockwise};if(!match){build(next);shown=next;return}const n=dirs[match.face],axis=n.findIndex(Boolean),pivot=new THREE.Group();root.add(pivot);for(const piece of [...root.children])if(piece!==pivot&&piece.userData.pos?.[axis]===n[axis])pivot.attach(piece);animation={pivot,axis,angle:(match.clockwise?-1:1)*n[axis]*Math.PI/2,start:performance.now(),next};shown=next}
    api.current={update,resetCamera:()=>{camera.position.set(5,4.3,6);controls.target.set(0,0,0);controls.update()}}
    const observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}});observer.observe(host)
    const ray=new THREE.Raycaster();let down=null
    function pick(e){const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);return ray.intersectObjects(tiles,false)[0]?.object.userData.face}
    const pointerDown=e=>{const face=pick(e);down={x:e.clientX,y:e.clientY,face};controls.enableRotate=mode.current||!face||e.button===2}
    const pointerUp=e=>{if(!down)return;const d=down;down=null;if(!mode.current&&d.face&&e.button===0&&!latest.current.disabled&&!animation){const delta=Math.hypot(e.clientX-d.x,e.clientY-d.y);latest.current.onTurn(d.face,delta<6?!e.shiftKey:(e.clientX-d.x+e.clientY-d.y)>0)}controls.enableRotate=true}
    const cancel=()=>{down=null;controls.enableRotate=true}
    renderer.domElement.addEventListener('pointerdown',pointerDown,true);renderer.domElement.addEventListener('pointerup',pointerUp);renderer.domElement.addEventListener('pointercancel',cancel)
    let frame;function render(){frame=requestAnimationFrame(render);if(animation){const t=Math.min(1,(performance.now()-animation.start)/280),v=t*t*(3-2*t);animation.pivot.rotation[['x','y','z'][animation.axis]]=animation.angle*v;if(t===1){const next=animation.next;animation=null;build(next)}}controls.update();renderer.render(scene,camera)}render()
    return()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();api.current=null;renderer.domElement.removeEventListener('pointerdown',pointerDown,true);renderer.domElement.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('pointercancel',cancel);bodyGeo.dispose();tileGeo.dispose();bodyMat.dispose();mats.forEach(m=>m.dispose());floor.geometry.dispose();floor.material.dispose();renderer.dispose();host.removeChild(renderer.domElement)}
  },[])
  return <div className="cube-stage" tabIndex={0} onKeyDown={e=>{if(e.target!==e.currentTarget||disabled||e.repeat)return;const face=e.key.toUpperCase();if(dirs[face]){e.preventDefault();onTurn(face,!(e.shiftKey||inverse))}}}><div ref={mount} className="cube-canvas" aria-label="Interactive Rubik cube. Swipe a face to turn. Drag empty space to orbit."/><div className="cube-hint">{isArabic?(orbit?'اسحب لتدوير المنظور':'اسحب الوجه لتحريكه؛ اسحب الخلفية لتدوير المنظور'):(orbit?'Drag to orbit · Scroll to zoom':'Swipe a face to turn · Drag background to orbit')}</div><div className="turn-controls"><button className="turn-key mode-key" aria-pressed={orbit} onClick={()=>{mode.current=!orbit;setOrbit(!orbit)}}>{isArabic?(orbit?'تحريك الأوجه':'تدوير المنظور'):(orbit?'Turn faces':'Orbit view')}</button><button className="turn-key" aria-pressed={inverse} onClick={()=>setInverse(v=>!v)} title={isArabic?'عكس اتجاه أزرار الحركة':'Reverse face button direction'}>′</button>{Object.keys(dirs).map(face=><button disabled={disabled} className="turn-key" key={face} onClick={e=>onTurn(face,!(e.shiftKey||inverse))} title="Shift for inverse turn">{face}{inverse?"′":''}</button>)}<button className="turn-key" onClick={()=>api.current?.resetCamera()} aria-label={isArabic?'إعادة المنظور':'Reset camera'}>⌂</button></div></div>
}
