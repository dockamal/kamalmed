const KEY = 'kamalMedDataV2';
const SESSION = 'kamalMedSessionV2';
const app = document.getElementById('app');
const topbar = document.getElementById('topbar');
const roleText = document.getElementById('roleText');

const starter = {
  topics: [
    {
      id: uid(), title: 'Management Basics', description: 'Sample topic. Teacher can edit or delete it.',
      questions: [
        { id: uid(), text: 'Which function comes first in the management process?', options: ['Planning','Staffing','Controlling','Directing'], correct: 0, explanation: 'Planning comes first because it defines goals and methods before action.' },
        { id: uid(), text: 'Which option is a leadership behavior?', options: ['Only paperwork','Motivating the team','Ignoring feedback','Avoiding decisions'], correct: 1, explanation: 'Leadership focuses on influence, motivation, communication, and direction.' }
      ]
    }
  ],
  students: [],
  results: []
};

function uid(){ return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
function load(){ const raw = localStorage.getItem(KEY); if(!raw){ save(starter); return structuredClone(starter); } try{return JSON.parse(raw)}catch(e){save(starter);return structuredClone(starter)} }
function save(data){ localStorage.setItem(KEY, JSON.stringify(data)); }
function session(){ try{return JSON.parse(localStorage.getItem(SESSION)||'null')}catch(e){return null} }
function setSession(s){ localStorage.setItem(SESSION, JSON.stringify(s)); }
function clearSession(){ localStorage.removeItem(SESSION); }
function esc(s=''){ return String(s).replace(/[&<>'"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[c])); }
function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.remove('hidden'); setTimeout(()=>t.classList.add('hidden'),2300); }
function pct(a,b){ return b?Math.round((a/b)*100):0; }

function boot(){
  const s = session();
  if(!s) return renderLogin();
  if(s.role === 'teacher') return renderTeacher();
  return renderStudent(s.username);
}

function showTop(role){
  topbar.classList.remove('hidden');
  roleText.textContent = role === 'teacher' ? 'Teacher Dashboard' : 'Student Area';
}
function hideTop(){ topbar.classList.add('hidden'); }

function renderLogin(){
  hideTop();
  app.innerHTML = document.getElementById('loginTpl').innerHTML;
  document.getElementById('loginForm').addEventListener('submit', e=>{
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    if(!username || !password) return;
    if(username.toLowerCase()==='kamal' && password==='kamal'){
      setSession({role:'teacher', username:'kamal'}); renderTeacher(); return;
    }
    const data = load();
    let st = data.students.find(x=>x.username.toLowerCase()===username.toLowerCase());
    if(!st){
      st = {id:uid(), username, password, status:'pending', createdAt:new Date().toISOString()};
      data.students.push(st); save(data);
      setSession({role:'student', username}); renderStudent(username); return;
    }
    if(st.password !== password){ toast('Wrong password for this student account'); return; }
    setSession({role:'student', username}); renderStudent(username);
  });
}

function renderTeacher(tab='dashboard'){
  showTop('teacher');
  app.innerHTML = document.getElementById('teacherTpl').innerHTML;
  document.querySelectorAll('.tab').forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.tab===tab);
    btn.onclick = ()=> renderTeacher(btn.dataset.tab);
  });
  if(tab==='dashboard') teacherDashboard();
  if(tab==='topics') teacherTopics();
  if(tab==='students') teacherStudents();
  if(tab==='results') teacherResults();
}

