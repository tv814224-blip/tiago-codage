const modal = document.getElementById("requestModal");
const openBtn = document.getElementById("openRequest");
const closeBtn = document.getElementById("closeRequest");
const loginBtn = document.getElementById("discordLogin");
const form = document.getElementById("requestForm");
const message = document.getElementById("formMessage");
const identity = document.getElementById("identity");
let sessionUser = null;

function openModal(){modal.classList.add("open");modal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden"}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.style.overflow=""}
openBtn.addEventListener("click",openModal);
closeBtn.addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
loginBtn.addEventListener("click",()=>location.href="/.netlify/functions/discord-login");

async function loadSession(){
  const params=new URLSearchParams(location.search);
  if(params.get("sent")==="1"){openModal();message.textContent="Votre demande a bien été transmise. Merci !";history.replaceState({}, "", "/");}
  if(params.get("error")){openModal();message.textContent="Connexion Discord impossible. Réessayez.";history.replaceState({}, "", "/");}
  try{
    const r=await fetch("/.netlify/functions/session");
    if(!r.ok)return;
    const data=await r.json();
    if(data.user){sessionUser=data.user;identity.textContent=`Connecté : ${data.user.username} · votre compte Discord est identifié.`;loginBtn.innerHTML=`CONNECTÉ : ${escapeHtml(data.user.username)} <span>✓</span>`;loginBtn.disabled=true;loginBtn.style.opacity=".7";}
  }catch{}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
form.addEventListener("submit",async e=>{
  e.preventDefault();message.textContent="";
  if(!sessionUser){message.textContent="Connectez-vous avec Discord avant d'envoyer votre demande.";return}
  const btn=form.querySelector("button[type=submit]");btn.disabled=true;btn.innerHTML="TRANSMISSION EN COURS…";
  const payload={title:form.title.value.trim(),description:form.description.value.trim(),firstName:form.firstName.value.trim()};
  try{
    const r=await fetch("/.netlify/functions/submit-request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data=await r.json();
    if(!r.ok)throw new Error(data.error||"Erreur lors de l'envoi.");
    form.reset();message.textContent="Demande envoyée avec succès. Vous recevrez une réponse sur Discord si nécessaire.";
  }catch(err){message.textContent=err.message||"Une erreur est survenue."}
  finally{btn.disabled=false;btn.innerHTML='ENVOYER MA DEMANDE <span>↗</span>'}
});
loadSession();
