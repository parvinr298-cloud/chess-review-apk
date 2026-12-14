// Stockfish UCI adapter. Place a matching Stockfish JS + WASM distribution in /public/engine.
export class UciEngine {
  constructor(onLine=()=>{}) { this.onLine=onLine; this.worker=null; this.ready=false; this.waiters=[]; }
  start() {
    return new Promise((resolve,reject)=>{
      try {
        this.worker = new Worker("/engine/stockfish.js");
        this.worker.onmessage = e => {
          const line = typeof e.data==="string" ? e.data : e.data?.toString?.() || "";
          this.onLine(line);
          if(line==="uciok" || line==="readyok") {
            const w=this.waiters.shift(); if(w) w();
          }
        };
        this.worker.onerror = e => reject(new Error("Stockfish worker failed to load. Check /public/engine assets."));
        this.worker.postMessage("uci");
        const timer=setTimeout(()=>reject(new Error("Stockfish did not respond. Check the engine files.")),15000);
        this.waiters.push(()=>{clearTimeout(timer); this.worker.postMessage("isready"); this.waiters.push(()=>{this.ready=true;resolve();});});
      } catch(e) { reject(e); }
    });
  }
  send(cmd){ if(!this.worker) throw new Error("Engine is not running"); this.worker.postMessage(cmd); }
  stop(){this.send("stop");}
  analyze(fen, depth=18, multiPv=3) {
    return new Promise((resolve,reject)=>{
      if(!this.ready) return reject(new Error("Engine is not ready"));
      const lines={}; let finished=false;
      const prev=this.onLine;
      const timeout=setTimeout(()=>{if(!finished){finished=true;this.onLine=prev;reject(new Error("Analysis timed out"));}},120000);
      this.onLine=line=>{
        prev(line);
        const m=line.match(/^info .*?depth (\d+).*?multipv (\d+).*?score (cp|mate) (-?\d+).*? pv (.+)$/);
        if(m) lines[Number(m[2])] = {depth:Number(m[1]),type:m[3],score:Number(m[4]),pv:m[5]};
        if(line.startsWith("bestmove")) {
          finished=true; clearTimeout(timeout); this.onLine=prev;
          resolve(Object.values(lines).sort((a,b)=>a.depth-b.depth || a.score-b.score));
        }
      };
      this.send("stop"); this.send(`position fen ${fen}`); this.send(`setoption name MultiPV value ${multiPv}`); this.send(`go depth ${depth}`);
    });
  }
  quit(){if(this.worker){this.worker.postMessage("quit");this.worker.terminate();this.worker=null;this.ready=false;}}
}
