

export function startMarquee(getEnergy: () => number) {
  var tr=document.getElementById('tr1');
  var items=['eddy','products','platforms','infrastructure','cairo','software company','interface','applied systems'];
  var html=''; for(var k=0;k<3;k++){ items.forEach(function(w){ html+='<span>'+w+'<i></i></span>'; }); }
  tr.innerHTML=html;
  var mx=0, mlast=performance.now();
  function marquee(now: number){
    var dt=Math.min(.05,(now-mlast)/1000); mlast=now;
    mx-=dt*(38+getEnergy()*160);
    var w=tr.scrollWidth/3; if(w>0&&-mx>w) mx+=w;
    tr.style.transform='translateX('+mx+'px)';
    requestAnimationFrame(marquee);
  }
  requestAnimationFrame(marquee);
}
