import { useEffect, useMemo, useRef, useState } from 'react'
import { MousePointer2, Pencil, Minus, Square, Circle, DoorOpen, Grid3X3, ZoomIn, ZoomOut, Trash2, Save, Download, Undo2, Redo2, Home, Layers3, Ruler, Menu, X } from 'lucide-react'

type Tool = 'select' | 'line' | 'wall' | 'rect' | 'circle'
type Unit = 'ft-in' | 'm'
type Shape = { id: number; type: Exclude<Tool, 'select'>; x: number; y: number; w: number; h: number }
const STORAGE_KEY = 'sk-archi-studio-project-v1'
const PIXELS_PER_FOOT = 20

function formatFeetInches(px: number) {
  const totalInches = Math.max(0, px / PIXELS_PER_FOOT * 12)
  const feet = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches - feet * 12)
  if (inches === 12) return `${feet + 1}' 0"`
  return `${feet}' ${inches}"`
}

function formatMeters(px: number) {
  return `${(Math.max(0, px) / PIXELS_PER_FOOT * 0.3048).toFixed(2)} m`
}

export default function App() {
  const [tool, setTool] = useState<Tool>('select')
  const [shapes, setShapes] = useState<Shape[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const [showGrid, setShowGrid] = useState(true)
  const [projectName, setProjectName] = useState('Untitled House Plan')
  const [status, setStatus] = useState('Ready')
  const [history, setHistory] = useState<Shape[][]>([])
  const [future, setFuture] = useState<Shape[][]>([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unit, setUnit] = useState<Unit>('ft-in')
  const canvasRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<{x:number;y:number}|null>(null)
  const draftRef = useRef<number|null>(null)
  const [draft, setDraft] = useState<Shape|null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const p = JSON.parse(saved)
        setShapes(p.shapes ?? [])
        setProjectName(p.projectName ?? 'Untitled House Plan')
        if (p.unit === 'ft-in' || p.unit === 'm') setUnit(p.unit)
      }
    } catch { /* ignore invalid local draft */ }
  }, [])

  const selectedShape = useMemo(() => shapes.find(s => s.id === selected), [shapes, selected])
  const formatLength = (px: number) => unit === 'ft-in' ? formatFeetInches(px) : formatMeters(px)
  const commit = (next: Shape[]) => { setHistory(h => [...h.slice(-39), shapes]); setFuture([]); setShapes(next) }
  const point = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return {x:(e.clientX-r.left)/zoom, y:(e.clientY-r.top)/zoom}
  }
  const onDown = (e: React.PointerEvent) => {
    if (!canvasRef.current) return
    const p = point(e)
    if (tool === 'select') { setSelected(null); return }
    startRef.current = p
    const id = Date.now()
    draftRef.current = id
    setDraft({id, type:tool, x:p.x, y:p.y, w:0, h:0})
    ;(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!startRef.current || !draftRef.current) return
    const p = point(e), s = startRef.current
    setDraft(d => d ? {...d, x:Math.min(s.x,p.x), y:Math.min(s.y,p.y), w:Math.abs(p.x-s.x), h:Math.abs(p.y-s.y)} : null)
  }
  const onUp = () => {
    if (draft && (draft.type === 'line' ? draft.w > 2 || draft.h > 2 : draft.w > 2 && draft.h > 2)) {
      commit([...shapes, draft]); setSelected(draft.id); setStatus('Shape added')
    }
    setDraft(null); startRef.current = null; draftRef.current = null
  }
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({projectName, shapes, unit}))
      setStatus('Saved on this device')
    } catch { setStatus('Save failed — device storage unavailable') }
  }
  const remove = () => { if (selected !== null) { commit(shapes.filter(s=>s.id!==selected)); setSelected(null); setStatus('Selected item deleted') } }
  const undo = () => { if (history.length) { setFuture(f=>[shapes,...f]); setShapes(history[history.length-1]); setHistory(history.slice(0,-1)); setStatus('Undo') } }
  const redo = () => { if (future.length) { setHistory(h=>[...h,shapes]); setShapes(future[0]); setFuture(future.slice(1)); setStatus('Redo') } }
  const exportSvg = () => {
    const body = shapes.map(s => s.type==='circle'
      ? `<ellipse cx="${s.x+s.w/2}" cy="${s.y+s.h/2}" rx="${s.w/2}" ry="${s.h/2}" fill="none" stroke="#172033" stroke-width="2"/>`
      : s.type==='line'
        ? `<line x1="${s.x}" y1="${s.y}" x2="${s.x+s.w}" y2="${s.y+s.h}" stroke="#172033" stroke-width="2"/>`
        : `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="none" stroke="#172033" stroke-width="${s.type==='wall'?8:2}"/>`).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="100%" height="100%" fill="white"/>${body}</svg>`
    const url = URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
    const a=document.createElement('a'); a.href=url; a.download='sk-archi-floor-plan.svg'; a.click(); URL.revokeObjectURL(url)
    setStatus('SVG drawing exported')
  }
  const renderShape = (s:Shape, isDraft=false) => {
    const style: React.CSSProperties = {position:'absolute',left:s.x,top:s.y,width:Math.max(s.w,1),height:Math.max(s.h,1),boxSizing:'border-box',border:s.type==='wall'?'8px solid #26354a':'2px solid #26354a',background:'transparent',borderRadius:s.type==='circle'?'50%':0,transformOrigin:'top left',pointerEvents:'none',opacity:isDraft?.55:1}
    if(s.type==='line') return <div key={s.id} style={{position:'absolute',left:s.x,top:s.y,width:Math.max(s.w,1),height:2,background:'#26354a',transform:`rotate(${Math.atan2(s.h,s.w)}rad)`,transformOrigin:'top left',pointerEvents:'none'}} />
    return <div key={s.id} style={style}/>
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">SK</div><div><strong>SK ARCHI STUDIO</strong><small>Design. Visualize. Experience.</small></div></div>
      <div className="project-title"><span>PROJECT</span><input value={projectName} onChange={e=>setProjectName(e.target.value)} aria-label="Project name" /></div>
      <div className="top-actions"><button onClick={save}><Save size={16}/> Save</button><button className="primary" onClick={exportSvg}><Download size={16}/> Export</button></div>
    </header>
    <main className={`workspace ${sidebarOpen ? 'sidebar-open' : ''}`}>
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close tools menu" onClick={() => setSidebarOpen(false)} />}
      <aside className="sidebar">
        <div className="side-heading sidebar-heading"><span><Menu size={17}/> WORKSPACE</span><button className="sidebar-close" aria-label="Close menu" onClick={() => setSidebarOpen(false)}><X size={18}/></button></div>
        <button className="side-link active"><Home size={17}/> Floor Plan <span>V1</span></button><button className="side-link" disabled><Layers3 size={17}/> 3D Model <em>Coming</em></button><button className="side-link" disabled><DoorOpen size={17}/> Interior Design <em>Coming</em></button>
        <div className="side-divider"/>
        <div className="side-heading">DRAW TOOLS</div>
        <div className="tool-grid">{([['select',MousePointer2,'Select'],['line',Minus,'Line'],['wall',Pencil,'Wall'],['rect',Square,'Rectangle'],['circle',Circle,'Circle']] as const).map(([id,Icon,label])=><button key={id} className={`tool-button ${tool===id?'chosen':''}`} onClick={()=>{setTool(id);setSidebarOpen(false)}} title={label}><Icon size={19}/><span>{label}</span></button>)}</div>
        <div className="side-divider"/>
        <div className="side-heading"><Ruler size={16}/> MEASUREMENTS</div>
        <div className="unit-control"><label htmlFor="unit-select">Display units</label><select id="unit-select" value={unit} onChange={e=>setUnit(e.target.value as Unit)}><option value="ft-in">Feet & Inches</option><option value="m">Meters</option></select></div>
        <p className="scale-note">Scale: 20 canvas pixels = 1 foot. One grid square = 1 foot.</p>
        <div className="side-divider"/>
        <div className="side-heading"><Ruler size={16}/> PROPERTIES</div>
        {selectedShape ? <div className="properties">
          <label>Object type</label><strong>{selectedShape.type.toUpperCase()}</strong>
          <label>Width</label><span>{formatLength(selectedShape.w)}</span>
          <label>Height</label><span>{formatLength(selectedShape.h)}</span>
          <label>Position X</label><span>{formatLength(selectedShape.x)}</span>
          <label>Position Y</label><span>{formatLength(selectedShape.y)}</span>
          <button className="delete-button" onClick={remove}><Trash2 size={15}/> Delete selected</button>
        </div> : <p className="hint">Select an item on the canvas to see its dimensions here.</p>}
      </aside>
      <section className="canvas-area">
        <div className="canvas-toolbar">
          <button className="mobile-menu-button" aria-label="Open drawing tools" onClick={()=>setSidebarOpen(v=>!v)}><Menu size={18}/><span>Tools</span></button>
          <div className="tool-state"><span className="live-dot"/> {tool==='select'?'Select and inspect':`Drawing: ${tool}`}</div>
          <div className="canvas-controls"><button title="Undo" onClick={undo} disabled={!history.length}><Undo2 size={17}/></button><button title="Redo" onClick={redo} disabled={!future.length}><Redo2 size={17}/></button><i/><button title="Toggle grid" className={showGrid?'control-on':''} onClick={()=>setShowGrid(v=>!v)}><Grid3X3 size={17}/></button><button title="Zoom out" onClick={()=>setZoom(z=>Math.max(.4,z-.1))}><ZoomOut size={17}/></button><span>{Math.round(zoom*100)}%</span><button title="Zoom in" onClick={()=>setZoom(z=>Math.min(2,z+.1))}><ZoomIn size={17}/></button></div>
        </div>
        <div className="canvas-viewport"><div ref={canvasRef} className={`drawing-canvas ${showGrid?'grid':''}`} style={{transform:`scale(${zoom})`,transformOrigin:'top left'}} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onClick={e=>{if(tool==='select'){const p=point(e as unknown as React.PointerEvent);const found=[...shapes].reverse().find(s=>p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h);setSelected(found?.id??null)}}}>{shapes.map(s=><div key={s.id} onClick={e=>{e.stopPropagation();setSelected(s.id)}} className={selected===s.id?'selected-shape':''}>{renderShape(s)}</div>)}{draft&&renderShape(draft,true)}<div className="canvas-origin">0, 0</div></div></div>
        <div className="statusbar"><span>{status}</span><span>{shapes.length} objects · 20 px = 1 ft</span></div>
      </section>
    </main>
    <footer className="app-footer">SK ARCHI STUDIO <span>Early development build · V1.1 measurement foundation</span></footer>
  </div>
}
