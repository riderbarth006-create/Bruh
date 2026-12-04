const socket=io(); const $=id=>document.getElementById(id); let joined=false,answered=false,lastCorrect=null,previousStatus=null,previousQuestion=-1; 
function reaction(file,text){const box=$("reaction");if(!box)return; $("reactionImg").src="/assets/"+file; $("reactionText").textContent=text;box.classList.remove("hidden");}
function clearReaction(){ $("reaction")?.classList.add("hidden"); }
$("join").onclick=()=>{
 const pin=$("pinInput").value.trim(),name=$("nameInput").value.trim();
 if(!/^\d{6}$/.test(pin)){$("joinMsg").textContent="Enter the six-digit PIN.";return;}
 socket.emit("player:join",{pin,name},r=>{if(!r.ok){$("joinMsg").textContent=r.error;return;}joined=true;window.BroddsterAudio?.play("join");$("joinCard").classList.add("hidden");$("playCard").classList.remove("hidden");$("feedback").textContent="You're in! Wait for the host.";});
};
socket.on("state",s=>{
 if(!joined||!s.exists)return;
 $("playerScores").innerHTML=s.scores.map((p,i)=>`<div class="person"><span>${i+1}. ${esc(p.name)}</span><b>${p.score}</b></div>`).join("");
 const me=s.players.find(p=>p.id===socket.id) || s.players.find(p=>p.socketId===socket.id);
 // Score is also reflected by the player's own leaderboard row.
 const mine=s.scores.find(p=>p.name===$("nameInput").value.trim()); $("playerScore").textContent=`${mine?mine.score:0} points`;
 if(s.status==="lobby"){reaction("broddster-face.webp","Getting the chaos ready…");$("round").textContent="Waiting room";$("question").textContent="You're in!";$("choices").innerHTML="";$("feedback").textContent="The host will start soon.";}
 if(s.status==="question"){
  const q=s.question;$("round").textContent=`Question ${s.questionIndex+1} of ${s.total}`;$("question").textContent=q.text;
  const player=s.players.find(p=>p.name===$("nameInput").value.trim()); answered=!!player?.answered;
  $("choices").innerHTML=q.answers.map((a,i)=>`<button class="answer" data-choice="${i}" ${answered?"disabled":""}>${String.fromCharCode(65+i)}. ${esc(a)}</button>`).join("");
  [...$("choices").querySelectorAll("button")].forEach(b=>b.onclick=()=>{
   socket.emit("player:answer",{choice:Number(b.dataset.choice)},r=>{if(r.ok){answered=true;window.BroddsterAudio?.play("lock");reaction("locked-in.webp","LOCKED IN. Waiting for the reveal.");$("feedback").textContent="Answer locked in!";[...$("choices").children].forEach(x=>x.disabled=true);}else $("feedback").textContent=r.error;});
  });
  $("feedback").textContent=answered?"Answer submitted — wait for the reveal.":"Choose your answer before time runs out.";
  if(s.revealed){
   [...$("choices").children].forEach((b,i)=>{b.disabled=true;if(i===q.correct)b.classList.add("correct");});
   const player=s.players.find(p=>p.name===$("nameInput").value.trim());
   if(player && player.answer===q.correct){reaction("laying.webp","YOU GOT IT. ABSOLUTE LEGEND.");window.BroddsterAudio?.play("correct");}
   else {reaction("nooo.webp","NOOOOO. YOU FAILED.");window.BroddsterAudio?.play("wrong");}
   $("feedback").textContent=`Correct answer: ${q.answers[q.correct]}`;
 }
 }
 if(s.status==="finished"){reaction("laying.webp","THE GAME IS OVER!");$("round").textContent="Final results";$("question").textContent="Game over!";$("choices").innerHTML="";$("feedback").textContent="Thanks for playing Broddster Trivia!";}
});
socket.on("reveal",r=>{lastCorrect=r.correct;});
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