function teacherDashboard(){
  const data=load();
  const pending=data.students.filter(s=>s.status==='pending').length;
  const approved=data.students.filter(s=>s.status==='approved').length;
  const qCount=data.topics.reduce((a,t)=>a+t.questions.length,0);
  document.getElementById('teacherContent').innerHTML = `
    <div class="section-title"><h2>Dashboard</h2><div class="actions"><button class="primary" id="goAdd">Add Topic</button></div></div>
    <div class="grid grid-3">
      <div class="card stat"><span>Topics</span><b>${data.topics.length}</b></div>
      <div class="card stat"><span>Total Questions</span><b>${qCount}</b></div>
      <div class="card stat"><span>Pending Students</span><b>${pending}</b></div>
      <div class="card stat"><span>Approved Students</span><b>${approved}</b></div>
      <div class="card stat"><span>Exam Attempts</span><b>${data.results.length}</b></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>How it works</h3><p class="muted">Students register with any username. They wait until you approve them from Students Approval. After approval they can open topics, answer MCQs, see correct/wrong feedback, explanations, and scores.</p></div>
  `;
  document.getElementById('goAdd').onclick=()=>renderTeacher('topics');
}

function teacherTopics(){
  const data=load();
  document.getElementById('teacherContent').innerHTML = `
    <div class="section-title"><h2>Topics & Questions</h2></div>
    <div class="grid grid-2">
      <div class="card">
        <h3 id="topicFormTitle">Add New Topic</h3>
        <form id="topicForm" class="form">
          <input type="hidden" id="topicId">
          <label>Topic title<input id="topicTitle" required placeholder="Example: Infection Control"></label>
          <label>Description<textarea id="topicDesc" placeholder="Short description for students"></textarea></label>
          <button class="primary" type="submit">Save Topic</button>
        </form>
      </div>
      <div class="card">
        <h3>Add MCQ Question</h3>
        <form id="qForm" class="form">
          <input type="hidden" id="qId">
          <label>Select Topic<select id="qTopic" required>${data.topics.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></label>
          <label>Question<textarea id="qText" required placeholder="Write the question"></textarea></label>
          <label>Option A<input id="opt0" required></label>
          <label>Option B<input id="opt1" required></label>
          <label>Option C<input id="opt2" required></label>
          <label>Option D<input id="opt3" required></label>
          <label>Correct Answer<select id="correct"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></label>
          <label>Explanation<textarea id="explanation" required placeholder="Why this answer is correct"></textarea></label>
          <button class="primary" type="submit">Save Question</button>
        </form>
      </div>
    </div>
    <div class="divider"></div>
    <div id="topicsList" class="grid"></div>
  `;
  document.getElementById('topicForm').onsubmit = e=>{
    e.preventDefault(); const d=load(); const id=document.getElementById('topicId').value;
    if(id){ const t=d.topics.find(x=>x.id===id); t.title=topicTitle.value.trim(); t.description=topicDesc.value.trim(); }
    else d.topics.push({id:uid(), title:topicTitle.value.trim(), description:topicDesc.value.trim(), questions:[]});
    save(d); toast('Topic saved'); teacherTopics();
  };
  document.getElementById('qForm').onsubmit = e=>{
    e.preventDefault(); const d=load(); const topic=d.topics.find(t=>t.id===qTopic.value); const id=qId.value;
    const obj={id:id||uid(), text:qText.value.trim(), options:[opt0.value.trim(),opt1.value.trim(),opt2.value.trim(),opt3.value.trim()], correct:Number(correct.value), explanation:explanation.value.trim()};
    if(id){
      d.topics.forEach(t=>{ t.questions = t.questions.filter(q=>q.id!==id); });
      topic.questions.push(obj);
    } else topic.questions.push(obj);
    save(d); toast('Question saved'); teacherTopics();
  };
  renderTopicList();
}

