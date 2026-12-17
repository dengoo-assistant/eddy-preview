

export function startLanguageSwitch() {
  var LK='eddy-lang', pref=null;
  document.querySelectorAll('.lang a').forEach(function(a){
    a.addEventListener('click',function(){ try{ localStorage.setItem(LK,a.getAttribute('data-lang')); }catch(e){} });
  });
  try{ pref=localStorage.getItem(LK); }catch(e){}
  if(pref && pref!==document.documentElement.getAttribute('lang') && !/[?&]stay=1/.test(location.search)){
    var here=location.pathname.replace(/ar\/?$/,'');
    if(pref==='ar'){ location.replace(here+'ar/'+location.search); }
    else if(/\/ar\/$/.test(location.pathname)){ location.replace(here+location.search); }
  }
}

const sectionCopy = {
  en: {
    intro: '00 / intro',
    labels: ['studio', 'capabilities', 'work', 'process', 'stack', 'why', 'contact', 'note'],
  },
  ar: {
    intro: '00 / المقدمة',
    labels: ['الاستوديو', 'القدرات', 'الأعمال', 'طريقة العمل', 'الأدوات', 'لماذا eddy', 'التواصل', 'ملاحظة'],
  },
};

export function getSectionCopy() {
  return document.documentElement.lang === 'ar' ? sectionCopy.ar : sectionCopy.en;
}
