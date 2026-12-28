"use strict";
const KEY='jinro_web_save_v1';
const app=document.getElementById('app');
let s=null, tick=null;
const escapeHtml=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const alive=()=>s.players.filter(p=>s.status[p]==='alive');
const names=()=>s.players;
const role=p=>s.roles[p];
const title=t=>`<h1>人狼 WEB</h1><h2>${escapeHtml(t)}</h2>`;
const card=x=>`<div class="card">${x}</div>`;
const btn=(label,fn,cls='')=>`<button class="${cls}" data-action="${fn}">${escapeHtml(label)}</button>`;
const notice=t=>card(`<p class="center">${escapeHtml(t)}</p>`);
function persist(){if(s)localStorage.setItem(KEY,JSON.stringify(s));}
function render(body) {
    app.innerHTML = body + `
        <footer class="privacy-footer">
            <a
                href="https://shigure3561.github.io/Privacy-Policy/"
                target="_blank"
                rel="noopener noreferrer"
            >
                プライバシーポリシー
            </a>
        </footer>
    `;

    app.querySelectorAll('[data-action]').forEach(b =>
        b.addEventListener('click', () => actions[b.dataset.action]?.())
    );
}
<!-- 忍者AdMax 広告 -->
<div class="ad-container">
    <script src="https://adm.shinobi.jp/s/24c5bc042d427a741054b26367b089c6"></script>