function renderTopicList(){
  const data=load(); const box=document.getElementById('topicsList');
  if(!data.topics.length){ box.innerHTML='<div class="empty">No topics yet. Add your first topic above.</div>'; return; }
  box.innerHTML = data.topics.map(t=>`
    <div class="card topic-card">
      <div class="section-title"><div><h3>${esc(t.title)}</h3><p class="muted">${esc(t.description||'No description')} • ${t.questions.length} questions</p></div>
        <div class="actions"><button class="ghost small" onclick="editTopic('${t.id}')">Edit</button><button class="danger-outline small" onclick="deleteTopic('${t.id}')">Delete</button></div>
      </div>
      ${t.questions.length? t.questions.map((q,i)=>`
        <div class="qbox">
          <div class="question-head"><b>Q${i+1}. ${esc(q.text)}</b><div class="actions"><button class="ghost small" onclick="editQuestion('${t.id}','${q.id}')">Edit</button><button class="danger-outline small" onclick="deleteQuestion('${t.id}','${q.id}')">Delete</button></div></div>
          <ol type="A">${q.options.map((o,idx)=>`<li>${esc(o)} ${idx===q.correct?'<span class="badge approved">Correct</span>':''}</li>`).join('')}</ol>
          <p class="muted"><b>Explanation:</b> ${esc(q.explanation)}</p>
        </div>`).join('') : '<div class="empty">No questions in this topic yet.</div>'}
    </div>
  `).join('');
}
window.editTopic = id => { const t=load().topics.find(x=>x.id===id); topicId.value=t.id; topicTitle.value=t.title; topicDesc.value=t.description||''; topicFormTitle.textContent='Edit Topic'; window.scrollTo({top:0,behavior:'smooth'}); };
window.deleteTopic = id => { if(!confirm('Delete this topic and all its questions?')) return; const d=load(); d.topics=d.topics.filter(t=>t.id!==id); save(d); teacherTopics(); };
window.editQuestion = (tid,qid) => { const d=load(); const t=d.topics.find(x=>x.id===tid); const q=t.questions.find(x=>x.id===qid); qId.value=q.id; qTopic.value=tid; qText.value=q.text; q.options.forEach((o,i)=>document.getElementById('opt'+i).value=o); correct.value=q.correct; explanation.value=q.explanation; window.scrollTo({top:0,behavior:'smooth'}); };
window.deleteQuestion = (tid,qid) => { if(!confirm('Delete this question?')) return; const d=load(); const t=d.topics.find(x=>x.id===tid); t.questions=t.questions.filter(q=>q.id!==qid); save(d); teacherTopics(); };

function teacherStudents(){
  const data=load();
  const rows = data.students.map(s=>`<tr><td><b>${esc(s.username)}</b></td><td><span class="badge ${s.status}">${s.status}</span></td><td>${new Date(s.createdAt).toLocaleString()}</td><td><div class="actions"><button class="ok small" onclick="setStudent('${s.id}','approved')">Approve</button><button class="warn small" onclick="setStudent('${s.id}','pending')">Pending</button><button class="danger-outline small" onclick="setStudent('${s.id}','rejected')">Reject</button><button class="danger small" onclick="deleteStudent('${s.id}')">Delete</button></div></td></tr>`).join('');
  document.getElementById('teacherContent').innerHTML = `<div class="section-title"><h2>Students Approval</h2></div>${rows?`<table class="table"><thead><tr><th>Student</th><th>Status</th><th>Registered</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">No students registered yet.</div>'}`;
}
window.setStudent=(id,status)=>{const d=load(); const s=d.students.find(x=>x.id===id); s.status=status; save(d); teacherStudents();};
window.deleteStudent=id=>{if(!confirm('Delete this student?'))return; const d=load(); d.students=d.students.filter(s=>s.id!==id); save(d); teacherStudents();};

function teacherResults(){
  const d=load();
  const rows=d.results.slice().reverse().map(r=>`<tr><td><b>${esc(r.username)}</b></td><td>${esc(r.topicTitle)}</td><td>${r.score}/${r.total}</td><td><b>${pct(r.score,r.total)}%</b></td><td>${new Date(r.date).toLocaleString()}</td></tr>`).join('');
  document.getElementById('teacherContent').innerHTML=`<div class="section-title"><h2>Results</h2><button class="danger-outline" id="clearResults">Clear Results</button></div>${rows?`<table class="table"><thead><tr><th>Student</th><th>Topic</th><th>Score</th><th>Percent</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">No attempts yet.</div>'}`;
  document.getElementById('clearResults').onclick=()=>{ if(confirm('Clear all results?')){const x=load(); x.results=[]; save(x); teacherResults();} };
}

