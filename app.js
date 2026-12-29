const STORAGE_KEY = "debateHubData_v1";
const seedDebates = [
 {id:1,title:"Is Artificial Intelligence making students more productive?",category:"Technology",description:"AI tools can explain difficult concepts and save time, but do they reduce independent thinking? Share your view.",author:"Team DebateHub",createdAt:Date.now()-3600000,agree:12,disagree:5,arguments:[{author:"Riya",side:"Agree",text:"AI can act like a personal tutor when students use it to understand concepts."},{author:"Arjun",side:"Disagree",text:"Depending on AI for every answer can weaken problem-solving skills."}]},
 {id:2,title:"Should college attendance be made flexible?",category:"Education",description:"Should students have more freedom to manage attendance, or is regular classroom participation essential?",author:"Campus Voice",createdAt:Date.now()-7200000,agree:8,disagree:9,arguments:[]},
 {id:3,title:"Can social media create meaningful social change?",category:"Society",description:"Online campaigns spread awareness quickly. But can likes and shares lead to real-world action?",author:"Open Forum",createdAt:Date.now()-86400000,agree:15,disagree:4,arguments:[]},
 {id:4,title:"Is a completely renewable energy future achievable?",category:"Environment",description:"Discuss the opportunities and challenges of shifting towards solar, wind and other clean energy sources.",author:"Green Minds",createdAt:Date.now()-172800000,agree:11,disagree:3,arguments:[]},
 {id:5,title:"Are streaming platforms better than cinema theatres?",category:"Entertainment",description:"Streaming is convenient, while theatres offer a shared big-screen experience. Which future do you prefer?",author:"ScreenTalk",createdAt:Date.now()-259200000,agree:6,disagree:7,arguments:[]},
 {id:6,title:"Should coding be taught from primary school?",category:"Education",description:"Would early coding education prepare children for the future, or add unnecessary pressure?",author:"Future Coders",createdAt:Date.now()-345600000,agree:10,disagree:2,arguments:[]}
];
let debates = loadDebates();
let activeDebateId = null;
function loadDebates(){try{const saved=localStorage.getItem(STORAGE_KEY);return saved?JSON.parse(saved):seedDebates;}catch{return seedDebates;}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(debates));}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function relativeDate(ts){const days=Math.floor((Date.now()-ts)/86400000);if(days<=0)return "Today";if(days===1)return "1 day ago";return `${days} days ago`;}
function render(){
 const query=document.getElementById("searchInput").value.toLowerCase().trim();
 const category=document.getElementById("categoryFilter").value;
 const sort=document.getElementById("sortFilter").value;
 let shown=debates.filter(d=>(category==="All"||d.category===category)&&(`${d.title} ${d.description} ${d.category}`).toLowerCase().includes(query));
 shown.sort((a,b)=>sort==="popular"?(b.agree+b.disagree)-(a.agree+a.disagree):b.createdAt-a.createdAt);
 document.getElementById("debateGrid").innerHTML=shown.map(d=>`
  <article class="debate-card">
   <div class="card-top"><span class="tag">${escapeHTML(d.category)}</span><span class="card-date">${relativeDate(d.createdAt)}</span></div>
   <h3>${escapeHTML(d.title)}</h3><p class="card-description">${escapeHTML(d.description)}</p>
   <div class="card-bottom"><span class="author">By ${escapeHTML(d.author)}</span><span class="card-stats">▲ ${d.agree} &nbsp; ▼ ${d.disagree}</span></div>
   <button class="open-debate" data-open="${d.id}">View discussion → (${d.arguments.length} arguments)</button>
  </article>`).join("");
 document.getElementById("emptyState").classList.toggle("hidden",shown.length!==0);
 document.getElementById("statDebates").textContent=debates.length;
 document.getElementById("statArguments").textContent=debates.reduce((n,d)=>n+d.arguments.length,0);
}
function openDebate(id){
 activeDebateId=id;const d=debates.find(x=>x.id===id);if(!d)return;
 const dialog=document.getElementById("debateDialog");
 document.getElementById("dialogContent").innerHTML=`
  <span class="tag">${escapeHTML(d.category)}</span><h2 class="dialog-title">${escapeHTML(d.title)}</h2>
  <p class="dialog-description">${escapeHTML(d.description)}</p><p class="author">Started by ${escapeHTML(d.author)} · ${relativeDate(d.createdAt)}</p>
  <div class="vote-row"><button class="vote-btn" data-vote="agree">▲ Agree (${d.agree})</button><button class="vote-btn" data-vote="disagree">▼ Disagree (${d.disagree})</button></div>
  <h3>Share your argument</h3>
  <form id="argumentForm" class="argument-form"><input id="argumentAuthor" maxlength="35" placeholder="Your name" value="Anonymous"><select id="argumentSide"><option>Agree</option><option>Disagree</option></select><textarea id="argumentText" rows="3" maxlength="500" required placeholder="Explain your point respectfully..."></textarea><button class="btn primary" type="submit">Post argument</button></form>
  <h3>Community arguments (${d.arguments.length})</h3>
  <div class="argument-list">${d.arguments.length?d.arguments.map(a=>`<div class="argument"><strong>${escapeHTML(a.author)} <span class="argument-side">${escapeHTML(a.side)}</span></strong><p>${escapeHTML(a.text)}</p></div>`).join(""):'<p class="muted">No arguments yet. Be the first to share a point of view.</p>'}</div>`;
 dialog.showModal();
}
document.getElementById("debateGrid").addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(b)openDebate(Number(b.dataset.open));});
document.getElementById("dialogContent").addEventListener("click",e=>{
 const b=e.target.closest("[data-vote]");if(!b)return;
 const d=debates.find(x=>x.id===activeDebateId);if(!d)return;
 if(b.dataset.vote==="agree")d.agree++;else d.disagree++;save();openDebate(activeDebateId);render();
});
document.getElementById("dialogContent").addEventListener("submit",e=>{
 if(e.target.id!=="argumentForm")return;e.preventDefault();
 const d=debates.find(x=>x.id===activeDebateId);if(!d)return;
 const text=document.getElementById("argumentText").value.trim();if(!text)return;
 d.arguments.push({author:document.getElementById("argumentAuthor").value.trim()||"Anonymous",side:document.getElementById("argumentSide").value,text});
 save();openDebate(activeDebateId);render();
});
document.getElementById("debateForm").addEventListener("submit",e=>{
 e.preventDefault();
 const title=document.getElementById("titleInput").value.trim(),description=document.getElementById("descriptionInput").value.trim();
 if(!title||!description)return;
 debates.unshift({id:Date.now(),title,category:document.getElementById("newCategory").value,description,author:document.getElementById("authorInput").value.trim()||"Anonymous",createdAt:Date.now(),agree:0,disagree:0,arguments:[]});
 save();e.target.reset();document.getElementById("authorInput").value="Anonymous";document.getElementById("formMessage").textContent="Your debate has been published!";
 document.getElementById("categoryFilter").value="All";document.getElementById("searchInput").value="";document.getElementById("sortFilter").value="recent";render();
 document.getElementById("explore").scrollIntoView({behavior:"smooth"});
});
["searchInput","categoryFilter","sortFilter"].forEach(id=>document.getElementById(id).addEventListener("input",render));
document.getElementById("closeDialog").addEventListener("click",()=>document.getElementById("debateDialog").close());
document.getElementById("debateDialog").addEventListener("click",e=>{if(e.target===e.currentTarget)e.currentTarget.close();});
render();