</div>
<!-- 広告ここまで -->
function roster(){return s.players.map(p=>`${escapeHtml(p)}：${s.status[p]==='alive'?'生存':s.status[p]==='killed'?'襲撃':'追放'}`).join('<br>');}
function footer(){return card(`<details><summary>参加者一覧</summary><p>${roster()}</p></details><small>進行状況は自動保存されます。役職が見える画面では他の人に渡さないでください。</small>`);}
function saveRender(body){persist();render(body+footer());}
function clearTick(){if(tick){clearInterval(tick);tick=null;}}
function startScreen(){clearTick();s=null;const has=!!localStorage.getItem(KEY);render(title('タイトル')+card('<p>1台のスマホを順番に回して遊ぶ人狼ゲーム</p>'+btn('新しいゲーム','new')+(has?btn('続きから再開','load','secondary'):'')+'<small>この端末・ブラウザ内に自動保存します。</small>'));}
function newGame(){s={phase:'setup',players:[],roles:{},status:{},wolfCount:1,enabled:{'騎士':true,'占い師':true,'霊媒師':false,'狂人':false,'てるてる':false},minutes:5,day:0,index:0,actions:{},suspects:{},votes:{},runoff:null,lastExecuted:null,deadline:null,remaining:300,afterDiscussion:'night',message:'',winner:''};setup();}
function setup(){s.phase='setup';let body=title('参加者設定')+card('<label>参加人数（3〜20人）<input id="count" type="number" min="3" max="20" value="'+(s.players.length||6)+'"></label><div id="names"></div>'+btn('役職設定へ','readNames'));render(body);const count=app.querySelector('#count'),box=app.querySelector('#names');function update(){const n=Math.max(3,Math.min(20,Number(count.value)||3));const old=[...box.querySelectorAll('input')].map(x=>x.value);box.innerHTML=Array.from({length:n},(_,i)=>`<label>${i+1}人目<input type="text" maxlength="30" value="${escapeHtml(old[i]??s.players[i]??'プレイヤー'+(i+1))}"></label>`).join('');}count.addEventListener('change',update);update();}
function readNames(){const v=[...app.querySelectorAll('#names input')].map((x,i)=>x.value.trim()||`プレイヤー${i+1}`);if(new Set(v).size!==v.length){alert('同じ名前は使用できません');return;}s.players=v;s.status=Object.fromEntries(v.map(p=>[p,'alive']));rolesSetup();}
function rolesSetup(){s.phase='roles';const used=s.wolfCount+Object.values(s.enabled).filter(Boolean).length;let body=title('役職設定')+card(`<label>人狼の人数<input id="wolves" type="number" min="1" max="${s.players.length-1}" value="${s.wolfCount}"></label>`+Object.keys(s.enabled).map(k=>`<label class="option"><input type="checkbox" data-role="${k}" ${s.enabled[k]?'checked':''}>${k}</label>`).join('')+`<label>議論時間（分）<input id="minutes" type="number" min="1" max="30" value="${s.minutes}"></label><p id="citizens">市民：${s.players.length-used}人</p>`+btn('ゲーム開始','startGame')+btn('名前を戻って修正','backSetup','secondary'));render(body);const recalc=()=>{const w=Number(app.querySelector('#wolves').value);const u=w+[...app.querySelectorAll('[data-role]')].filter(x=>x.checked).length;app.querySelector('#citizens').textContent=`市民：${s.players.length-u}人`;};app.querySelectorAll('input').forEach(x=>x.addEventListener('change',recalc));}
function startGame(){const w=Number(app.querySelector('#wolves').value),m=Number(app.querySelector('#minutes').value),en=Object.fromEntries([...app.querySelectorAll('[data-role]')].map(x=>[x.dataset.role,x.checked]));if(!Number.isInteger(w)||w<1||w>=s.players.length||w+Object.values(en).filter(Boolean).length>s.players.length){alert('役職数が参加人数を超えないように設定してください');return;}if(!Number.isInteger(m)||m<1||m>30){alert('議論時間は1〜30分にしてください');return;}s.wolfCount=w;s.enabled=en;s.minutes=m;let r=[...Array(w).fill('人狼'),...Object.keys(en).filter(k=>en[k])];while(r.length<s.players.length)r.push('市民');for(let i=r.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}s.roles=Object.fromEntries(s.players.map((p,i)=>[p,r[i]]));s.index=0;s.phase='roleGate';show();}
function show(){clearTick();let body='';switch(s.phase){case 'setup':setup();return;case 'roles':rolesSetup();return;case 'roleGate':if(s.index>=s.players.length){s.phase='discussion';s.afterDiscussion='night';s.message='全員の役職確認が終了しました。最初の議論を始められます。';s.remaining=s.minutes*60;show();return;}body=title('役職確認')+notice(`${s.players[s.index]} さんにスマホを渡してください`)+btn('役職を見る','reveal');break;case 'roleReveal':{const p=s.players[s.index];body=title('あなたの役職')+card(`<p class="center">${escapeHtml(p)}</p><h2 class="center tag">${escapeHtml(role(p))}</h2>`+(role(p)==='人狼'?`<p>仲間：${escapeHtml(s.players.filter(q=>q!==p&&role(q)==='人狼').join('、')||'なし')}</p>`:'')+btn('確認した（画面を隠す）','nextRole'));break;}case 'discussion':body=discussionView();break;case 'nightIntro':body=title(`${s.day}日目の夜`)+notice('夜の行動を順番に行います')+btn('夜行動開始','nightNext');break;case 'nightGate':body=title('夜の行動')+notice(`${alive()[s.index]} さんにスマホを渡してください`)+btn('画面を見る','nightReveal');break;case 'nightAction':body=nightView();break;case 'seerResult':body=title('占い結果')+notice(s.message)+btn('確認した','nightDone');break;case 'nightResult':body=title(`${s.day}日目の朝`)+notice(s.message)+btn('議論へ','toDiscussion');break;case 'voteGate':body=title(s.runoff?'決選投票':'投票')+notice(`${alive()[s.index]} さんにスマホを渡してください`)+btn('投票画面を見る','voteReveal');break;case 'voteAction':body=voteView();break;case 'voteResult':body=title('投票結果')+notice(s.message)+btn('次の夜へ','toNight');break;case 'end':body=title('ゲーム終了')+card(`<h2 class="center tag">${escapeHtml(s.winner)}</h2><p>${s.players.map(p=>`${escapeHtml(p)}：${escapeHtml(role(p))}`).join('<br>')}</p>`)+btn('新しいゲーム','reset','danger');break;default:startScreen();return;}saveRender(body);if(s.phase==='discussion')runTimer();}
function options(arr){return arr.map((p,i)=>`<label class="option"><input type="radio" name="target" value="${escapeHtml(p)}" ${i===0?'checked':''}>${escapeHtml(p)}</label>`).join('');}
function selected(){return app.querySelector('input[name="target"]:checked')?.value||null;}
function nightView(){const p=alive()[s.index],r=role(p);let targets=[],label='決定';if(r==='人狼'){targets=alive().filter(q=>role(q)!=='人狼');label='襲撃';}else if(r==='占い師'){targets=s.players.filter(q=>q!==p);label='占う';}else if(r==='騎士'){targets=alive().filter(q=>q!==p);label='護衛';}else if(r==='霊媒師'){const t=s.lastExecuted;return title('霊媒師')+card(`<h2>${t?`${escapeHtml(t)} は ${role(t)==='人狼'?'人狼':'人狼ではない'}`:'まだ追放者はいません'}</h2>`+btn('確認した','nightDone'));}else{targets=alive().filter(q=>q!==p);label='怪しいと思う人を決定';}return title(`${escapeHtml(p)}：${escapeHtml(r)}`)+card(`<p>${r==='市民'||r==='狂人'||r==='てるてる'?'怪しいと思う人を選択（襲撃ではありません）':'対象を選んでください'}</p>`+(targets.length?options(targets)+btn(label,'nightSubmit'):btn('対象なし・次へ','nightDone')));}
function nightSubmit(){const p=alive()[s.index],r=role(p),t=selected();if(!t){alert('対象を選択してください');return;}if(r==='占い師'){s.message=`${t} は ${role(t)==='人狼'?'人狼':'人狼ではない'}`;s.phase='seerResult';persist();render(title('占い結果')+notice(s.message)+btn('確認した','nightDone')+footer());return;}if(r==='人狼')s.actions[p]={type:'wolf',target:t};else if(r==='騎士')s.actions[p]={type:'guard',target:t};else s.suspects[p]=t;nightDone();}
function nightDone(){s.index++;nightNext();}
function nightNext(){if(s.index>=alive().length){resolveNight();return;}s.phase='nightGate';show();}
function resolveNight(){const guarded=new Set(Object.values(s.actions).filter(a=>a.type==='guard').map(a=>a.target));const targets=[...new Set(Object.values(s.actions).filter(a=>a.type==='wolf').map(a=>a.target))];const victims=targets.filter(p=>s.status[p]==='alive'&&!guarded.has(p));victims.forEach(p=>s.status[p]='killed');if(checkWin())return;s.message=victims.length?`${victims.join('、')} が襲撃されました`:'今夜の犠牲者はいません';s.phase='nightResult';show();}
function discussionView(){return title(s.day===0?'ゲーム開始前の議論':`${s.day}日目の昼`)+notice(s.message||'議論を始めましょう')+card(`<p class="center">議論タイマー</p><div class="timer" id="clock">00:00</div>`+btn(s.deadline?'一時停止':'スタート・再開','timerToggle','secondary')+btn('タイマーをリセット','timerReset','secondary')+btn(s.afterDiscussion==='night'?'夜へ':'投票へ',s.afterDiscussion==='night'?'toNight':'toVote'))+`<small>タイマーは自動で投票へ進みません。</small>`;}
function timeRemaining(){return s.deadline?Math.max(0,Math.ceil((s.deadline-Date.now())/1000)):Math.max(0,s.remaining);}
function runTimer(){clearTick();function paint(){if(s.phase!=='discussion'){clearTick();return;}const t=timeRemaining();const c=app.querySelector('#clock');if(c)c.textContent=`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;if(t===0&&s.deadline){s.deadline=null;s.remaining=0;persist();clearTick();alert('議論時間が終了しました');show();}}paint();tick=setInterval(paint,250);}
function timerToggle(){if(s.deadline){s.remaining=timeRemaining();s.deadline=null;}else if(s.remaining>0)s.deadline=Date.now()+s.remaining*1000;show();}
function timerReset(){s.deadline=null;s.remaining=s.minutes*60;show();}
function toDiscussion(){s.phase='discussion';s.afterDiscussion='vote';s.remaining=s.minutes*60;s.deadline=null;show();}
function toNight(){s.deadline=null;s.day++;s.index=0;s.actions={};s.suspects={};s.phase='nightIntro';show();}
function toVote(){s.deadline=null;s.index=0;s.votes={};s.runoff=null;s.phase='voteGate';show();}
function voteView(){const voter=alive()[s.index],targets=(s.runoff||alive()).filter(p=>p!==voter);return title(s.runoff?'決選投票':'投票')+card(`<p>${escapeHtml(voter)} さんの投票</p>`+(targets.length?options(targets)+btn('投票する','voteSubmit'):btn('投票先なし・次へ','voteSkip')));}
function voteSubmit(){const t=selected();if(!t){alert('投票先を選択してください');return;}s.votes[alive()[s.index]]=t;voteSkip();}
function voteSkip(){s.index++;if(s.index>=alive().length)finishVote();else{s.phase='voteGate';show();}}
function finishVote(){const counts={};Object.values(s.votes).forEach(t=>counts[t]=(counts[t]||0)+1);const max=Math.max(0,...Object.values(counts));const tied=Object.keys(counts).filter(t=>counts[t]===max);if(tied.length>1){if(s.runoff){s.message='決選投票でも同票でした。本日の追放者はいません。';s.phase='voteResult';}else{s.runoff=tied;s.votes={};s.index=0;s.phase='voteGate';}show();return;}if(tied.length===0){s.message='本日の追放者はいません。';s.phase='voteResult';show();return;}const p=tied[0];s.status[p]='executed';s.lastExecuted=p;if(role(p)==='てるてる'){end(`${p}（てるてる）の勝利！`);return;}if(checkWin())return;s.message=`${p} が追放されました`;s.phase='voteResult';show();}
function checkWin(){const a=alive(),w=a.filter(p=>role(p)==='人狼').length,v=a.length-w;if(w===0){end('村人陣営の勝利！');return true;}if(w>=v){end('人狼陣営の勝利！');return true;}return false;}
function end(text){s.winner=text;s.phase='end';show();}
function load(){try{const data=JSON.parse(localStorage.getItem(KEY));if(!data||!Array.isArray(data.players)||!data.phase)throw Error('invalid');s=data;show();}catch(e){alert('セーブデータを読み込めませんでした');startScreen();}}
const actions={new:newGame,load,readNames,backSetup:setup,startGame,reveal:()=>{s.phase='roleReveal';show();},nextRole:()=>{s.index++;s.phase='roleGate';show();},nightNext,nightReveal:()=>{s.phase='nightAction';show();},nightSubmit,nightDone,toNight,toDiscussion,toVote,timerToggle,timerReset,voteReveal:()=>{s.phase='voteAction';show();},voteSubmit,voteSkip,reset:()=>{if(confirm('現在のセーブデータを削除して新しく始めますか？')){localStorage.removeItem(KEY);startScreen();}}};
startScreen();
