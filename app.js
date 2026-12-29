const $ = s => document.querySelector(s);
const state = { user: null, category: 'All', page: 'home', debates: [], activeDebate: null, authMode: 'login', replyTo: null, toastTimer: null };
const api = async (url, options = {}) => {
  const response = await fetch(url, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
};
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = name => (name || 'D').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
function toast(message) { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(state.toastTimer); state.toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
function setUser(user) { state.user=user; renderAuth(); }
function renderAuth() {
  $('#authArea').innerHTML = state.user
    ? `<button class="profile-pill" id="profileButton"><span class="avatar">${escapeHtml(initials(state.user.name))}</span><span>${escapeHtml(state.user.name.split(' ')[0])}</span></button><button class="btn btn-outline btn-small" id="logoutButton">Log out</button>`
    : '<button class="btn btn-outline btn-small" data-auth="login">Log in</button><button class="btn btn-primary btn-small" data-auth="register">Join community <span>↗</span></button>';
}
async function loadStats() {
  const s=await api('/api/stats');
  $('#statDebates').textContent=s.debates; $('#statMembers').textContent=s.members; $('#statArguments').textContent=s.arguments; $('#statVotes').textContent=s.votes;
}
async function loadDebates() {
  const params=new URLSearchParams({q:$('#searchInput').value,sort:$('#sortSelect').value});
  if(state.category!=='All') params.set('category',state.category);
  const data=await api('/api/debates?'+params);
  state.debates=data.debates; renderDebates();
}
function renderDebates() {
  const grid=$('#debateGrid');
  if(!state.debates.length){grid.innerHTML='<div class="empty-state"><b>No debates found just yet.</b>Try another search or be the first to start this conversation.</div>';return;}
  grid.innerHTML=state.debates.map(d=>{
    const total=d.agree_count+d.disagree_count;
    return `<article class="debate-card"><div class="card-top"><span class="category-tag" data-category="${escapeHtml(d.category)}">${escapeHtml(d.category)}</span>${total+d.comment_count>=5?'<span class="trending-tag">✦ TRENDING</span>':''}</div><h3>${escapeHtml(d.title)}</h3><p>${escapeHtml(d.description)}</p><div class="card-author">Started by <button data-profile="${d.user_id}">${escapeHtml(d.author)}</button> · ${new Date(d.created_at.replace(' ','T')+'Z').toLocaleDateString()}</div><div class="card-bottom"><div class="vote-mini"><button class="${d.my_vote==='agree'?'chosen':''}" data-vote="${d.id}" data-choice="agree">↑ Agree ${d.agree_count}</button><button class="${d.my_vote==='disagree'?'chosen':''}" data-vote="${d.id}" data-choice="disagree">↓ Disagree ${d.disagree_count}</button></div><button class="card-comment" data-detail="${d.id}">◷ ${d.comment_count} comments</button></div></article>`;
  }).join('');
}
function openAuth(mode) {
  state.authMode=mode; const register=mode==='register';
  $('#modalTitle').textContent=register?'Create your account':'Welcome back';
  $('#modalSubtitle').textContent=register?'Join thoughtful conversations and share your perspective.':'Sign in to join the conversation.';
  $('#nameField').classList.toggle('hidden',!register);
  $('#authPassword').autocomplete=register?'new-password':'current-password';
  $('#authSubmit').textContent=register?'Create account':'Log in';
  $('#switchAuth').innerHTML=register?'Already a member? <button data-auth="login">Log in</button>':'New to Debate Hub? <button data-auth="register">Create an account</button>';
  $('#authError').textContent=''; $('#authForm').reset(); $('#modalBackdrop').classList.remove('hidden');
}
function closeModal(id){$(id).classList.add('hidden');}
async function showDetail(id) {
  const debate=state.debates.find(d=>d.id===Number(id)); if(!debate)return;
  state.activeDebate=debate; state.replyTo=null;
  const data=await api(`/api/debates/${id}/comments`);
  const comments=data.comments;
  $('#detailContent').innerHTML=`<span class="category-tag">${escapeHtml(debate.category)}</span><h2 id="detailTitle">${escapeHtml(debate.title)}</h2><div class="card-author">Started by ${escapeHtml(debate.author)}</div><p class="detail-description">${escapeHtml(debate.description)}</p><div class="detail-votes"><button data-vote="${debate.id}" data-choice="agree">↑ Agree · ${debate.agree_count}</button><button data-vote="${debate.id}" data-choice="disagree">↓ Disagree · ${debate.disagree_count}</button></div><h3>Discussion (${comments.length})</h3><div class="comment-list">${comments.length?comments.map(c=>`<div class="comment ${c.parent_id?'reply':''}"><b>${escapeHtml(c.author)}</b><small>${new Date(c.created_at.replace(' ','T')+'Z').toLocaleString()}</small><p>${escapeHtml(c.body)}</p>${!c.parent_id?`<button class="reply-btn" data-reply="${c.id}">Reply</button>`:''}</div>`).join(''):'<p class="page-subtitle">No comments yet. Add the first thoughtful response.</p>'}</div><form class="comment-form" id="commentForm"><input id="commentInput" maxlength="1000" placeholder="${state.replyTo?'Write a reply...':'Add your perspective...'}" required><button>Post</button></form>`;
  $('#detailBackdrop').classList.remove('hidden');
}
async function vote(id,choice) {
  if(!state.user){openAuth('login');toast('Log in to cast your vote.');return;}
  try{await api(`/api/debates/${id}/vote`,{method:'POST',body:JSON.stringify({choice})});await refresh();if(!$('#detailBackdrop').classList.contains('hidden'))await showDetail(id);}catch(e){toast(e.message);}
}
async function refresh(){await Promise.all([loadDebates(),loadStats()]);}
function navigate(page) {
  state.page=page; $('#leaderboardSection').classList.toggle('hidden',page!=='leaderboard'); $('#debatesSection').classList.toggle('hidden',page==='leaderboard');
  $('#crumb').textContent=page==='leaderboard'?'Leaderboard':page==='explore'?'Explore debates':'Overview';
  $('#pageTitle').innerHTML=page==='leaderboard'?'Community <em>leaderboard.</em>':page==='explore'?'Find your next <em>conversation.</em>':'Your voice. <em>Your viewpoint.</em>';
  $('#pageSubtitle').textContent=page==='leaderboard'?'Recognizing members who make the community stronger.':page==='explore'?'Search ideas, explore topics and join the discussion.':'A place for curious minds to challenge ideas and shape perspectives.';
  document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===page));
  if(page==='leaderboard')loadLeaderboard();
  $('#sidebar').classList.remove('open');
}
async function loadLeaderboard(){
  const data=await api('/api/leaderboard');
  $('#leaderboardList').innerHTML=data.users.length?data.users.map((u,i)=>`<div class="leader-row"><span class="rank">#${i+1}</span><span class="leader-avatar">${escapeHtml(initials(u.name))}</span><div><div class="leader-name">${escapeHtml(u.name)}</div><div class="leader-meta">${u.debates} debates · ${u.votes_received} votes received · ${u.comments} comments</div></div><span class="leader-score">${u.debates*3+u.votes_received+u.comments} pts</span></div>`).join(''):'<div class="empty-state">No community activity yet.</div>';
}
async function openProfile(id){
  try{const data=await api(`/api/users/${id}`);$('#detailContent').innerHTML=`<div class="leader-avatar">${escapeHtml(initials(data.user.name))}</div><h2 id="detailTitle">${escapeHtml(data.user.name)}</h2><p class="detail-description">${escapeHtml(data.user.bio||'A member of the Debate Hub community.')}</p><div class="eyebrow">DEBATES STARTED · ${data.debates.length}</div><div class="comment-list">${data.debates.map(d=>`<div class="comment"><b>${escapeHtml(d.title)}</b><p>${escapeHtml(d.category)} · ${d.vote_count} votes · ${d.comment_count} comments</p></div>`).join('')||'No debates started yet.'}</div>`;$('#detailBackdrop').classList.remove('hidden');}catch(e){toast(e.message);}
}
document.addEventListener('click',async e=>{
  const auth=e.target.closest('[data-auth]');if(auth){openAuth(auth.dataset.auth);return;}
  const nav=e.target.closest('[data-nav]');if(nav){e.preventDefault();navigate(nav.dataset.nav);return;}
  const cat=e.target.closest('[data-category]');if(cat&&cat.dataset.category){state.category=cat.dataset.category;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('selected',x.dataset.filter===state.category));navigate('explore');loadDebates();return;}
  const filter=e.target.closest('[data-filter]');if(filter){state.category=filter.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('selected',x===filter));loadDebates();return;}
  const v=e.target.closest('[data-vote]');if(v){vote(Number(v.dataset.vote),v.dataset.choice);return;}
  const detail=e.target.closest('[data-detail]');if(detail){showDetail(detail.dataset.detail);return;}
  const profile=e.target.closest('[data-profile]');if(profile){openProfile(profile.dataset.profile);return;}
  const reply=e.target.closest('[data-reply]');if(reply){state.replyTo=Number(reply.dataset.reply);$('#commentInput').placeholder='Write a reply...';$('#commentInput').focus();return;}
  if(e.target.id==='createTop'||e.target.id==='heroExplore'){if(!state.user){openAuth('login');toast('Log in to create a debate.');}else $('#createBackdrop').classList.remove('hidden');}
  if(e.target.id==='modalClose')closeModal('#modalBackdrop');
  if(e.target.id==='createClose')closeModal('#createBackdrop');
  if(e.target.id==='detailClose')closeModal('#detailBackdrop');
  if(e.target.id==='logoutButton'){await api('/api/logout',{method:'POST'});setUser(null);toast('You have logged out.');}
  if(e.target.id==='profileButton'&&state.user)openProfile(state.user.id);
});
$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal('#modalBackdrop');});
$('#createBackdrop').addEventListener('click',e=>{if(e.target.id==='createBackdrop')closeModal('#createBackdrop');});
$('#detailBackdrop').addEventListener('click',e=>{if(e.target.id==='detailBackdrop')closeModal('#detailBackdrop');});
$('#authForm').addEventListener('submit',async e=>{
  e.preventDefault();$('#authError').textContent='';
  const payload={email:$('#authEmail').value,password:$('#authPassword').value};
  if(state.authMode==='register')payload.name=$('#authName').value;
  try{const data=await api('/api/'+(state.authMode==='register'?'register':'login'),{method:'POST',body:JSON.stringify(payload)});setUser(data.user);closeModal('#modalBackdrop');toast(state.authMode==='register'?'Welcome to Debate Hub!':'Welcome back!');await refresh();}
  catch(err){$('#authError').textContent=err.message;}
});
$('#createForm').addEventListener('submit',async e=>{
  e.preventDefault();$('#createError').textContent='';
  try{await api('/api/debates',{method:'POST',body:JSON.stringify({title:$('#debateTitle').value,description:$('#debateDescription').value,category:$('#debateCategory').value})});closeModal('#createBackdrop');$('#createForm').reset();state.category='All';document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('selected',x.dataset.filter==='All'));await refresh();toast('Your debate is now live!');}
  catch(err){$('#createError').textContent=err.message;}
});
$('#detailBackdrop').addEventListener('submit',async e=>{
  if(e.target.id!=='commentForm')return;e.preventDefault();
  if(!state.user){closeModal('#detailBackdrop');openAuth('login');toast('Log in to comment.');return;}
  const body=$('#commentInput').value;
  try{await api(`/api/debates/${state.activeDebate.id}/comments`,{method:'POST',body:JSON.stringify({body,parentId:state.replyTo})});await refresh();await showDetail(state.activeDebate.id);toast('Comment added.');}
  catch(err){toast(err.message);}
});
let searchTimer;$('#searchInput').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(loadDebates,220);});
$('#sortSelect').addEventListener('change',loadDebates);
$('#topSearch').addEventListener('click',()=>$('#searchInput').focus());
$('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){['#modalBackdrop','#createBackdrop','#detailBackdrop'].forEach(closeModal);$('#sidebar').classList.remove('open');}});
(async()=>{try{const me=await api('/api/me');setUser(me.user);await refresh();}catch(e){toast('Unable to connect to the server.');}})();
