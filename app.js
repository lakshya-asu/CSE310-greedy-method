/* Navigation & theme */
(function(){
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const counter = document.getElementById('slideCounter');
  const progressBar = document.getElementById('progressBar');
  const themeToggle = document.getElementById('themeToggle');

  let idx = 0;
  function updateNav(){
    slides.forEach((s,i)=> s.classList.toggle('active', i===idx));
    counter.textContent = `${idx+1} / ${slides.length}`;
    progressBar.style.width = `${((idx+1)/slides.length)*100}%`;
    history.replaceState(null, '', `#${idx+1}`);
  }

  function go(n){ idx = Math.min(Math.max(0, n), slides.length-1); updateNav(); }
  prevBtn.addEventListener('click', ()=>go(idx-1));
  nextBtn.addEventListener('click', ()=>go(idx+1));

  document.addEventListener('keydown', (e)=>{
    if (['ArrowRight','Space','PageDown'].includes(e.code)) { go(idx+1); }
    if (['ArrowLeft','PageUp'].includes(e.code)) { go(idx-1); }
  });

  // deep-link support
  const hash = location.hash.replace('#','');
  if (hash && !Number.isNaN(+hash)) { idx = Math.min(Math.max(0, +hash-1), slides.length-1); }

  // theme
  const root = document.documentElement;
  const stored = localStorage.getItem('theme');
  if (stored === 'dark') root.classList.add('theme-dark');
  themeToggle.addEventListener('click', ()=>{
    root.classList.toggle('theme-dark');
    localStorage.setItem('theme', root.classList.contains('theme-dark') ? 'dark' : 'light');
  });

  updateNav();
})();

/* Activity Selection — fixed to show each activity on its own row */
(function(){
  const btn = document.getElementById('activityStepBtn');
  const reset = document.getElementById('activityResetBtn');
  const container = document.getElementById('activityTimeline');
  const info = document.getElementById('activityInfo');
  if(!btn) return;

  const activities = [
    { id:'A1', start:1, finish:3 },
    { id:'A2', start:2, finish:5 },
    { id:'A3', start:3, finish:4 },
    { id:'A4', start:5, finish:7 },
    { id:'A5', start:0, finish:6 },
    { id:'A6', start:5, finish:9 },
    { id:'A7', start:8, finish:11 }
  ];
  const padX = 16, padY = 16, rowH = 34, barH = 24;
  const minT = Math.min(...activities.map(a=>a.start));
  const maxT = Math.max(...activities.map(a=>a.finish));
  const span = Math.max(1, maxT - minT);

  function renderBars(){
    container.innerHTML = '';
    const height = padY*2 + activities.length * rowH;
    container.style.height = height + 'px';
    const usable = Math.max(0, container.clientWidth - padX*2);

    activities.forEach((a, i)=>{
      const bar = document.createElement('div');
      bar.className = 'activity-bar pending';
      bar.dataset.id = a.id;

      const left = ((a.start - minT)/span) * usable;
      const width = Math.max(40, ((a.finish - a.start)/span) * usable);
      const top = padY + i * rowH + (rowH - barH)/2;

      bar.style.left = (padX + left) + 'px';
      bar.style.width = width + 'px';
      bar.style.top = top + 'px';
      bar.style.height = barH + 'px';
      bar.style.transform = 'none';
      bar.textContent = `${a.id} (${a.start},${a.finish})`;
      container.appendChild(bar);
    });
  }

  function setState(id, state){
    const el = container.querySelector(`[data-id="${id}"]`);
    if (el) el.className = `activity-bar ${state}`;
  }

  let step = 0;
  let selected = [];
  let order = activities.slice().sort((a,b)=> a.finish - b.finish);

  function doStep(){
    if (step >= order.length){
      info.textContent = `Done. Selected: ${selected.join(', ')}.`;
      return;
    }
    const cur = order[step++];
    const last = selected[selected.length-1];
    const lastFinish = last ? order.find(x=>x.id===last)?.finish : -Infinity;
    if (!last || cur.start >= lastFinish){
      selected.push(cur.id);
      setState(cur.id, 'selected');
      info.textContent = `Pick ${cur.id} (earliest finish), no overlap.`;
    } else {
      setState(cur.id, 'rejected');
      info.textContent = `Reject ${cur.id} (overlaps last selected).`;
    }
  }

  function resetAll(){
    step = 0; selected = [];
    order = activities.slice().sort((a,b)=> a.finish - b.finish);
    renderBars();
    if (info) info.textContent = 'Strategy: sort by earliest finish time.';
  }

  btn.addEventListener('click', doStep);
  reset.addEventListener('click', resetAll);
  window.addEventListener('resize', renderBars);
  resetAll();
})();