function renderStudent(username){
  showTop('student');
  const d=load(); const st=d.students.find(s=>s.username.toLowerCase()===username.toLowerCase());
  app.innerHTML = document.getElementById('studentTpl').innerHTML;
  if(!st){ clearSession(); return renderLogin(); }
  if(st.status!=='approved'){
    document.getElementById('studentContent').innerHTML = `<div class="card" style="text-align:center;margin-top:30px"><h2>${st.status==='rejected'?'Your account was rejected':'Waiting for teacher approval'}</h2><p class="muted">Username: <b>${esc(username)}</b></p><p class="hint">Ask Dr. Kamal to approve your account from the teacher dashboard.</p></div>`; return;
  }
  const results=d.results.filter(r=>r.username.toLowerCase()===username.toLowerCase());
  document.getElementById('studentContent').innerHTML = `
    <div class="section-title"><h2>Welcome, ${esc(username)}</h2></div>
    <div class="grid grid-3">${d.topics.map(t=>{ const best=results.filter(r=>r.topicId===t.id).sort((a,b)=>pct(b.score,b.total)-pct(a.score,a.total))[0]; return `<div class="card topic-card"><h3>${esc(t.title)}</h3><p class="muted">${esc(t.description||'')}<br>${t.questions.length} questions</p>${best?`<span class="badge approved">Best score: ${pct(best.score,best.total)}%</span>`:''}<button class="primary" onclick="startTopic('${t.id}')" ${t.questions.length?'':'disabled'}>Start Topic</button></div>`}).join('') || '<div class="empty">No topics available yet.</div>'}</div>
    <div class="divider"></div>
    <h2>Your History</h2>
    ${results.length?`<table class="table"><thead><tr><th>Topic</th><th>Score</th><th>Percent</th><th>Date</th></tr></thead><tbody>${results.slice().reverse().map(r=>`<tr><td>${esc(r.topicTitle)}</td><td>${r.score}/${r.total}</td><td><b>${pct(r.score,r.total)}%</b></td><td>${new Date(r.date).toLocaleString()}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No solved topics yet.</div>'}
  `;
}

window.startTopic = topicId => {
  const s=session(); const d=load(); const t=d.topics.find(x=>x.id===topicId); if(!t) return;
  const state={topicId, index:0, answers:{}, finished:false};
  localStorage.setItem('attempt_'+s.username+'_'+topicId, JSON.stringify(state));
  renderQuestion(s.username, topicId);
};

function getAttempt(username, topicId){ return JSON.parse(localStorage.getItem('attempt_'+username+'_'+topicId)||'null'); }
function saveAttempt(username, topicId, state){ localStorage.setItem('attempt_'+username+'_'+topicId, JSON.stringify(state)); }
function clearAttempt(username, topicId){ localStorage.removeItem('attempt_'+username+'_'+topicId); }

function renderQuestion(username, topicId){
  const d=load(); const t=d.topics.find(x=>x.id===topicId); let st=getAttempt(username,topicId); if(!st) st={topicId,index:0,answers:{},finished:false};
  const q=t.questions[st.index]; const answered=st.answers[q.id]; const progress=pct(st.index,t.questions.length);
  document.getElementById('studentContent').innerHTML = `
    <button class="ghost" onclick="renderStudent('${esc(username)}')">← Back to topics</button>
    <div class="card" style="margin-top:16px">
      <div class="section-title"><div><h2>${esc(t.title)}</h2><p class="muted">Question ${st.index+1} of ${t.questions.length}</p></div><b>${st.index+1}/${t.questions.length}</b></div>
      <div class="progress"><span style="width:${progress}%"></span></div>
      <div class="qbox">
        <h3>${esc(q.text)}</h3>
        <form id="answerForm">
          ${q.options.map((o,i)=>`<label class="option"><input type="radio" name="ans" value="${i}" ${answered&&answered.selected===i?'checked':''} ${answered?'disabled':''}> ${String.fromCharCode(65+i)}. ${esc(o)}</label>`).join('')}
          ${answered? feedbackHtml(q, answered.selected) : '<button class="primary" type="submit">Submit</button>'}
        </form>
      </div>
      <div class="actions" style="margin-top:16px;justify-content:space-between">
        <button class="ghost" ${st.index===0?'disabled':''} id="prevBtn">Previous</button>
        ${st.index<t.questions.length-1?'<button class="primary" id="nextBtn">Next</button>':'<button class="ok" id="finishBtn">Finish & Save Result</button>'}
      </div>
    </div>
  `;
  document.getElementById('answerForm').onsubmit=e=>{ e.preventDefault(); const val=document.querySelector('input[name="ans"]:checked'); if(!val){toast('Choose an answer first');return;} st.answers[q.id]={selected:Number(val.value), correct:q.correct}; saveAttempt(username,topicId,st); renderQuestion(username,topicId); };
  document.getElementById('prevBtn').onclick=()=>{st.index=Math.max(0,st.index-1);saveAttempt(username,topicId,st);renderQuestion(username,topicId)};
  const next=document.getElementById('nextBtn'); if(next) next.onclick=()=>{st.index=Math.min(t.questions.length-1,st.index+1);saveAttempt(username,topicId,st);renderQuestion(username,topicId)};
  const fin=document.getElementById('finishBtn'); if(fin) fin.onclick=()=>finishTopic(username,topicId);
}
function feedbackHtml(q, selected){ const ok=selected===q.correct; return `<div class="feedback ${ok?'correct':'wrong'}">${ok?'✅ Correct':'❌ Wrong'}<br>${ok?'':'Correct answer: '+String.fromCharCode(65+q.correct)+'. '+esc(q.options[q.correct])+'<br>'}<span>Explanation: ${esc(q.explanation)}</span></div>`; }
function finishTopic(username, topicId){
  const d=load(); const t=d.topics.find(x=>x.id===topicId); const st=getAttempt(username,topicId); const total=t.questions.length; const answered=Object.keys(st.answers).length;
  if(answered<total && !confirm(`You answered ${answered}/${total}. Finish anyway?`)) return;
  let score=0; t.questions.forEach(q=>{ if(st.answers[q.id] && st.answers[q.id].selected===q.correct) score++; });
  d.results.push({id:uid(), username, topicId, topicTitle:t.title, score, total, date:new Date().toISOString()}); save(d); clearAttempt(username,topicId);
  document.getElementById('studentContent').innerHTML=`<div class="card" style="text-align:center;margin-top:30px"><h2>Result Saved</h2><p style="font-size:42px;margin:10px 0"><b>${score}/${total}</b></p><p class="muted">Your score: ${pct(score,total)}%</p><button class="primary" onclick="renderStudent('${esc(username)}')">Back to Topics</button></div>`;
}

logoutBtn.onclick=()=>{ clearSession(); renderLogin(); };
resetBtn.onclick=()=>{ if(confirm('Reset all Kamal Med data on this browser?')){ localStorage.removeItem(KEY); Object.keys(localStorage).filter(k=>k.startsWith('attempt_')).forEach(k=>localStorage.removeItem(k)); clearSession(); boot(); } };
exportBtn.onclick=()=>{ const blob=new Blob([JSON.stringify(load(),null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='kamal-med-data.json'; a.click(); URL.revokeObjectURL(a.href); };
importFile.onchange=e=>{ const f=e.target.files[0]; if(!f)return; const r=new FileReader(); r.onload=()=>{ try{ const data=JSON.parse(r.result); if(!data.topics||!data.students||!data.results) throw Error(); save(data); toast('Data imported'); boot(); }catch(err){toast('Invalid data file')} }; r.readAsText(f); };

boot();
