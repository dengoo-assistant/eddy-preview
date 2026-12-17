export function startContact({ setKick }: { setKick: (amount: number) => void }) {
  var clock=document.getElementById('clock');
  function tickClock(){
    try{
      var d=new Date().toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
      clock.textContent=d+' utc+2';
    }catch(e){ clock.textContent='utc+2'; }
  }
  tickClock(); setInterval(tickClock,1000);
  document.getElementById('yr').textContent=String(new Date().getFullYear());

  var form=document.getElementById('form'), fnote=document.getElementById('fnote');
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.field input, .field textarea').forEach(function(inp){
    inp.addEventListener('input',function(){ inp.parentElement.classList.toggle('filled',!!inp.value); });
  });
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    var n=document.querySelector<HTMLInputElement>('#f1').value.trim(), m=document.querySelector<HTMLInputElement>('#f2').value.trim(), b=document.querySelector<HTMLTextAreaElement>('#f3').value.trim();
    if(!n||!m||!b){ fnote.textContent='name, email and a line about the build'; return; }
    var brief='eddy / project brief\n\nname: '+n+'\nemail: '+m+'\n\n'+b;
    if(navigator.clipboard){ navigator.clipboard.writeText(brief).catch(function(){}); }
    fnote.textContent='brief ready, copied to your clipboard';
    setKick(1.3);
  });
}
