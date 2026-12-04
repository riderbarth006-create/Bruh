const socket = io();
const $ = id => document.getElementById(id);
let questions = [];
let currentState = null;
function makeQuestion(data={}) {
  const n = questions.length;
  const q = {text:data.text||"", answers:data.answers||["","","",""], correct:Number.isInteger(data.correct)?data.correct:0};
  questions.push(q);
  const box=document.createElement("div"); box.className="qrow";
  box.innerHTML=`<strong>Question ${n+1}</strong><label>Question text</label><input class="qt" maxlength="220" placeholder="What happened in the video..."><div class="row">${[0,1,2,3].map(i=>`<div><label>Answer ${i+1}</label><input class="qa" maxlength="100" placeholder="Option ${i+1}"></div>`).join("")}</div><label>Correct answer</label><select class="qc">${[0,1,2,3].map(i=>`<option value="${i}">Answer ${i+1}</option>`).join("")}</select><button class="danger remove" type="button">Remove question</button>`;
  box.querySelector(".qt").value=q.text; box.querySelectorAll(".qa").forEach((x,i)=>x.value=q.answers[i]); box.querySelector(".qc").value=q.correct;
  box.querySelector(".remove").onclick=()=>{box.remove();renumber();};
  $("editor").appendChild(box); renumber();
}
function renumber(){[...$("editor").children].forEach((el,i)=>el.querySelector("strong").textContent=`Question ${i+1}`);}
function collect(){
  const arr=[...$("editor").children].map(el=>({text:el.querySelector(".qt").value.trim(),answers:[...el.querySelectorAll(".qa")].map(x=>x.value.trim()),correct:Number(el.querySelector(".qc").value),timeLimit:Number($("time").value)}));
  const bad=arr.findIndex(q=>!q.text||q.answers.some(a=>!a));
  if(!arr.length)return {error:"Add at least one question."};
  if(bad>=0)return {error:`Finish question ${bad+1}: add the question and all four answers.`};
  return {questions:arr};
}
$("add").onclick=()=>makeQuestion();
for(let i=0;i<5;i++)makeQuestion();
$("start").onclick=()=>{
 const data=collect(); if(data.error){$("setupMsg").textContent=data.error;return;}
 socket.emit("host:create",data,r=>{if(!r.ok){$("setupMsg").textContent=r.error;return;} $("setup").classList.add("hidden");$("game").classList.remove("hidden");$("pin").textContent=r.pin;});
};
$("reveal").onclick=()=>{window.BroddsterAudio?.play("reveal");socket.emit("host:reveal");};
$("next").onclick=()=>{window.BroddsterAudio?.play("lock");socket.emit("host:next");};
$("reset").onclick=()=>{if(confirm("Reset all scores and return everyone to the lobby?"))socket.emit("host:reset");};
$("newGame").onclick=()=>{if(confirm("Return to the editor? This does not create a new PIN until you start again.")){location.reload();}};
let previousHostStatus = null;
socket.on("state",s=>{
 if (window.BroddsterAudio && s.status !== previousHostStatus) { if(s.status==="question") BroddsterAudio.play("reveal"); if(s.status==="finished") BroddsterAudio.play("finish"); }
 previousHostStatus=s.status;
 currentState=s; if(!s.exists)return;
 $("pin").textContent=s.pin; $("count").textContent=`${s.players.length} player${s.players.length===1?"":"s"}`;
 $("scores").innerHTML=s.scores.length?s.scores.map((p,i)=>`<div class="person"><span>${i+1}. ${escapeHtml(p.name)}</span><b>${p.score}</b></div>`).join(""):"<p class='muted'>No players yet.</p>";
 if(s.status==="lobby"){$("progress").textContent="LOBBY";$("qTitle").textContent="Waiting for players";$("qText").textContent="Get everyone connected!";$("hostAnswers").innerHTML="";$("hostInfo").textContent="When everyone has joined, start the first question.";$("next").textContent="Start first question";$("reveal").disabled=true;}
 else if(s.status==="question"){
  const q=s.question;$("progress").textContent=`QUESTION ${s.questionIndex+1} / ${s.total}`;$("qTitle").textContent=$("title").value;$("qText").textContent=q.text;
  $("hostAnswers").innerHTML=q.answers.map((a,i)=>`<div class="answer" style="padding:15px">${String.fromCharCode(65+i)}. ${escapeHtml(a)}</div>`).join("");
  const answered=s.players.filter(p=>p.answered).length;$("hostInfo").textContent=`${answered} of ${s.players.length} players have answered.`;
  $("next").textContent=s.questionIndex===s.total-1?"Finish game":"Next question";$("reveal").disabled=false;
  if(s.revealed){$("hostAnswers").children[q.correct]?.classList.add("correct");$("hostInfo").textContent=`Correct answer: ${q.answers[q.correct]}`;$("reveal").disabled=true;}
 } else {$("progress").textContent="FINISHED";$("qTitle").textContent="That's a wrap!";$("qText").textContent="Final leaderboard";$("hostAnswers").innerHTML="";$("hostInfo").textContent="The game is complete.";$("next").disabled=true;$("reveal").disabled=true;}
});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
