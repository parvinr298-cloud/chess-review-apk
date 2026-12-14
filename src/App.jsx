import React,{useEffect,useMemo,useRef,useState} from "react";
import {Chess} from "chess.js";
import {loadGame,replayAt,samplePgn} from "./game";
import {UciEngine} from "./engine";
import {Upload,ChevronLeft,ChevronRight,RotateCcw,Play,Pause,Brain,ChartNoAxesColumn,AlertTriangle,CheckCircle2,Download,Smartphone,Monitor} from "lucide-react";

const pieceGlyph={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
const files="abcdefgh";
const sq=(f,r)=>files[f]+(8-r);
function classify(cpLoss, mate=false){
 if(mate)return "Missed win";
 if(cpLoss<=15)return "Best";
 if(cpLoss<=35)return "Excellent";
 if(cpLoss<=70)return "Good";
 if(cpLoss<=120)return "Inaccuracy";
 if(cpLoss<=250)return "Mistake";
 return "Blunder";
}
function evalText(x){if(!x)return "—";return x.type==="mate"?`M${x.score}`:(x.score/100).toFixed(2);}
function App(){
 const [pgn,setPgn]=useState(samplePgn), [ply,setPly]=useState(0), [analysis,setAnalysis]=useState([]), [busy,setBusy]=useState(false), [depth,setDepth]=useState(18), [multi,setMulti]=useState(3), [engineState,setEngineState]=useState("Engine not loaded"), [error,setError]=useState(""), [selected,setSelected]=useState(null), [showImport,setShowImport]=useState(false);
 const [revision,setRevision]=useState(0); const engine=useRef(null); const fileRef=useRef(null);
 const data=useMemo(()=>{try{return loadGame(pgn)}catch(e){return {error:e.message}}},[pgn,revision]);
 const hist=data.history||[]; const current=replayAtSafe(pgn,ply); const board=current?.board()||[];
 const turn=current?.turn()==="w"?"White":"Black";
 const move=hist[ply-1]; const headers=data.headers||{};
 useEffect(()=>()=>engine.current?.quit(),[]);
 async function startEngine(){
  setError("");setEngineState("Loading Stockfish…");
  try{engine.current?.quit();engine.current=new UciEngine();await engine.current.start();setEngineState("Stockfish ready");}
  catch(e){setEngineState("Engine unavailable");setError(e.message+" Add the full Stockfish browser distribution to public/engine/.");}
 }
 async function analyzeAll(){
  if(!engine.current?.ready){await startEngine();if(!engine.current?.ready)return;}
  setBusy(true);setError("");setAnalysis([]);
  try{
   const out=[];
   for(let i=0;i<data.positions.length;i++){
    setPly(i);
    const result=await engine.current.analyze(data.positions[i],Number(depth),Number(multi));
    out.push({ply:i,lines:result});setAnalysis([...out]);
   }
   setPly(0);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function importFile(e){const f=e.target.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{setPgn(String(reader.result));setPly(0);setAnalysis([]);setRevision(x=>x+1);setError("")};reader.readAsText(f)}
 function loadSample(){setPgn(samplePgn);setPly(0);setAnalysis([]);setRevision(x=>x+1)}
 function downloadPgn(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([pgn],{type:"text/plain"}));a.download="game-review.pgn";a.click();URL.revokeObjectURL(a.href)}
 const evalNow=analysis.find(x=>x.ply===ply)?.lines?.[0];
 const moves=hist.map((m,i)=>({m,i}));
 if(data.error)return <main className="shell"><h1>Chess Review</h1><p className="error">Could not read PGN: {data.error}</p><button onClick={loadSample}>Restore sample game</button></main>;
 return <main className="shell">
  <header><div className="brand"><div className="logo">♞</div><div><b>CHESS REVIEW</b><small>STOCKFISH ANALYSIS STUDIO</small></div></div><div className="platform"><Monitor size={15}/> WEB <span>·</span><Smartphone size={15}/> ANDROID</div></header>
  <section className="hero"><div><div className="eyebrow">GAME REVIEW / {headers.Date||"IMPORTED GAME"}</div><h1>Understand every move.</h1><p>Engine-assisted analysis of your game, one position at a time.</p></div><div className="hero-actions"><button className="ghost" onClick={()=>setShowImport(!showImport)}><Upload size={16}/> Import PGN</button><button className="ghost" onClick={downloadPgn}><Download size={16}/> Export</button></div></section>
  {showImport&&<div className="importbox"><input type="file" accept=".pgn,.txt" ref={fileRef} onChange={importFile}/><textarea value={pgn} onChange={e=>setPgn(e.target.value)} aria-label="PGN text"/><button onClick={()=>{setPly(0);setAnalysis([]);setRevision(x=>x+1);setShowImport(false)}}>Load PGN text</button></div>}
  <div className="layout">
   <section className="board-panel">
    <div className="player"><span className="avatar">♟</span><div><b>{headers.Black||"Black"}</b><small>BLACK</small></div><span className="spacer"/><strong>{ply===hist.length?"Won":""}</strong></div>
    <div className="board-wrap"><div className="evalbar"><div className="evalblack" style={{height:`${Math.max(5,Math.min(95,50-(Number(evalNow?.score||0)/20)))}%`}}/></div><div className="board">
     {board.map((row,r)=>row.map((piece,f)=>{const light=(r+f)%2===0;const name=piece?piece.color+(piece.type==="p"?"p":piece.type):null;const square=sq(f,r);return <button key={square} className={`square ${light?"light":"dark"} ${selected===square?"selected":""}`} onClick={()=>setSelected(selected===square?null:square)} aria-label={square}>{piece&&<span className={piece.color==="w"?"white-piece":"black-piece"}>{pieceGlyph[name]}</span>}{f===0&&<i>{8-r}</i>}{r===7&&<em>{files[f]}</em>}</button>}))}
    </div></div>
    <div className="player bottom"><span className="avatar">♙</span><div><b>{headers.White||"White"}</b><small>WHITE</small></div><span className="spacer"/><strong>{ply===hist.length?"":""}</strong></div>
    <div className="nav"><button onClick={()=>setPly(0)} disabled={ply===0}><RotateCcw size={16}/></button><button onClick={()=>setPly(Math.max(0,ply-1))} disabled={ply===0}><ChevronLeft/></button><span>{ply} / {hist.length}</span><button onClick={()=>setPly(Math.min(hist.length,ply+1))} disabled={ply===hist.length}><ChevronRight/></button><button onClick={()=>setPly(hist.length)} disabled={ply===hist.length}><Play size={16}/></button></div>
    <div className="statusline">{ply===0?"Starting position":`${move?.color==="w"?"White":"Black"} played ${move?.san||""}`} <span>·</span> {turn} to move</div>
   </section>
   <aside className="analysis-panel">
    <div className="panel-title"><div><Brain size={18}/><b>ENGINE ANALYSIS</b></div><span className={engine.current?.ready?"online":"offline"}>{engineState}</span></div>
    <div className="engine-controls"><label>Depth<select value={depth} onChange={e=>setDepth(e.target.value)}><option value="12">12</option><option value="16">16</option><option value="18">18</option><option value="22">22</option><option value="25">25</option></select></label><label>Lines<select value={multi} onChange={e=>setMulti(e.target.value)}><option value="1">1</option><option value="3">3</option><option value="5">5</option></select></label></div>
    <button className="primary" onClick={analyzeAll} disabled={busy}><Brain size={17}/>{busy?"Analysing game…":"Run full game review"}</button>
    {error&&<div className="error"><AlertTriangle size={15}/>{error}</div>}
    <div className="metric"><small>POSITION EVALUATION</small><strong>{evalNow?evalText(evalNow):"Not analysed"}</strong><span>{evalNow?`Depth ${evalNow.depth}`:"Run analysis to calculate"}</span></div>
    <div className="metric"><small>TOP ENGINE LINE</small><p>{evalNow?.pv||"Engine principal variation will appear here."}</p></div>
    <div className="review-summary"><div className="panel-title"><div><ChartNoAxesColumn size={18}/><b>MOVE REVIEW</b></div><small>{analysis.length}/{hist.length+1} positions</small></div>
     <div className="move-list">{moves.map(({m,i})=>{const a=analysis.find(x=>x.ply===i+1)?.lines?.[0];const prev=analysis.find(x=>x.ply===i)?.lines?.[0];const loss=a&&prev?Math.max(0,Math.abs(prev.score)-Math.abs(a.score)):null;return <button key={i} className={`move-row ${ply===i+1?"active":""}`} onClick={()=>setPly(i+1)}><span>{Math.floor(i/2)+1}{i%2?".":"…"}</span><b>{m.san}</b><span className="move-grade">{a?classify(loss??0):"—"}</span></button>})}</div>
    </div>
   </aside>
  </div>
  <section className="lower"><div className="section-head"><div><ChartNoAxesColumn size={18}/><b>ADVANTAGE GRAPH</b></div><small>Evaluation in pawns · White perspective</small></div><div className="graph">{analysis.length>1?analysis.map((a,i)=><button key={i} title={`Position ${a.ply}: ${evalText(a.lines[0])}`} onClick={()=>setPly(a.ply)} style={{height:`${Math.max(4,Math.min(96,50+(Number(a.lines[0]?.score||0)/20)))}%`}}/>):<div className="empty-graph">Run a full review to generate the evaluation graph.</div>}</div></section>
  <footer><span>LOCAL-FIRST · YOUR PGN STAYS ON YOUR DEVICE</span><button onClick={loadSample}>Restore December 14 game</button></footer>
 </main>
}
function replayAtSafe(pgn,ply){try{return replayAt(pgn,ply)}catch{return new Chess()}}
export default App;