/* Fractional Knapsack */
(function(){
  const btn = document.getElementById('knapsackStepBtn');
  const reset = document.getElementById('knapsackResetBtn');
  const fill = document.getElementById('knapsackFill');
  const info = document.getElementById('knapsackInfo');
  const itemsEl = document.getElementById('knapsackItems');
  if(!btn) return;

  const items = [
    { id:1, v:60, w:10, ratio:6.0 },
    { id:2, v:100, w:20, ratio:5.0 },
    { id:3, v:120, w:30, ratio:4.0 }
  ];
  const W = 50;

  let order, i, totalW, totalV;

  function mark(id, cls){
    const el = itemsEl.querySelector(`[data-id="${id}"]`);
    if(!el) return;
    el.classList.remove('selected','partial');
    el.classList.add(cls);
  }

  function resetAll(){
    order = items.slice().sort((a,b)=> b.ratio - a.ratio);
    i = 0; totalW = 0; totalV = 0;
    fill.style.width = '0%';
    itemsEl.querySelectorAll('.knapsack-item').forEach(el => el.classList.remove('selected','partial'));
    info.textContent = 'Pick by highest ratio first.';
  }

  function step(){
    if (i >= order.length){ info.textContent = `Done. Value=${totalV}, Weight=${totalW}/${W}`; return; }
    const it = order[i++];
    if (totalW + it.w <= W){
      totalW += it.w; totalV += it.v;
      mark(it.id, 'selected');
      info.textContent = `Take all of Item ${it.id}. Value=${totalV}, Weight=${totalW}/${W}`;
    } else if (totalW < W){
      const remain = W - totalW;
      const frac = remain / it.w;
      totalW += remain; totalV += it.v * frac;
      mark(it.id, 'partial');
      info.textContent = `Take ${Math.round(frac*100)}% of Item ${it.id}. Value≈${totalV.toFixed(1)}, Weight=${totalW}/${W}`;
    } else {
      info.textContent = 'Capacity full.';
    }
    fill.style.width = `${(totalW/W)*100}%`;
  }

  btn.addEventListener('click', step);
  reset.addEventListener('click', resetAll);
  resetAll();
})();

/* Graph utilities */
function drawGraph(svg, nodes, edges){
  // draw edges
  edges.forEach((e, idx)=>{
    const [u,v,w] = e;
    const a = nodes[u], b = nodes[v];
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
    line.setAttribute('class', 'edge');
    line.dataset.u = u; line.dataset.v = v; line.dataset.w = w; line.id = `e-${u}-${v}-${idx}`;
    svg.appendChild(line);

    const cx = (a.x + b.x)/2, cy = (a.y + b.y)/2;
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', cx-14); bg.setAttribute('y', cy-10);
    bg.setAttribute('width', 28); bg.setAttribute('height', 20);
    bg.setAttribute('class', 'weight-bg');
    svg.appendChild(bg);

    const wt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    wt.setAttribute('x', cx); wt.setAttribute('y', cy+4);
    wt.setAttribute('class', 'weight-text');
    wt.textContent = w;
    svg.appendChild(wt);
  });
  // draw nodes
  Object.entries(nodes).forEach(([id, p])=>{
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', p.x); circle.setAttribute('cy', p.y);
    circle.setAttribute('r', 20); circle.setAttribute('class','node');
    svg.appendChild(circle);
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', p.x); label.setAttribute('y', p.y+4);
    label.setAttribute('class','node-label'); label.textContent = id;
    svg.appendChild(label);
  });
}

function makeSVG(container){
  container.innerHTML = '';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'graph');
  container.appendChild(svg);
  return svg;
}

