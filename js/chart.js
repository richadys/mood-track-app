// chart.js - draws rounded colored bars and emoji heads for mood
let canvas, ctx, deviceRatio;
let bars = [];

export function initChart(){
  canvas = document.getElementById("trendCanvas");
  ctx = canvas.getContext("2d");
  deviceRatio = window.devicePixelRatio || 1;
  window.addEventListener("resize", () => { if(canvas) draw([]); });
}

// draw expects `data` array (ascending by date) and a callback
export function draw(data, onSelect){
  if(!canvas) initChart();
  // scale canvas
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  canvas.width = Math.floor(cssW * deviceRatio);
  canvas.height = Math.floor(cssH * deviceRatio);
  ctx.setTransform(deviceRatio,0,0,deviceRatio,0,0);
  ctx.clearRect(0,0,cssW,cssH);

  if(!data || data.length === 0) return;

  const padding = 18;
  const chartW = cssW - padding*2;
  const chartH = cssH - padding*2;
  const maxMood = 5;
  const maxSleep = Math.max(8, ...data.map(d => Number(d.sleep || 0)));

  const count = data.length;
  const gap = 10;
  const groupW = (chartW - (count-1)*gap) / count;
  const barW = Math.max(18, Math.floor(groupW*0.38));
  const barW2 = barW;

  bars = [];

  // draw grid lines for sleep/mood scale subtle
  ctx.strokeStyle = "rgba(10,30,40,0.06)";
  ctx.lineWidth = 1;
  for(let i=0;i<4;i++){
    const y = padding + (i+1) * (chartH/5);
    ctx.beginPath(); ctx.moveTo(padding, y); ctx.lineTo(padding + chartW, y); ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.font = "12px Inter, system-ui";

  data.forEach((d, i) => {
    const groupX = padding + i * (groupW + gap);
    // mood (left)
    const moodVal = Number(d.mood || 0);
    const moodHeight = (moodVal / maxMood) * (chartH * 0.75);
    const moodX = groupX + (groupW - (barW + barW2 + 6)) / 2;
    const moodY = padding + (chartH - moodHeight);

    // sleep (right)
    const sleepVal = Number(d.sleep || 0);
    const sleepHeight = (sleepVal / maxSleep) * (chartH * 0.75);
    const sleepX = moodX + barW + 6;
    const sleepY = padding + (chartH - sleepHeight);

    // draw mood bar (green)
    roundRect(ctx, moodX, moodY, barW, moodHeight, 8);
    ctx.fillStyle = "rgba(103,205,142,0.95)";
    ctx.fill();

    // draw sleep bar (blue)
    roundRect(ctx, sleepX, sleepY, barW2, sleepHeight, 8);
    ctx.fillStyle = "rgba(110,170,255,0.95)";
    ctx.fill();

    // draw emoji on top of mood bar (map mood to emoji)
    const emoji = emojiForMood(moodVal);
    ctx.font = "18px Inter, system-ui";
    const emojiX = moodX + barW/2;
    const emojiY = moodY - 10;
    ctx.fillText(emoji, emojiX, emojiY);

    // date label
    ctx.fillStyle = "#2a3b47";
    ctx.font = "11px Inter, system-ui";
    ctx.fillText(d.date.slice(5), groupX + groupW/2, padding + chartH + 16);

    // record hit boxes (in css coords)
    bars.push({
      data: d,
      rects: [
        {x:moodX, y:moodY, w:barW, h:moodHeight, type:"mood"},
        {x:sleepX, y:sleepY, w:barW2, h:sleepHeight, type:"sleep"}
      ]
    });
  });

  // handle clicks
  canvas.onclick = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left);
    const y = (ev.clientY - rect.top);
    const hit = hitTest(x, y);
    if(hit && typeof onSelect === "function") onSelect(hit.data);
  };
}

function hitTest(x,y){
  for(const b of bars){
    for(const r of b.rects){
      if(x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return b;
    }
  }
  return null;
}

function emojiForMood(val){
  if(val >= 5) return "😁"; // very happy
  if(val >= 4) return "🙂";
  if(val >= 3) return "😐";
  if(val >= 2) return "😕";
  return "😫";
}

function roundRect(ctx,x,y,w,h,r){
  const radius = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+radius, y);
  ctx.arcTo(x+w, y, x+w, y+h, radius);
  ctx.arcTo(x+w, y+h, x, y+h, radius);
  ctx.arcTo(x, y+h, x, y, radius);
  ctx.arcTo(x, y, x+w, y, radius);
  ctx.closePath();
}
