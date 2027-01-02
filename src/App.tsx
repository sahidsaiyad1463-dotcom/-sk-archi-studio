import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { jsPDF } from 'jspdf'
import {
  MousePointer2, Pencil, Minus, Square, Circle, DoorOpen, Grid3X3, ZoomIn, ZoomOut,
  Trash2, Save, Download, Undo2, Redo2, Home, Layers3, Ruler, Menu, X, Plus,
  Box, Sofa, BedDouble, Bath, CookingPot, FileText, FolderOpen, RotateCcw,
  Move, MousePointer, Settings, Eye, EyeOff, Copy, Trash, ChevronDown, LayoutDashboard,
  PanelLeftClose, PanelLeftOpen, Maximize2, Info
} from 'lucide-react'
import './style.css'

type Tool = 'select'|'wall'|'line'|'rect'|'circle'|'door'|'window'|'stairs'|'label'
type Unit = 'ft-in'|'m'
type ViewMode = 'plan'|'3d'|'interior'
type Shape = {id:string;type:Tool;x:number;y:number;w:number;h:number;label?:string}
type Project = {id:string;name:string;shapes:Shape[];unit:Unit;updated:number}
const KEY='sk-archi-studio-projects-v2'
const PX=20
const uid=()=>`${Date.now()}-${Math.random().toString(36).slice(2,8)}`
const feet=(px:number)=>{const n=Math.max(0,px/PX*12),f=Math.floor(n),i=Math.round(n-f*12);return i===12?`${f+1}' 0"`:`${f}' ${i}"`}
const meters=(px:number)=>`${(Math.max(0,px)/PX*.3048).toFixed(2)} m`
const measure=(px:number,u:Unit)=>u==='ft-in'?feet(px):meters(px)
const initialShapes:Shape[]=[
 {id:'sample-1',type:'wall',x:120,y:100,w:420,h:300},
 {id:'sample-2',type:'wall',x:540,y:100,w:300,h:300},
 {id:'sample-3',type:'wall',x:120,y:400,w:720,h:0},
 {id:'sample-4',type:'door',x:290,y:390,w:55,h:10},
 {id:'sample-5',type:'window',x:270,y:95,w:100,h:10},
 {id:'sample-6',type:'label',x:245,y:220,w:110,h:30,label:'Living Room'},
 {id:'sample-7',type:'label',x:610,y:220,w:100,h:30,label:'Bedroom'}
]
function loadProjects():Project[]{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}}
function ThreePreview({shapes,interior}:{shapes:Shape[];interior:boolean}){
 const host=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!host.current)return
  const el=host.current, scene=new THREE.Scene();scene.background=new THREE.Color('#eaf0f6')
  const camera=new THREE.PerspectiveCamera(48,el.clientWidth/Math.max(1,el.clientHeight),.1,3000)
  camera.position.set(850,650,900)
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(el.clientWidth,el.clientHeight);renderer.shadowMap.enabled=true;el.appendChild(renderer.domElement)
  scene.add(new THREE.HemisphereLight(0xffffff,0x8291a5,2))
  const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-400,800,500);sun.castShadow=true;scene.add(sun)
  const floor=new THREE.Mesh(new THREE.BoxGeometry(1250,8,850),new THREE.MeshStandardMaterial({color:'#d8d1c5'}));floor.position.set(600,-8,400);floor.receiveShadow=true;scene.add(floor)
  const matWall=new THREE.MeshStandardMaterial({color:'#f4f1e9'}), matFloor=new THREE.MeshStandardMaterial({color:'#b9a58d'})
  shapes.forEach(s=>{
   const x=s.x,z=s.y,w=Math.max(s.w,20),d=Math.max(s.h,20)
   if(s.type==='wall'){
    const horizontal=s.w>=s.h
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(horizontal?w:12, horizontal?90:90, horizontal?12:d),matWall)
    mesh.position.set(x+w/2,45,z+d/2);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
   } else if(s.type==='door'||s.type==='window'){
    const g=new THREE.BoxGeometry(Math.max(w,40),s.type==='door'?75:35,12)
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:s.type==='door'?'#8b5a37':'#8ac4dc',transparent:s.type==='window',opacity:.8}))
    m.position.set(x+w/2,s.type==='door'?37:105,z+d/2);scene.add(m)
   } else if(interior && (s.type==='rect'||s.type==='circle')){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,35,d),matFloor);m.position.set(x+w/2,18,z+d/2);m.castShadow=true;scene.add(m)
   }
  })
  if(interior){
   const furniture=[{x:260,z:220,w:180,d:100,c:'#788da8'},{x:650,z:190,w:150,d:200,c:'#8a6a50'},{x:430,z:550,w:220,d:90,c:'#b58b63'}]
   furniture.forEach(f=>{const m=new THREE.Mesh(new THREE.BoxGeometry(f.w,45,f.d),new THREE.MeshStandardMaterial({color:f.c}));m.position.set(f.x,23,f.z);m.castShadow=true;scene.add(m)})
  }
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(480,0,350);controls.enableDamping=true
  let frame=0,active=true
  const render=()=>{if(!active)return;frame=requestAnimationFrame(render);controls.update();renderer.render(scene,camera)};render()
  const resize=()=>{if(!el.clientWidth)return;camera.aspect=el.clientWidth/Math.max(1,el.clientHeight);camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)}
  window.addEventListener('resize',resize)
  return()=>{active=false;cancelAnimationFrame(frame);window.removeEventListener('resize',resize);controls.dispose();renderer.dispose();el.removeChild(renderer.domElement);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(v=>v.dispose());else m.dispose()}})}
 },[shapes,interior])
 return <div className="three-host" ref={host}><div className="three-tip">Drag to orbit · Scroll to zoom · Right-drag to pan</div></div>
}
export default function App(){
 const [projects,setProjects]=useState<Project[]>(loadProjects)
 const [activeId,setActiveId]=useState<string|null>(()=>loadProjects()[0]?.id||null)
 const [projectName,setProjectName]=useState('My House Plan')
 const [shapes,setShapes]=useState<Shape[]>(initialShapes)
 const [unit,setUnit]=useState<Unit>('ft-in')
 const [tool,setTool]=useState<Tool>('select')
 const [view,setView]=useState<ViewMode>('plan')
 const [selected,setSelected]=useState<string|null>(null)
 const [zoom,setZoom]=useState(1)
 const [grid,setGrid]=useState(true)
 const [sidebar,setSidebar]=useState(false)
 const [status,setStatus]=useState('Ready to design')
 const [history,setHistory]=useState<Shape[][]>([])
 const [future,setFuture]=useState<Shape[][]>([])
 const [draft,setDraft]=useState<Shape|null>(null)
 const canvas=useRef<HTMLDivElement>(null),start=useRef<{x:number;y:number}|null>(null)
 const selectedShape=useMemo(()=>shapes.find(s=>s.id===selected),[shapes,selected])
 const commit=(next:Shape[])=>{setHistory(h=>[...h.slice(-49),shapes]);setFuture([]);setShapes(next)}
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(projects))},[projects])
 const save=()=>{const p:Project={id:activeId||uid(),name:projectName,shapes,unit,updated:Date.now()};setProjects(old=>[p,...old.filter(x=>x.id!==p.id)]);setActiveId(p.id);setStatus('Project saved on this device')}
 const newProject=()=>{if(shapes.length&&confirm('Start a new project? Save current changes first if needed.')){};setActiveId(null);setProjectName('New House Plan');setShapes([]);setSelected(null);setHistory([]);setFuture([]);setView('plan');setStatus('New project created')}
 const openProject=(p:Project)=>{setActiveId(p.id);setProjectName(p.name);setShapes(p.shapes);setUnit(p.unit);setSelected(null);setView('plan');setStatus('Project opened')}
 const deleteProject=(id:string)=>{if(confirm('Delete this saved project?')){setProjects(p=>p.filter(x=>x.id!==id));if(activeId===id){setActiveId(null);setShapes([])}setStatus('Project deleted')}}
 const undo=()=>{if(history.length){setFuture(f=>[shapes,...f]);setShapes(history.at(-1)!);setHistory(h=>h.slice(0,-1));setStatus('Undo')}}
 const redo=()=>{if(future.length){setHistory(h=>[...h,shapes]);setShapes(future[0]);setFuture(f=>f.slice(1));setStatus('Redo')}}
 const point=(e:PointerEvent)=>{const r=canvas.current!.getBoundingClientRect();return{x:(e.clientX-r.left)/zoom,y:(e.clientY-r.top)/zoom}}
 const down=(e:PointerEvent)=>{if(!canvas.current)return;const p=point(e);if(tool==='select'){const hit=[...shapes].reverse().find(s=>p.x>=s.x-8&&p.x<=s.x+s.w+8&&p.y>=s.y-8&&p.y<=s.y+s.h+8);setSelected(hit?.id||null);return}start.current=p;setDraft({id:uid(),type:tool,x:p.x,y:p.y,w:0,h:0});(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)}
 const move=(e:PointerEvent)=>{if(!start.current)return;const p=point(e),s=start.current;setDraft(d=>d?{...d,x:Math.min(s.x,p.x),y:Math.min(s.y,p.y),w:Math.abs(p.x-s.x),h:Math.abs(p.y-s.y)}:null)}
 const up=()=>{if(draft){const min=draft.type==='line'?2:8;if(draft.w>=min||draft.h>=min){commit([...shapes,draft]);setSelected(draft.id);setStatus(`${draft.type} added`)}}setDraft(null);start.current=null}
 const remove=()=>{if(selected){commit(shapes.filter(s=>s.id!==selected));setSelected(null);setStatus('Object deleted')}}
 const duplicate=()=>{if(selectedShape){const s={...selectedShape,id:uid(),x:selectedShape.x+24,y:selectedShape.y+24};commit([...shapes,s]);setSelected(s.id)}}
 const updateSelected=(patch:Partial<Shape>)=>{if(selected)commit(shapes.map(s=>s.id===selected?{...s,...patch}:s))}
 const exportSvg=()=>{const body=shapes.map(s=>{if(s.type==='label')return `<text x="${s.x}" y="${s.y+20}" font-size="18" fill="#172033">${(s.label||'Room').replace(/[<>&"]/g,'')}</text>`;if(s.type==='line')return `<line x1="${s.x}" y1="${s.y}" x2="${s.x+s.w}" y2="${s.y+s.h}" stroke="#172033" stroke-width="3"/>`;if(s.type==='door')return `<path d="M${s.x} ${s.y+s.h} L${s.x} ${s.y} L${s.x+s.w} ${s.y}" fill="none" stroke="#9b6038" stroke-width="4"/>`;return `<rect x="${s.x}" y="${s.y}" width="${Math.max(s.w,4)}" height="${Math.max(s.h,4)}" fill="none" stroke="${s.type==='wall'?'#26354a':s.type==='window'?'#2599bd':'#596b83'}" stroke-width="${s.type==='wall'?10:3}"/>`}).join('')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="100%" height="100%" fill="white"/>${body}</svg>`;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=`${projectName.replace(/\W+/g,'-')}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);setStatus('SVG exported')}
 const exportPdf=()=>{const pdf=new jsPDF({orientation:'landscape',unit:'pt',format:'a3'});pdf.setFontSize(18);pdf.text(projectName,40,38);pdf.setFontSize(9);pdf.text(`SK ARCHI STUDIO  |  Scale: 20 px = 1 ft  |  Units: ${unit==='m'?'Meters':'Feet & Inches'}`,40,55);const sx=.62,ox=40,oy=75;shapes.forEach(s=>{const x=ox+s.x*sx,y=oy+s.y*sx,w=s.w*sx,h=s.h*sx;if(s.type==='label'){pdf.setFontSize(10);pdf.text(s.label||'Room',x,y+12)}else if(s.type==='line'){pdf.line(x,y,x+w,y+h)}else if(s.type==='circle'){pdf.ellipse(x+w/2,y+h/2,Math.max(2,w/2),Math.max(2,h/2))}else{pdf.setLineWidth(s.type==='wall'?5:1.4);pdf.rect(x,y,Math.max(w,2),Math.max(h,2))}});pdf.save(`${projectName.replace(/\W+/g,'-')}.pdf`);setStatus('PDF exported')}
 const tools:{id:Tool;label:string;icon:any}[]=[{id:'select',label:'Select',icon:MousePointer2},{id:'wall',label:'Wall',icon:Pencil},{id:'line',label:'Line',icon:Minus},{id:'rect',label:'Room / Rect',icon:Square},{id:'circle',label:'Circle',icon:Circle},{id:'door',label:'Door',icon:DoorOpen},{id:'window',label:'Window',icon:PanelLeftOpen},{id:'stairs',label:'Stairs',icon:Layers3},{id:'label',label:'Room label',icon:FileText}]
 const addTemplate=(kind:string)=>{const base=kind==='1BHK'?[{id:uid(),type:'wall' as Tool,x:100,y:100,w:620,h:440},{id:uid(),type:'door' as Tool,x:280,y:530,w:60,h:12},{id:uid(),type:'label' as Tool,x:200,y:220,w:100,h:30,label:'Living Room'},{id:uid(),type:'label' as Tool,x:500,y:180,w:100,h:30,label:'Bedroom'}]:[{id:uid(),type:'wall' as Tool,x:80,y:80,w:850,h:560},{id:uid(),type:'door' as Tool,x:400,y:630,w:65,h:12},{id:uid(),type:'label' as Tool,x:200,y:200,w:100,h:30,label:'Living Room'},{id:uid(),type:'label' as Tool,x:600,y:180,w:100,h:30,label:'Bedroom'}];commit(base);setView('plan');setStatus(`${kind} template loaded`)}
 const render=(s:Shape,isDraft=false)=>{const common:CSSProperties={position:'absolute',left:s.x,top:s.y,width:Math.max(s.w,4),height:Math.max(s.h,4),pointerEvents:'none',opacity:isDraft?.55:1};if(s.type==='label')return <div style={{...common,fontSize:15,fontWeight:700,color:'#25354a',whiteSpace:'nowrap'}}>{s.label||'Room'}</div>;if(s.type==='line')return <div style={{position:'absolute',left:s.x,top:s.y,width:Math.max(s.w,2),height:3,background:'#33445a',transform:`rotate(${Math.atan2(s.h,s.w)}rad)`,transformOrigin:'top left',pointerEvents:'none'}}/>;if(s.type==='door')return <div style={{...common,borderTop:'3px solid #9b6038',borderLeft:'3px solid #9b6038',borderRadius:'100% 0 0 0'}}/>;if(s.type==='window')return <div style={{...common,border:'4px double #2599bd',background:'#d9f2fa'}}/>;if(s.type==='stairs')return <div style={{...common,background:`repeating-linear-gradient(0deg,#697b90 0 2px,transparent 2px 12px)`,border:'2px solid #697b90'}}/>;return <div style={{...common,border:s.type==='wall'?'9px solid #26354a':'2px solid #596b83',borderRadius:s.type==='circle'?'50%':0}}/>}
 return <div className="app-shell">
  <header className="topbar"><div className="brand"><div className="brand-mark">SK</div><div><strong>SK ARCHI STUDIO</strong><small>Design. Visualize. Experience.</small></div></div><div className="project-title"><span>PROJECT NAME</span><input value={projectName} onChange={e=>setProjectName(e.target.value)}/></div><div className="top-actions"><button onClick={save}><Save size={16}/> Save</button><button className="primary" onClick={exportPdf}><Download size={16}/> PDF</button></div></header>
  <main className={`workspace ${sidebar?'sidebar-open':''}`}>
   {sidebar&&<button className="sidebar-backdrop" onClick={()=>setSidebar(false)} aria-label="Close sidebar"/>}
   <aside className="sidebar"><div className="side-heading sidebar-heading"><span><LayoutDashboard size={16}/> WORKSPACE</span><button className="sidebar-close" onClick={()=>setSidebar(false)}><X size={18}/></button></div>
    <div className="nav-tabs"><button className={view==='plan'?'active':''} onClick={()=>setView('plan')}><Home size={15}/> 2D Plan</button><button className={view==='3d'?'active':''} onClick={()=>setView('3d')}><Box size={15}/> 3D View</button><button className={view==='interior'?'active':''} onClick={()=>setView('interior')}><Sofa size={15}/> Interior</button></div>
    <div className="side-divider"/><div className="side-heading">DRAWING TOOLS</div><div className="tool-grid">{tools.map(({id,label,icon:Icon})=><button key={id} className={`tool-button ${tool===id?'chosen':''}`} onClick={()=>{setTool(id);setSidebar(false)}}><Icon size={18}/><span>{label}</span></button>)}</div>
    <div className="side-divider"/><div className="side-heading"><Ruler size={16}/> MEASUREMENTS</div><label className="field-label">Display units</label><select value={unit} onChange={e=>setUnit(e.target.value as Unit)}><option value="ft-in">Feet & Inches</option><option value="m">Meters</option></select><p className="scale-note">Starter scale: 20 canvas pixels = 1 foot. Calibrate before real-world use.</p>
    <div className="side-divider"/><div className="side-heading"><Settings size={16}/> OBJECT PROPERTIES</div>{selectedShape?<div className="properties"><label>Type</label><strong>{selectedShape.type.toUpperCase()}</strong><label>Width</label><span>{measure(selectedShape.w,unit)}</span><label>Height</label><span>{measure(selectedShape.h,unit)}</span><label>X position</label><span>{measure(selectedShape.x,unit)}</span><label>Y position</label><span>{measure(selectedShape.y,unit)}</span>{selectedShape.type==='label'&&<><label>Label</label><input value={selectedShape.label||''} onChange={e=>setShapes(a=>a.map(s=>s.id===selected?s:{...s}))} onBlur={e=>updateSelected({label:e.target.value})}/></>}<div className="property-actions"><button onClick={duplicate}><Copy size={14}/> Duplicate</button><button className="danger" onClick={remove}><Trash2 size={14}/> Delete</button></div></div>:<p className="hint">Select an object in the drawing to inspect its dimensions and properties.</p>}
    <div className="side-divider"/><div className="side-heading"><FolderOpen size={16}/> PROJECTS</div><button className="wide-button" onClick={newProject}><Plus size={15}/> New project</button>{projects.slice(0,6).map(p=><div className="project-row" key={p.id}><button onClick={()=>openProject(p)}><span>{p.name}</span><small>{new Date(p.updated).toLocaleDateString()}</small></button><button className="icon-only" onClick={()=>deleteProject(p.id)} aria-label="Delete project"><Trash size={14}/></button></div>)}
    <div className="side-divider"/><div className="side-heading">QUICK TEMPLATES</div><div className="template-actions"><button onClick={()=>addTemplate('1BHK')}>1 BHK</button><button onClick={()=>addTemplate('2BHK')}>2 BHK</button></div>
   </aside>
   <section className="canvas-area"><div className="canvas-toolbar"><button className="mobile-menu-button" onClick={()=>setSidebar(v=>!v)}><Menu size={17}/> Tools</button><div className="tool-state"><span className="live-dot"/>{view==='plan'?`2D Plan · ${tool}`:view==='3d'?'3D House Preview':'Interior Preview'}</div><div className="canvas-controls">{view==='plan'&&<><button title="Undo" onClick={undo} disabled={!history.length}><Undo2 size={17}/></button><button title="Redo" onClick={redo} disabled={!future.length}><Redo2 size={17}/></button><i/><button title="Toggle grid" className={grid?'control-on':''} onClick={()=>setGrid(v=>!v)}><Grid3X3 size={17}/></button><button title="Zoom out" onClick={()=>setZoom(z=>Math.max(.35,z-.1))}><ZoomOut size={17}/></button><span>{Math.round(zoom*100)}%</span><button title="Zoom in" onClick={()=>setZoom(z=>Math.min(2.2,z+.1))}><ZoomIn size={17}/></button></>}<button title="Export SVG" onClick={exportSvg}><FileText size={16}/></button></div></div>
    {view==='plan'?<div className="canvas-viewport"><div ref={canvas} className={`drawing-canvas ${grid?'grid':''}`} style={{transform:`scale(${zoom})`,transformOrigin:'top left'}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{shapes.map(s=><div key={s.id} className={selected===s.id?'selected-shape':''} onPointerDown={e=>{if(tool==='select'){e.stopPropagation();setSelected(s.id)}}}>{render(s)}</div>)}{draft&&render(draft,true)}<div className="canvas-origin">0, 0</div></div></div>:<ThreePreview shapes={shapes} interior={view==='interior'}/>}
    <div className="statusbar"><span>{status}</span><span>{shapes.length} objects · {view.toUpperCase()} · 20 px = 1 ft</span></div>
   </section>
  </main>
  <footer className="app-footer">SK ARCHI STUDIO <span>Design workspace · 3D preview · Local projects</span></footer>
 </div>
}