/* Kruskal interactive graph */
(function(){
  const btn = document.getElementById('kruskalStepBtn');
  const reset = document.getElementById('kruskalResetBtn');
  const container = document.getElementById('kruskalGraph');
  const info = document.getElementById('kruskalInfo');
  if(!btn) return;

  const nodes = {
    A:{x:90,y:80}, B:{x:260,y:80}, C:{x:400,y:160},
    D:{x:260,y:260}, E:{x:140,y:190}, F:{x:420,y:320}, G:{x:140,y:330}
  };
  const edges = [
    ['C','E',2], ['D','E',3], ['A','B',4], ['C','D',5], ['E','G',6],
    ['D','F',7], ['C','G',7], ['B','C',8], ['A','C',9], ['A','G',10], ['F','G',11]
  ];
  let order = edges.slice().sort((a,b)=> a[2]-b[2]);

  let svg, parent, rnk, selected, i;
  function find(x){ if(parent[x]!==x) parent[x] = find(parent[x]); return parent[x]; }
  function union(x,y){
    x = find(x); y = find(y);
    if (x===y) return false;
    if (rnk[x]<rnk[y]) [x,y] = [y,x];
    parent[y]=x; if (rnk[x]===rnk[y]) rnk[x]++;
    return true;
  }

  function render(){
    svg = makeSVG(container);
    drawGraph(svg, nodes, edges);
  }

  function resetAll(){
    render();
    parent = {}; rnk = {};
    Object.keys(nodes).forEach(v=> (parent[v]=v, rnk[v]=0));
    selected = 0; i = 0;
    info.textContent = 'Edges sorted by weight. Select if it does not form a cycle.';
  }

  function setEdgeState(u,v,w, cls){
    const el = Array.from(svg.querySelectorAll('.edge')).find(e =>
      (e.dataset.u===u && e.dataset.v===v && +e.dataset.w===w) ||
      (e.dataset.u===v && e.dataset.v===u && +e.dataset.w===w)
    );
    if (el){ el.classList.remove('selected','rejected'); el.classList.add(cls); }
  }

  function step(){
    if (selected >= Object.keys(nodes).length - 1){ info.textContent = 'Done. Collected V−1 edges.'; return; }
    if (i >= order.length){ info.textContent = 'No more edges.'; return; }
    const [u,v,w] = order[i++];
    if (find(u) !== find(v)){
      union(u,v); selected++;
      setEdgeState(u,v,w,'selected');
      info.textContent = `Take ${u}–${v} (w=${w}).`;
    } else {
      setEdgeState(u,v,w,'rejected');
      info.textContent = `Skip ${u}–${v} (w=${w}) — would create a cycle.`;
    }
  }

  btn.addEventListener('click', step);
  reset.addEventListener('click', resetAll);
  window.addEventListener('resize', render);
  resetAll();
})();

/* Prim interactive graph */
(function(){
  const btn = document.getElementById('primStepBtn');
  const reset = document.getElementById('primResetBtn');
  const container = document.getElementById('primGraph');
  const info = document.getElementById('primInfo');
  if(!btn) return;

  const nodes = {
    A:{x:90,y:80}, B:{x:260,y:80}, C:{x:400,y:160},
    D:{x:260,y:260}, E:{x:140,y:190}, F:{x:420,y:320}, G:{x:140,y:330}
  };
  const edges = [
    ['C','E',2], ['D','E',3], ['A','B',4], ['C','D',5], ['E','G',6],
    ['D','F',7], ['C','G',7], ['B','C',8], ['A','C',9], ['A','G',10], ['F','G',11]
  ];

  let svg, visited, mst, frontier;

  function render(){
    svg = makeSVG(container);
    drawGraph(svg, nodes, edges);
  }

  // helper to set an edge class
  function setEdge(u,v,w, cls){
    const el = Array.from(svg.querySelectorAll('.edge')).find(e =>
      (e.dataset.u===u && e.dataset.v===v && +e.dataset.w===w) ||
      (e.dataset.u===v && e.dataset.v===u && +e.dataset.w===w)
    );
    if (el){ el.classList.remove('selected','rejected'); el.classList.add(cls); }
  }

  function resetAll(){
    render();
    visited = new Set(['A']);
    mst = [];
    frontier = edges.slice().filter(([u,v]) =>
      (visited.has(u) && !visited.has(v)) || (visited.has(v) && !visited.has(u))
    );
    info.textContent = 'Start at A. Choose the cheapest edge leaving the tree.';
  }

  function step(){
    if (visited.size >= Object.keys(nodes).length){
      info.textContent = 'Done. All vertices visited.';
      return;
    }
    if (frontier.length === 0){ info.textContent = 'No frontier edges — graph disconnected?'; return; }
    frontier.sort((a,b)=> a[2]-b[2]);
    const [u,v,w] = frontier.shift();
    const next = visited.has(u) ? v : u;
    if (!visited.has(next)){
      mst.push([u,v,w]); visited.add(next);
      setEdge(u,v,w, 'selected');
      info.textContent = `Add ${u}–${v} (w=${w}). Visit ${next}.`;
      frontier = frontier.filter(([x,y]) => !(visited.has(x) && visited.has(y)));
      edges.forEach(([x,y,ww])=>{
        const aIn = visited.has(x), bIn = visited.has(y);
        if (aIn ^ bIn){
          if (!frontier.some(([p,q,pp])=>( (p===x && q===y && pp===ww) || (p===y && q===x && pp===ww)))){
            frontier.push([x,y,ww]);
          }
        }
      });
    } else {
      setEdge(u,v,w, 'rejected');
      info.textContent = `Skip ${u}–${v} (w=${w}) — both endpoints already in tree.`;
    }
  }

  btn.addEventListener('click', step);
  reset.addEventListener('click', resetAll);
  window.addEventListener('resize', render);
  resetAll();
})();
