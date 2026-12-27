const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
const players = Array.from({length:31}, (_,i)=>({
  id:'p'+i, name:'Joueur '+String(i).padStart(2,'0')+(i===5?' Nom particulièrement long':''),
  role:i<4?'Gardien':i<14?'Défenseur':i<23?'Milieu':i<30?'Attaquant':'À définir'
}));
const rows = players.slice(0,18).map((p,i)=>({clubId:p.id,played:13,wins:6,draws:4,losses:3,
  goalsFor:21,goalsAgainst:11,difference:10,points:22,form:['W','L','D']}));
const context = {
  state:{clubs:[],players,matches:[],formations:[{teamId:'t',matchId:'m',captainId:'p1'}]},
  fixtures:()=>Array.from({length:38},(_,i)=>({id:i?'m'+i:'m',status:'played',homeScore:2,awayScore:1,homeClubId:'p0',awayClubId:'p1'})),
  matchCountsForPlayers:()=>true, matchHasScore:()=>true, matchForfeitLabel:()=>'', date:String,
  ownClub:()=>'p0', club:id=>({name:'Club '+id}), activeTeam:()=>({id:'t',name:'Équipe'}),
  activeSeasonId:()=>'',activeSeasonName:()=>'Saison', roster:()=>players, label:p=>p.name,
  playerCategory:p=>p.role||'Milieu', primaryPosition:()=>'MC',positions:[],
  stats:()=>new Map(players.map(p=>[p.id,{matchesPlayed:10,goals:2,assists:1}])),
  standingRecord:()=>({rows}),standingRows:()=>rows,
  studioCoachRankings:()=>[2,5,5,5,0,5,5,5,5,1,0].map(n=>({title:'Top',description:'Détails',
    color:'#334455',entries:players.slice(0,n).map(player=>({player,value:'2',detail:'10 matchs'}))})),
  bestTeamData:()=>{
    const slots=context.tacticalSlots('3-1-5-1');
    return {slots,formation:'3-1-5-1',assignments:Object.fromEntries(slots.map((s,i)=>[s.id,players[i].id])),
      starters:slots.map((s,i)=>({player:players[i],points:23,selectedRole:s.role}))};
  }
};
const source=read('formation-studio.js');
vm.runInNewContext(read('studio-stats.js')+source.slice(0,source.indexOf('function studioEditor()')),context);
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false});
  await win.loadURL('about:blank');
  const page=read('index.html').replace(/<script[\s\S]*?<\/script>/g,'').replace(/<link[^>]+href="([^"]+\.css)"[^>]*>/g,
    (_,file)=>fs.existsSync(path.resolve(__dirname,'../src',file))?'<style>'+read(file)+'</style>':'');
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(page));
  for(const width of [1100,1366,1920,2400]){
    win.setContentSize(width,800);
    const ok=await win.webContents.executeJavaScript(`(()=>{
      const quit=document.querySelector('.topbar #quit-app').getBoundingClientRect();
      const selectors=document.querySelector('.topbar-context').getBoundingClientRect();
      const activity=document.querySelector('#notification-button').getBoundingClientRect();
      if(activity.width && (activity.right>quit.left || quit.left-activity.right>20))return false;
      const logo=document.querySelector('#brand-crest').getBoundingClientRect();
      const style=getComputedStyle(document.querySelector('#brand-crest'));
      const sidebar=document.querySelector('.sidebar');
      return !document.querySelector('.profile-avatar,.top-avatar') && quit.width>0 && quit.right<=innerWidth &&
        quit.right>innerWidth-75 && (quit.left>=selectors.right || quit.bottom<=selectors.top) && quit.top<75 &&
        style.backgroundImage==='none' && style.boxShadow==='none' && style.borderRadius==='0px' &&
        logo.width===102 && logo.height===102 && Math.abs(logo.x+logo.width/2-sidebar.clientWidth/2)<=1;
    })()`);
    console.log('Quitter',width,ok);
    assert.ok(ok);
  }
  Object.assign(context,{esc:String,photo:(_,name,cls)=>'<span class="'+cls+'">FC</span>',
    logo:()=>'',header:()=>'',playerCanPlay:()=>'natural',positionName:String,
    secondaryPositions:()=>[],positionInfo:()=>({}),playerAvailability:()=>({status:'available'}),
    roster:()=>players.slice(0,25),tacticalEnsure:()=>{}});
  for(const width of [1280,1440,1920,2524]){
    win.setContentSize(width,1230);
    await win.webContents.executeJavaScript(`new Promise(resolve=>{
      if(innerWidth===${width})resolve(true);
      else window.addEventListener('resize',()=>resolve(true),{once:true});
    })`);
    for(const formation of vm.runInContext('Object.keys(tacticalSystems)',context)){
      context.composition={formation,matchId:'m',coachPlayerId:'p1',captainId:'p1',
        assignments:Object.fromEntries(context.tacticalSlots(formation).map((s,i)=>[s.id,players[i].id])),
        benchIds:['p11','p12','p13','p14','p15']};
      const markup=context.formationEditor();
      const result=await win.webContents.executeJavaScript(`(()=>{
        document.body.innerHTML=${JSON.stringify(markup)};
        document.body.style.paddingInline='110px';
        const box=s=>document.querySelector(s).getBoundingClientRect();
        const pitch=box('.tactical-pitch'),cards=[...document.querySelectorAll('.tactical-slot')].map(el=>el.getBoundingClientRect());
        return {width:pitch.width,bench:box('.tactical-bench .tactical-player').width,
          roster:box('.tactical-roster .tactical-player').width,
          gap:Math.min(...cards.flatMap((a,i)=>cards.slice(i+1).map(b=>Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom))))};
      })()`);
      if(formation==='4-3-1-2')console.log(width,formation,JSON.stringify(result));
      assert.ok(result.gap>3 && (width<2500 || result.width>700 && result.roster>150 && result.bench>150));
    }
  }
  context.roster=()=>players;
  const renderer=read('renderer.js');
  Object.assign(context,{esc:String,photo:(_,name,cls)=>'<span class="'+cls+'">FC</span>'});
  vm.runInContext(renderer.slice(renderer.indexOf('function dashboardCompositionPanel('),renderer.indexOf('function dashboardOverview()')),context);
  for(const formation of vm.runInContext('Object.keys(tacticalSystems)',context)){
    const saved=context.state.formations[0];
    saved.formation=formation;
    saved.assignments=Object.fromEntries(context.tacticalSlots(formation).map((slot,i)=>[slot.id,players[i].id]));
    saved.benchIds=['p11'];
    const panel=context.dashboardCompositionPanel({id:'m'});
    const ok=await win.webContents.executeJavaScript(`(()=>{
      document.body.innerHTML=${JSON.stringify(panel)};
      const pitch=document.querySelector('.dashboard-composition-pitch');
      return [420,560,710,980].every(width=>{
        pitch.style.width=width+'px';
        const cards=[...pitch.querySelectorAll('article')].map(el=>el.getBoundingClientRect());
        return cards.length===11 && cards.every((a,i)=>cards.slice(i+1).every(b=>
          Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)>6));
      });
    })()`);
    assert.ok(ok,formation);
  }
  await win.loadURL('about:blank');
  const saved={formation:'4-3-3',participantIds:['p1','p2'],assignments:{'0-0':'p1'},benchIds:['p2'],captainId:'p1'};
  for(const layout of ['formation','bestteam']){
    const coverage=[];
    for(const eco of [false,true]){
      const svg=await context.studioCreateSvg(layout,saved,'landscape',eco);
      assert.match(svg,/>C<\/text>/);
      assert.match(svg,/Joueur 01/);
      coverage.push(await win.webContents.executeJavaScript(`(async()=>{
        const img=new Image();
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(${JSON.stringify(svg)});
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=900;canvas.height=636;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='white';ctx.fillRect(0,0,900,636);ctx.drawImage(img,0,0,900,636);
        const pixels=ctx.getImageData(0,0,900,636).data;
        let dark=0;
        for(let i=0;i<pixels.length;i+=4)dark+=765-pixels[i]-pixels[i+1]-pixels[i+2];
        return dark/(900*636*765);
      })()`));
    }
    console.log(layout,coverage);
    assert.ok(coverage[1]>0 && coverage[1]<coverage[0]*.5);
  }
  for(const layout of ['players','squad','standings','coach','bestteam','results','season','club']){
    const modes=['club','season','squad'].includes(layout)?['portrait']:layout==='bestteam'?['landscape']:['portrait','landscape'];
    for(const mode of modes){
      const svg=await context.studioCreateSvg(layout,null,mode);
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
      if(layout==='squad'||layout==='players')assert.equal(svg.match(/Joueur \d\d/g)?.length,31);
      if(layout==='bestteam')assert.equal(svg.match(/>C<\/text>/g)?.length,2);
      const result=await win.webContents.executeJavaScript(`(async()=>{
        const svg=${JSON.stringify(svg)};
        const img=new Image();
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        await img.decode();
        document.body.innerHTML=svg;
        const root=document.querySelector('svg'),vb=root.viewBox.baseVal;
        const boxes=[...root.querySelectorAll('text')].map(t=>t.getBoundingClientRect());
        const page=root.getBoundingClientRect();
        return {ratio:vb.width/vb.height,width:img.naturalWidth/img.naturalHeight,
          outside:boxes.filter(b=>b.left<page.left-1||b.right>page.right+1||b.bottom>page.bottom+1).length,
          coverage:(Math.max(...boxes.map(b=>b.right))-Math.min(...boxes.map(b=>b.left)))/page.width};
      })()`);
      console.log(layout,mode,JSON.stringify(result));
      assert.equal(result.outside,0);
      assert.ok(Math.abs(result.ratio-result.width)<.002);
      if(['players','squad','coach','bestteam','results','standings','season'].includes(layout)){
        assert.ok(result.coverage>.85);
      }
    }
  }
  app.exit(0);
}).catch(error=>{console.error(error);app.exit(1)});
