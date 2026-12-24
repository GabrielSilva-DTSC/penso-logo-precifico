"use strict";
const $=s=>document.querySelector(s);
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>(Number.isFinite(n)?n:0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const decimal=n=>(Number.isFinite(n)?n:0).toLocaleString("pt-BR",{maximumFractionDigits:2});
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const now=()=>new Date().toISOString();
const date=s=>new Date(s).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}).replace(".","");
const calendarISO=(value=new Date())=>{const parts=new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-")};
const projectDateOf=p=>p.projectDate||calendarISO(p.created);
const formatCalendar=value=>String(value||"").match(/^\d{4}-\d{2}-\d{2}$/)?value.split("-").reverse().join("/"):"—";
const time=s=>new Date(s).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
const safeLoad=(k,v)=>{try{return JSON.parse(localStorage.getItem(k))??v}catch{return v}};
const safeSave=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{toast("Não foi possível salvar neste navegador.")}};
const stages=[
 ["Alinhamento estratégico",4],["Estruturação da pesquisa",14],["Aplicação do pré-teste",15],["Aplicação da pesquisa",28],["Análise e tratamento dos dados",34],["Relatório final",5]
].map(([name,days])=>({name,days,extra:0,visits:0,commercial:0,km:0,materials:0}));
const sizes={"MEI":1,"EI":1,"ME":1.05,"EPP":1.08,"EIRELI":1.12,"LTDA":1.15,"SLU":1.25,"S.A.":1.33};
const defaultModel={id:"pm-v1",name:"Pesquisa de mercado",description:"Pesquisa quantitativa ou qualitativa, da definição dos objetivos à entrega do relatório final.",version:1,updated:"2026-12-23T10:00:00-03:00",stages:clone(stages),consultants:2,workingDays:16,hoursDay:4,minimumSalary:1621,salaryFraction:50,gas:0.88,markupProfit:7,tax:12,social:3,discount:0,size:"LTDA",sizeFactor:1.15,orientMode:"auto",orientValue:800,orienter:"",questionnaires:0,questionnairePrice:0,installments:7,expenses:[{label:"Materiais para aplicação",qty:0,unit:35},{label:"Terceirização",qty:0,unit:0}]};
function calc(d){
 const n=v=>Math.max(0,Number(v)||0),days=d.stages.reduce((a,s)=>a+n(s.days),0),hours=d.stages.reduce((a,s)=>a+n(s.days)*n(d.hoursDay)+n(s.extra),0),months=days/Math.max(1,n(d.workingDays)),whole=Math.max(1,Math.ceil(months));
 const hourly=(n(d.minimumSalary)*n(d.salaryFraction)/100)/(Math.max(1,n(d.workingDays))*Math.max(1,n(d.hoursDay)));
 const staff=hours*hourly*n(d.consultants),transport=d.stages.reduce((a,s)=>a+(n(s.visits)+n(s.commercial))*n(s.km)*n(d.gas),0);
 const materials=d.stages.reduce((a,s)=>a+n(s.materials),0),other=d.expenses.reduce((a,e)=>a+n(e.qty)*n(e.unit),0),application=n(d.questionnaires)*n(d.questionnairePrice);
 const orientation=d.orientMode==="manual"?n(d.orientValue):whole<=9?100*(whole+1):n(d.orientValue);
 const cost=transport+materials+other+application+orientation,base=cost+staff,profit=Math.min(99,n(d.markupProfit))/100;
 const price=base*(1+n(d.tax)/100)/(1-profit)*n(d.sizeFactor),discount=price*Math.min(100,n(d.discount))/100,final=price-discount,fund=final*n(d.social)/100;
 return {days,hours,months,whole,hourly,staff,transport,materials,other,application,orientation,cost,base,price,discount,final,fund,margin:final?((final-base-fund)/final)*100:0,net:final-base-fund,portion:final/Math.max(1,n(d.installments)),monthsWarning:whole>9&&d.orientMode==="auto"};
}
function seed(){
 const base=clone(defaultModel), sample=clone(base);sample.orienter="Fabiana Gama"; sample.size="LTDA"; sample.sizeFactor=1.15;
 const history=[{id:"s3",name:"Cenário com desconto",created:"2026-12-23T15:10:00-03:00",data:{...clone(sample),discount:5}},{id:"s2",name:"Revisão de escopo",created:"2026-12-22T11:25:00-03:00",data:{...clone(sample),consultants:2,expenses:[{label:"Materiais para aplicação",qty:2,unit:35},{label:"Terceirização",qty:0,unit:0}]}},{id:"s1",name:"Cenário inicial",created:"2026-12-20T14:35:00-03:00",data:clone(sample)}];
 return {models:[base],projects:[{id:"ab-demo",name:"Pesquisa de mercado EJA Consultoria",client:"EJA Consultoria",serviceId:base.id,serviceName:base.name,modelVersion:1,status:"Em orçamento",created:"2026-12-20T14:30:00-03:00",data:sample,history}]}
}
let auth=safeLoad("eja-demo-session",null),state=null,view="institucional",menu=false,role="admin",onboarding=0,mode="login",editing=null,projectTab="simulacao",query="",modelQuery="",toastTimer,modalAction=null,tour=null,tourOriginalState=null,tourRAF=0;
function workspaceKey(){return "eja-precificacao-workspace-v3:"+auth.cnpj}
function getState(){state=safeLoad(workspaceKey(),null)||seed();const demo=state.projects.find(p=>p.id==="ab-demo"&&p.name==="Pesquisa de mercado ABRA"&&p.client==="ABRA");if(demo){demo.name="Pesquisa de mercado EJA Consultoria";demo.client="EJA Consultoria"}}
function persist(){if(!tour)safeSave(workspaceKey(),state)}
function tourKey(){return "eja-onboarding-v2:"+auth.cnpj+":"+auth.email+":"+auth.role}
if(auth){getState();mode=safeLoad(tourKey(),false)?"app":"onboard"}
function admin(){return auth?.role==="admin"}
function toast(msg){let el=$("#toast");el.textContent=msg;el.style.display="block";clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display="none",3500)}
function roleLabel(){return admin()?"Administrador":"Consultor"}
const navigationArt={
 "nav-cave":'<path d="M3 20h18L20 9l-4-4H8L4 9 3 20Z"/><path d="M8 20v-5a4 4 0 0 1 8 0v5M7 10l1-2m8 0 1 2"/>',
 "nav-portfolio":'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12h7m4 0h7"/><rect x="10" y="11" width="4" height="3" rx=".5"/>',
 "nav-flow":'<path d="M6 2h8l4 4v16H6zM14 2v5h4"/><rect x="10" y="9" width="4" height="3" rx=".5"/><path d="M12 12v3m-4 0h8m-8 0v2m8-2v2"/><rect x="6.8" y="17" width="2.5" height="2.5" rx=".4"/><rect x="14.8" y="17" width="2.5" height="2.5" rx=".4"/>'
};
function icon(n){if(navigationArt[n])return `<span class="icon nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">${navigationArt[n]}</svg></span>`;return `<span class="icon" aria-hidden="true">${({home:"⌂",models:"▤",project:"▣",menu:"☰",calc:"◇",info:"ⓘ",plus:"+",search:"⌕",history:"◷",check:"✓",profile:"◉",help:"?",exit:"↪",edit:"✎",coin:"R$",back:"‹",user:"◉",close:"×",stage:"≡",copy:"▣"}[n]||"·")}</span>`}
const budgetTags=["Simulação","Orçamento fechado","Orçamento fechado com desconto","Projeto Colab"];
function budgetTag(value){return budgetTags.includes(value)?value:budgetTags[0]}
function budgetTagPill(value){const label=budgetTag(value), style=["simulation","closed","discount","colab"][budgetTags.indexOf(label)];return `<span class="budget-tag tag-${style}"><span class="tag-dot" aria-hidden="true"></span>${esc(label)}</span>`}
const isClosedTag=tag=>tag==="Orçamento fechado"||tag==="Orçamento fechado com desconto";
function closedBudget(p){return p.history.filter(s=>isClosedTag(s.tag)).sort((a,b)=>Date.parse(b.closedAt||b.created)-Date.parse(a.closedAt||a.created))[0]||null}
function projectStatus(p){return p.status==="Concluído"?"Concluído":closedBudget(p)?.tag||p.status}
function budgetTagOptions(current){return budgetTags.map(t=>`<option value="${esc(t)}" ${t===budgetTag(current)?"selected":""}>${esc(t)}</option>`).join("")}
const button=(label,action,cls="",data="",i="")=>`<button type="button" class="btn ${cls}" data-action="${action}" ${data}>${i?icon(i):""}${label}</button>`;
const field=(label,key,value,type="text",attrs="",scope="data")=>`<label class="field"><span>${esc(label)}</span><input type="${type}" data-${scope}="${key}" value="${esc(value)}" ${attrs}></label>`;
const select=(label,key,value,options,scope="data")=>`<label class="field"><span>${esc(label)}</span><select data-${scope}="${key}">${options.map(o=>{let [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(value)?"selected":""}>${esc(t)}</option>`}).join("")}</select></label>`;
function login(){
 $("#app").innerHTML=`<main id="main" class="login"><section class="login-brand"><img class="logo-white" src="/assets/logo-white.png" alt="EJA"><div class="login-copy"><div class="login-kicker"><span class="tiny-mark"></span> SISTEMA DE PRECIFICAÇÃO</div><h1 class="heading-1 brand-slogan">Diga adeus à sua dificuldade em precificar os serviços da sua EJ.</h1><p>A EJA Consultoria é a solução para os problemas da sua empresa. Bem-vindo ao projeto <strong>Penso Logo Precifico</strong>.</p><div class="login-steps"><div><span class="num">▤</span> Padronize os serviços da sua EJ</div><div><span class="num">◇</span> Simule cenários de precificação</div><div><span class="num">◷</span> Compare o histórico de cada projeto</div></div></div><p class="login-foot"><span class="tiny-mark"></span> Desenvolvido pela EJA Consultoria · UFPB</p></section><section class="login-form"><div class="login-form-inner"><div><span class="pill gray">Protótipo interativo</span><h2 class="heading-3" style="margin-top:16px">Acesse seu ambiente</h2><p class="muted">Entre com os dados da sua empresa júnior.</p></div><div class="role-switch" role="group" aria-label="Perfil de acesso"><button id="role-admin" class="${role==="admin"?"active":""}" data-action="role" data-role="admin">Administrador</button><button id="role-consultor" class="${role==="consultor"?"active":""}" data-action="role" data-role="consultor">Consultor</button></div><form id="login-form" class="stack"><label class="field"><span>CNPJ da empresa júnior</span><input id="cnpj" name="cnpj" inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00" autocomplete="off" required></label><label class="field"><span>Email institucional</span><input type="email" id="email" name="email" placeholder="nome@empresajunior.com.br" autocomplete="off" required></label><label class="field"><span>Senha de demonstração</span><input type="password" id="password" name="password" placeholder="Digite uma senha fictícia" autocomplete="off" minlength="4" required></label><div id="login-error" class="error" role="alert"></div><button type="submit" class="btn full">Entrar no sistema</button></form><div class="notice"><span class="icon">ⓘ</span><p>Este é um mockup. Não informe CNPJ, email ou senha reais. Acesse usando dados fictícios para testar os dois perfis.</p></div><button class="demo-link" data-action="demo">Preencher dados de demonstração</button></div></section></main>`;
}
const tourSteps=[
 {selector:'.hero',title:'Olá, eu sou o minerador!',body:'Vou te guiar pelas telas reais do sistema de precificação da EJA. Você vai explorar um ambiente de treino, sem alterar os projetos da sua EJ.',move:'next',label:'Começar visita'},
 {selector:'.navtab[data-view="modelos"]',title:'Comece pelo serviço',body:'Clique em Modelos de serviço. É aqui que sua EJ organiza as bases reutilizáveis de precificação.',move:'click',hint:'Clique em Modelos de serviço'},
 {selector:'#model-list [data-action="edit-model"]',title:'Abra um modelo padrão',body:'Selecione o modelo de pesquisa de mercado para ver sua estrutura de custos e os fatores de preço.',move:'click',hint:'Abra o modelo destacado'},
 {selector:'.editor-main .editor-section',title:'Defina os fatores do serviço',body:()=>admin()?'Como administrador, você pode configurar a equipe, etapas, despesas, margem e regras comerciais do modelo.':'Como consultor, você consulta os parâmetros definidos pela administração, sem alterar o modelo padrão.',move:'next',label:'Entendi'},
 {selector:'.navtab[data-view="projetos"]',title:'Agora, um projeto',body:'Cada projeto utiliza uma cópia do modelo selecionado. Assim, suas simulações não alteram a base padrão.',move:'click',hint:'Clique em Projetos'},
 {selector:'#project-list [data-action="open-project"]',title:'Abra o projeto de treino',body:'Vamos usar o projeto de demonstração da EJA Consultoria para experimentar uma simulação real dentro do sistema.',move:'click',hint:'Clique em Abrir projeto'},
 {selector:'[data-data="consultants"]',title:'Faça uma simulação',body:'Altere a quantidade de consultores no campo destacado. O orçamento responde imediatamente ao novo valor.',move:'input',label:'Ver resultado'},
 {selector:'.summary .main-price',title:'Veja o preço recalculado',body:'Este é o valor estimado com os fatores do seu cenário. Experimente diferentes parâmetros para entender os impactos no orçamento.',move:'next',label:'Continuar'},
 {selector:'.pagehead [data-action="save-simulation"]',title:'Salve o seu cenário',body:'Clique em Salvar cenário para guardar uma cópia dos parâmetros e do preço estimado. Neste treinamento, nada será salvo na sua base real.',move:'click',hint:'Clique em Salvar cenário'},
 {selector:'#save-simulation-form',title:'Dê um nome à simulação',body:'Preencha o nome, escolha uma etiqueta (simulação, fechado, fechado com desconto ou colab) e salve o cenário de treino.',move:'submit',hint:'Salve a simulação de treino'},
 {selector:'.tabs-inline [data-tab="historico"]',title:'Compare cenários',body:'Clique em Histórico e comparação para encontrar a simulação que você acabou de salvar, junto às anteriores.',move:'click',hint:'Abra o histórico'},
 {selector:'.compare-grid',title:'Você concluiu a visita!',body:'O histórico exibe as cinco simulações mais recentes. Vamos voltar à seção Sobre nós e aos seus dados reais do navegador.',move:'finish',label:'Concluir tutorial'}
];
function startTour(){
 if(!auth)return;
 if(tour)return;
 tourOriginalState=state;state=seed();tour={step:0,changed:false,newStep:true};mode="app";view="institucional";menu=false;editing=null;projectTab="simulacao";query="";modelQuery="";
 render();window.scrollTo(0,0);
}
function finishTour(){
 if(!tour)return;
 state=tourOriginalState;tourOriginalState=null;tour=null;clearTourLayer();safeSave(tourKey(),true);closeModal();mode="app";nav("institucional");toast("Tutorial encerrado. Seus dados foram preservados.");
}
function clearTourLayer(){const layer=$("#tour-layer");if(layer)layer.innerHTML="";document.body.classList.remove("tour-active")}
function advanceTour(){
 if(!tour)return;
 if(tour.step>=tourSteps.length-1){finishTour();return}
 tour.step++;tour.changed=false;tour.newStep=true;tour.originalValue=null;
 requestAnimationFrame(paintTour);
}
function paintTour(){
 if(!tour){clearTourLayer();return}
 const step=tourSteps[tour.step],target=document.querySelector(step.selector),layer=$("#tour-layer");if(!target)return;
 document.body.classList.add("tour-active");
 const fresh=tour.newStep;
 if(step.move==="input"&&tour.originalValue===null||step.move==="input"&&tour.originalValue===undefined)tour.originalValue=target.value;
 if(fresh){tour.newStep=false;target.scrollIntoView({block:step.move==="input"?"center":"nearest",inline:"nearest",behavior:"instant"});}
 const text=typeof step.body==="function"?step.body():step.body;
 layer.innerHTML=`<div class="tour-spot" aria-hidden="true"></div><section class="tour-guide" role="region" aria-label="Guia interativo do minerador"><div class="tour-progress" aria-label="Etapa ${tour.step+1} de ${tourSteps.length}"><span style="width:${(tour.step+1)/tourSteps.length*100}%"></span></div><div class="tour-guide-head"><div class="tour-avatar"><img src="/assets/mascote.png" alt="Mascote minerador"></div><div><span class="tour-kicker">GUIA DO MINERADOR</span><p class="tour-count">Etapa ${tour.step+1} de ${tourSteps.length} · Modo treino</p></div><button class="tour-skip" data-tour="skip" aria-label="Pular tutorial">×</button></div><div class="tour-copy"><h2>${step.title}</h2><p>${text}</p></div><div class="tour-actions">${step.move==="click"||step.move==="submit"?`<div class="tour-hint"><span class="tour-pulse"></span>${step.hint}</div>`:`<button class="btn tour-next" data-tour="next" ${step.move==="input"&&!tour.changed?"disabled":""}>${step.label||"Continuar"}</button>`}<button class="tour-exit" data-tour="skip">Pular tutorial</button></div></section>`;
 positionTour();
 if(fresh){requestAnimationFrame(()=>{if(!tour)return;const current=tourSteps[tour.step];const el=document.querySelector(current.selector);if(current.move==="click"||current.move==="input")el?.focus({preventScroll:true});else if(current.move!=="submit")document.querySelector(".tour-next")?.focus({preventScroll:true});})}
}
function positionTour(){
 if(!tour)return;
 const target=document.querySelector(tourSteps[tour.step].selector),spot=$(".tour-spot"),guide=$(".tour-guide");if(!target||!spot||!guide)return;
 const r=target.getBoundingClientRect(),pad=5,ww=window.innerWidth,wh=window.innerHeight;
 const x=Math.max(3,r.left-pad),y=Math.max(3,r.top-pad),x2=Math.min(ww-3,r.right+pad),y2=Math.min(wh-3,r.bottom+pad);
 if(y2<=y||x2<=x){spot.style.opacity="0";return}spot.style.opacity="1";Object.assign(spot.style,{left:x+"px",top:y+"px",width:(x2-x)+"px",height:(y2-y)+"px"});
 let gw=guide.offsetWidth,gh=guide.offsetHeight,margin=16,left=ww-gw-margin,top=wh-gh-margin;
 const intersects=(l,t)=>l<x2+12&&l+gw>x-12&&t<y2+12&&t+gh>y-12;
 if(intersects(left,top)&&ww>700){const candidates=[[margin,top],[left,Math.max(margin,y-gh-margin)],[Math.min(ww-gw-margin,x2+margin),Math.min(top,Math.max(margin,y))],[Math.max(margin,x-gw-margin),Math.min(top,Math.max(margin,y))],[left,margin]];const hit=candidates.find(([l,t])=>!intersects(l,t));if(hit)[left,top]=hit}
 if(ww<=700&&intersects(left,top)&&y>gh+margin*2)top=margin;
 Object.assign(guide.style,{left:Math.max(margin,left)+"px",top:Math.max(margin,top)+"px"});
}
function queueTourPosition(){if(!tour||tourRAF)return;tourRAF=requestAnimationFrame(()=>{tourRAF=0;positionTour()})}
window.addEventListener("scroll",queueTourPosition,{passive:true});window.addEventListener("resize",queueTourPosition);
document.addEventListener("click",e=>{
 if(!tour||e.target.closest("#splash"))return;
 const guideAction=e.target.closest("[data-tour]");
 if(guideAction){e.preventDefault();e.stopImmediatePropagation();if(guideAction.dataset.tour==="skip")finishTour();else if(!guideAction.disabled)advanceTour();return}
 const step=tourSteps[tour.step],target=document.querySelector(step.selector);
 if(step.move==="click"&&target?.contains(e.target)){advanceTour();return}
 if(step.move==="input"&&target?.contains(e.target))return;
 if(step.move==="submit"&&target?.contains(e.target)&&!e.target.closest('[data-action="close-modal"]'))return;
 if(e.target.closest("button,a,input,select,textarea,[data-action]")){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener("submit",e=>{if(!tour)return;const step=tourSteps[tour.step];if(step.move==="submit"&&e.target.matches(step.selector)){if(!String(new FormData(e.target).get("name")||"").trim())return;advanceTour();}else{e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener("input",e=>{if(!tour||tourSteps[tour.step].move!=="input"||!e.target.matches(tourSteps[tour.step].selector))return;tour.changed=e.target.checkValidity()&&e.target.value!==""&&e.target.value!==tour.originalValue;const btn=$(".tour-next");if(btn)btn.disabled=!tour.changed});
document.addEventListener("keydown",e=>{if(tour&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();finishTour()}},true);
function onboard(){startTour()}
const footer=()=>`<footer class="footer"><span>© 2026 EJA Consultoria · Protótipo de precificação</span><div class="row"><button data-action="privacy">Privacidade</button><button data-action="terms">Termos de uso</button></div></footer>`;
function shell(html){
 $("#app").innerHTML=`<header class="navbar"><div class="brand-group"><img src="/assets/logo-white.png" class="logo-white" alt="EJA"><span class="brand-line"></span><span class="brand-title">Sistema de<br><strong>precificação</strong></span></div><nav class="tabs" aria-label="Menu principal">${[["institucional","Sobre nós","nav-cave"],["modelos","Modelos de serviço","nav-portfolio"],["projetos","Projetos","nav-flow"]].map(([id,label,ic])=>`<button data-action="nav" data-view="${id}" class="navtab ${(view===id||(view==="editor"&&id==="modelos")||(view==="project"&&id==="projetos"))?"active":""}" ${view===id?'aria-current="page"':""}>${icon(ic)}${label}</button>`).join("")}</nav><div class="nav-end"><div class="account-caption"><div class="body-4">${roleLabel()}</div><div class="caption-5" style="color:#c7d1e5">Ambiente de demo</div></div><span class="avatar" title="${roleLabel()}">${admin()?"AD":"CO"}</span><div class="menu-wrap"><button class="menu-btn" data-action="menu" aria-label="Mais opções" aria-expanded="${menu}">☰</button>${menu?`<div class="menu"><button data-action="account">${icon("profile")} Minha conta</button>${admin()?'<button data-action="access">◉ &nbsp; Perfis e permissões</button>':""}<button data-action="tutorial">${icon("help")} Rever tutorial</button><button data-action="replay-opening">${icon("history")} Rever abertura</button><button data-action="mascot-motion" aria-pressed="${mascotMotionEnabled}">${icon("calc")} Animação do minerador: ${mascotMotionEnabled?"ligada":"desligada"}</button><button data-action="help">${icon("info")} Sobre o cálculo</button><div class="separator"></div><button data-action="logout">${icon("exit")} Sair da conta</button></div>`:""}</div></div></header><main id="main" class="container${view==="institucional"?" about-page"+(tour?" training":""):""}">${html}${footer()}</main>`;
}
function quickIcon(kind){
 const artwork={
  portfolio:'<rect x="5" y="12" width="38" height="28" rx="4"/><path d="M17 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M5 23h14m10 0h14"/><rect x="20" y="20" width="8" height="6" rx="1"/>',
  kanban:'<rect x="4" y="7" width="40" height="34" rx="4"/><path d="M17 8v32M31 8v32"/><rect x="7.5" y="13" width="6" height="9" rx="1.5"/><rect x="7.5" y="26" width="6" height="7" rx="1.5"/><rect x="21" y="13" width="6" height="13" rx="1.5"/><rect x="35" y="13" width="6" height="8" rx="1.5"/>',
  simulation:'<text x="24" y="31" text-anchor="middle" font-family="Manrope, sans-serif" font-size="20" font-weight="700" fill="currentColor" stroke="none">A / B</text>'
 };
 return `<span class="quick-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">${artwork[kind]}</svg></span>`
}
function institutional(){shell(`<div class="pagehead"><div><h1 class="heading-4">Sobre nós</h1><p class="muted">Bem-vindo ao ambiente de precificação da sua empresa júnior.</p></div><span class="pill gray">Ambiente de demonstração</span></div><section class="hero"><div class="hero-content"><div class="login-kicker"><span class="tiny-mark"></span> EJA CONSULTORIA</div><h1 class="heading-2 brand-slogan">Ninguém tem um problema como o seu, <span>ninguém tem uma solução como a nossa</span></h1><p>Centralize os modelos de orçamento, organize o escopo de cada projeto e simule preços com base nos custos e nas regras da sua empresa júnior.</p>${button("Abrir projetos","nav","lime",'data-view="projetos"',"project")}</div><div class="hero-visual"><div class="hero-diamond" aria-hidden="true"></div><div class="hero-film" role="img" aria-label="Minerador da EJA planeja um projeto, calcula o preço, fecha o acordo com uma empresária e comemora."><img class="hero-fallback" src="/assets/mascote.png" alt="" aria-hidden="true"><video id="miner-film" autoplay muted loop playsinline preload="none" poster="/assets/mascote.png" aria-hidden="true" disablepictureinpicture disableremoteplayback tabindex="-1"><source data-src="/assets/mascote-jornada.webm" type="video/webm"><source data-src="/assets/mascote-jornada.mp4" type="video/mp4"></video></div><button class="hero-guide" data-action="tutorial"><span>?</span> Guia do minerador</button></div></section><div class="intro-grid about-sections"><section class="card about-reveal"><h2 class="heading-5">Como funciona o sistema</h2><p class="muted body-6">Do serviço padrão à proposta do cliente.</p><div class="quick-grid"><button class="quick" data-action="nav" data-view="modelos">${quickIcon("portfolio")}<span class="quick-copy"><strong>Modelos de serviço</strong><small class="muted">Defina etapas, custos e regras.</small></span></button><button class="quick" data-action="new-project">${quickIcon("kanban")}<span class="quick-copy"><strong>Novo projeto</strong><small class="muted">Selecione um modelo e adapte o escopo.</small></span></button><button class="quick" data-action="nav" data-view="projetos">${quickIcon("simulation")}<span class="quick-copy"><strong>Simulações</strong><small class="muted">Compare seus últimos cinco cenários.</small></span></button></div></section><section class="mission about-reveal"><div class="row between"><h2 class="heading-5">Sobre a EJA</h2><img src="/assets/logo-black.png" class="logo-dark" alt="EJA" style="width:92px"></div><p>Com 35 anos de história, a Empresa Júnior de Administração da UFPB é a primeira empresa júnior da Paraíba e participou da fundação da PB Júnior.</p><div><p class="body-4">Nossa missão</p><p class="body-6 muted">Lapidar pessoas e organizações de forma contínua, por meio de soluções interdisciplinares, possibilitando transformar adversidades em resultados.</p></div><div class="values"><span class="pill">Lapidar com ética</span><span class="pill">Ser família</span><span class="pill">Valioso é o resultado</span></div></section></div>`)}
function models(){let list=state.models.filter(m=>m.name.toLowerCase().includes(modelQuery.toLowerCase()));shell(`<div class="pagehead"><div><h1 class="heading-3">Modelos de serviço</h1><p class="muted">Estruture modelos reutilizáveis de precificação para todos os projetos da sua EJ.</p></div>${admin()?button("Novo modelo","new-model","","","plus"):""}</div>${!admin()?'<div class="notice" style="margin-bottom:24px">ⓘ <p>Você pode consultar modelos e utilizá-los em projetos. Somente administradores podem alterar os modelos.</p></div>':""}<div class="stats"><div class="stat"><span class="caption-2 muted">Modelos disponíveis</span><strong class="value">${state.models.length}</strong></div><div class="stat"><span class="caption-2 muted">Etapas cadastradas</span><strong class="value">${state.models.reduce((a,m)=>a+m.stages.length,0)}</strong></div><div class="stat"><span class="caption-2 muted">Projetos vinculados</span><strong class="value">${state.projects.length}</strong></div></div><div class="toolbar"><label class="search">${icon("search")}<input id="model-search" placeholder="Buscar modelo" value="${esc(modelQuery)}" aria-label="Buscar modelo"></label><span class="caption-2 muted">${list.length} modelo(s)</span></div><div id="model-list" class="service-grid">${list.map(m=>modelCard(m)).join("")||'<div class="card empty span2"><span class="service-icon">▤</span><strong>Nenhum modelo encontrado</strong><p class="muted">Crie um modelo ou altere o filtro.</p></div>'}</div>`)}
function modelCard(m){return `<article class="card service-card"><div class="row between"><span class="service-icon">▤</span><span class="pill lime">Versão ${m.version}</span></div><div><h2 class="heading-6">${esc(m.name)}</h2><p class="body-6 muted">${esc(m.description||"Modelo personalizado de precificação.")}</p></div><div class="meta"><span>${m.stages.length} etapas</span><span>${calc(m).days} dias</span><span>${m.consultants} consultores</span></div><div class="card-actions">${button(admin()?"Editar modelo":"Ver modelo","edit-model","secondary small",'data-id="'+m.id+'"')}${button("Usar em projeto","new-project","small",'data-id="'+m.id+'"')}</div></article>`}
function projects(){let list=state.projects.filter(p=>(p.name+" "+p.client+" "+p.serviceName).toLowerCase().includes(query.toLowerCase()));shell(`<div class="pagehead"><div><h1 class="heading-3">Projetos</h1><p class="muted">Acompanhe as propostas e os cenários de orçamento de cada cliente.</p></div>${button("Novo projeto","new-project","","","plus")}</div><div class="stats"><div class="stat"><span class="caption-2 muted">Projetos cadastrados</span><strong class="value">${state.projects.length}</strong></div><div class="stat"><span class="caption-2 muted">Em orçamento</span><strong class="value">${state.projects.filter(p=>p.status==="Em orçamento"&&!closedBudget(p)).length}</strong></div><div class="stat"><span class="caption-2 muted">Simulações recentes</span><strong class="value">${state.projects.reduce((a,p)=>a+Math.min(5,p.history.length),0)}</strong></div></div><div class="toolbar"><label class="search">${icon("search")}<input id="project-search" placeholder="Buscar projeto ou cliente" aria-label="Buscar projeto ou cliente" value="${esc(query)}"></label><span class="caption-2 muted">${list.length} projeto(s)</span></div><section class="card" style="padding:8px"><div id="project-list">${projectRows(list)}</div></section>`)}
function projectRows(list){if(!list.length)return `<div class="empty"><span class="service-icon">▣</span><h2 class="heading-6">Nenhum projeto encontrado</h2><p class="muted">Crie seu primeiro projeto com um modelo de serviço.</p>${button("Novo projeto","new-project")}</div>`;return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Projeto / cliente</th><th>Modelo de serviço</th><th>Data do projeto</th><th>Status</th><th>Última simulação</th><th></th></tr></thead><tbody>${list.map(p=>`<tr><td><div class="row"><span class="service-icon">▣</span><div><strong>${esc(p.name)}</strong><div class="muted caption-2">${esc(p.client)}</div></div></div></td><td>${esc(p.serviceName)} <span class="chip">v${p.modelVersion}</span></td><td class="project-date-cell"><strong>${formatCalendar(projectDateOf(p))}</strong>${closedBudget(p)?.closedAt?'<div class="caption-5 muted">Fechado: '+formatCalendar(calendarISO(closedBudget(p).closedAt))+'</div>':""}</td><td><span class="pill ${p.status==="Concluído"||closedBudget(p)?"lime":"violet"}">${esc(projectStatus(p))}</span></td><td>${p.history.length?'<strong>'+money(calc(p.history[0].data).final)+'</strong><div class="caption-5 muted">'+date(p.history[0].created)+'</div><div class="latest-tag">'+budgetTagPill(p.history[0].tag)+'</div>':'<span class="muted">Sem simulações</span>'}</td><td class="right">${button("Abrir projeto","open-project","secondary small",'data-id="'+p.id+'"')}</td></tr>`).join("")}</tbody></table></div>`}
function summary(d){const c=calc(d);return `<div class="summary"><div><p class="caption-2 muted">Preço final estimado</p><div class="main-price">${money(c.final)}</div><p class="caption-5 muted">Estimativa em tempo real</p></div><div class="separator"></div><div class="sum-line"><span>Custos diretos</span><b>${money(c.cost)}</b></div><div class="sum-line"><span>Hora consultor × equipe</span><b>${money(c.staff)}</b></div><div class="sum-line"><span>Base de custos</span><b>${money(c.base)}</b></div><div class="separator"></div><div class="sum-line"><span>Preço sem desconto</span><b>${money(c.price)}</b></div><div class="sum-line"><span>Desconto (${decimal(+d.discount)}%)</span><b>− ${money(c.discount)}</b></div><div class="sum-line"><span>Fundo social (${decimal(+d.social)}%)</span><b>${money(c.fund)}</b></div><div class="sum-line"><span>Resultado após custos e fundo*</span><b>${money(c.net)}</b></div><div class="summary-detail"><div><span>Prazo estimado</span><strong>${decimal(c.months)} meses</strong></div><div><span>Horas por consultor</span><strong>${decimal(c.hours)} h</strong></div><div><span>Parcelamento</span><strong>${Math.max(1,+d.installments||1)}x</strong></div><div><span>Por parcela</span><strong>${money(c.portion)}</strong></div></div>${c.monthsWarning?'<p class="caption-5" style="color:var(--lime)">Prazo superior à tabela de orientação (9 meses). Confirme o valor manualmente.</p>':""}<p class="caption-5 muted">*Indicador gerencial do mockup, não demonstra lucro contábil nem apuração tributária.</p></div>`}
function stagesTable(d,readonly=false){return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Etapa do serviço</th><th>Dias</th><th>Horas extras</th><th>Horas totais</th>${readonly?"":"<th></th>"}</tr></thead><tbody>${d.stages.map((s,i)=>`<tr><td><div class="row"><span class="chip">${i+1}</span>${readonly?esc(s.name):'<input class="table-input long" aria-label="Nome da etapa '+(i+1)+'" data-stage="'+i+'" data-key="name" value="'+esc(s.name)+'" required>'}</div></td><td><input class="table-input" type="number" min="0" step="1" data-stage="${i}" data-key="days" aria-label="Dias da etapa ${i+1}" value="${esc(s.days)}" ${readonly?"disabled":""}></td><td><input class="table-input" type="number" min="0" step="0.5" data-stage="${i}" data-key="extra" aria-label="Horas extras da etapa ${i+1}" value="${esc(s.extra)}" ${readonly?"disabled":""}></td><td class="strong" id="stage-hours-${i}">${decimal(s.days*d.hoursDay+Number(s.extra))} h</td>${readonly?"":'<td><button class="btn danger small" data-action="remove-stage" data-index="'+i+'" aria-label="Remover etapa">×</button></td>'}</tr>`).join("")}</tbody></table></div>`}
function transportTable(d,readonly=false){return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Etapa</th><th>Visitas consultoria</th><th>Visitas comercial</th><th>Km por visita</th><th>Materiais (R$)</th></tr></thead><tbody>${d.stages.map((s,i)=>`<tr><td><span class="stage-name" id="stage-label-${i}">${esc(s.name)}</span></td>${["visits","commercial","km","materials"].map((k,j)=>`<td><input class="table-input" aria-label="${["Visitas consultoria","Visitas comercial","Km por visita","Materiais"][j]} etapa ${i+1}" type="number" min="0" step="${j<2?1:0.01}" data-stage="${i}" data-key="${k}" value="${esc(s[k])}" ${readonly?"disabled":""}></td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function expensesTable(d,readonly=false){return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Fator de custo</th><th>Quantidade</th><th>Valor unit. (R$)</th><th>Total</th>${readonly?"":"<th></th>"}</tr></thead><tbody>${d.expenses.map((e,i)=>`<tr><td><input class="table-input long" aria-label="Nome do fator ${i+1}" data-expense="${i}" data-key="label" value="${esc(e.label)}" ${readonly?"disabled":""}></td><td><input class="table-input" type="number" aria-label="Quantidade do fator ${i+1}" min="0" step="0.01" data-expense="${i}" data-key="qty" value="${esc(e.qty)}" ${readonly?"disabled":""}></td><td><input class="table-input" type="number" aria-label="Preço do fator ${i+1}" min="0" step="0.01" data-expense="${i}" data-key="unit" value="${esc(e.unit)}" ${readonly?"disabled":""}></td><td id="expense-total-${i}" class="strong">${money(e.qty*e.unit)}</td>${readonly?"":'<td><button class="btn danger small" data-action="remove-expense" data-index="'+i+'" aria-label="Remover fator">×</button></td>'}</tr>`).join("")}</tbody></table></div>`}
function editorSections(d,isModel,readonly){
 const dis=readonly?"disabled":"";
 return `<section class="card editor-section"><div class="section-header"><div><h2 class="heading-5">Informações ${isModel?"do modelo":"do serviço"}</h2><p>Identificação e premissas de execução do serviço.</p></div><span class="pill gray">${isModel?"Modelo padrão":"Parâmetros do cenário"}</span></div><div class="form-grid">${isModel?field("Nome do serviço","name",d.name,"text","required "+dis)+`<label class="field"><span>Descrição do serviço</span><input data-data="description" value="${esc(d.description)}" ${dis}></label>`:""}${field("Quantidade de consultores","consultants",d.consultants,"number","min=1 max=100 step=1 "+dis)}${field("Professor orientador (opcional)","orienter",d.orienter,"text",dis)}${field("Dias produtivos por mês","workingDays",d.workingDays,"number","min=1 max=31 step=1 "+dis)}${field("Horas produtivas por dia","hoursDay",d.hoursDay,"number","min=1 max=24 step=0.5 "+dis)}${field("Salário mínimo de referência (R$)","minimumSalary",d.minimumSalary,"number","min=0 step=0.01 "+dis)}${field("Percentual de referência salarial (%)","salaryFraction",d.salaryFraction,"number","min=0 max=100 step=1 "+dis)}</div><div class="notice"><span class="icon">ⓘ</span><p>Valor da hora consultor: <strong id="hourly-label">${money(calc(d).hourly)}</strong> · referência salarial ÷ dias produtivos ÷ horas por dia.</p></div></section>
 <section class="card editor-section"><div class="section-header"><div><h2 class="heading-5">Etapas do serviço</h2><p>Defina os dias de cada etapa e as horas extras previstas.</p></div>${readonly?"":button("Adicionar etapa","add-stage","secondary small","","plus")}</div>${stagesTable(d,readonly)}<div class="row between"><span class="body-4">Total do escopo</span><strong id="scope-total">${decimal(calc(d).days)} dias · ${decimal(calc(d).hours)} horas</strong></div></section>
 <section class="card editor-section"><div class="section-header"><div><h2 class="heading-5">Custos por etapa</h2><p>Transporte comercial e dos consultores, além de materiais.</p></div></div><div class="form-grid">${field("Valor de transporte por km (R$)","gas",d.gas,"number","min=0 step=0.01 "+dis)}</div>${transportTable(d,readonly)}</section>
 <section class="card editor-section"><div class="section-header"><div><h2 class="heading-5">Outros custos e aplicação</h2><p>Adicione fatores personalizados que impactam diretamente o custo.</p></div>${readonly?"":button("Adicionar fator","add-expense","secondary small","","plus")}</div>${expensesTable(d,readonly)}<div class="form-grid">${field("Quantidade de questionários","questionnaires",d.questionnaires,"number","min=0 step=1 "+dis)}${field("Valor por questionário (R$)","questionnairePrice",d.questionnairePrice,"number","min=0 step=0.01 "+dis)}${select("Orientação","orientMode",d.orientMode,[["auto","Tabela mensal (1 a 9 meses)"],["manual","Valor personalizado"]])}${field("Valor manual de orientação (R$)","orientValue",d.orientValue,"number","min=0 step=0.01 "+dis)}</div><div class="notice"><span class="icon">ⓘ</span><p>Orientação estimada: <strong id="orient-label">${money(calc(d).orientation)}</strong>. Tabela original: R$ 200 no primeiro mês, acrescidos de R$ 100 por mês até o nono.</p></div></section>
 <section class="card editor-section"><div class="section-header"><div><h2 class="heading-5">Formação do preço</h2><p>Configure os multiplicadores comerciais e condições de pagamento.</p></div></div><div class="form-grid">${field("Lucro líquido desejado (%)","markupProfit",d.markupProfit,"number","min=0 max=99 step=0.1 "+dis)}${field("Acréscimo da planilha (%)","tax",d.tax,"number","min=0 max=100 step=0.1 "+dis)}${select("Porte da empresa","size",d.size,Object.keys(sizes))}${field("Fator de adequação ao porte","sizeFactor",d.sizeFactor,"number","min=0.01 step=0.01 "+dis)}${field("Fundo social (%)","social",d.social,"number","min=0 max=100 step=0.1 "+dis)}${field("Desconto comercial (%)","discount",d.discount,"number","min=0 max=100 step=0.1 "+dis)}${field("Quantidade de parcelas","installments",d.installments,"number","min=1 max=120 step=1 "+dis)}</div><div class="notice"><span class="icon">ⓘ</span><p>Preço sugerido = custos diretos + hora consultor × horas × equipe. O acréscimo, a taxa de marcação e o fator de porte são aplicados antes do desconto.</p></div></section>`
}
function editModel(){let d=editing.data,ro=!admin();shell(`<div class="breadcrumb"><button data-action="nav" data-view="modelos">Modelos de serviço</button><span>›</span><span>${editing.id?esc(d.name):"Novo modelo"}</span></div><div class="pagehead"><div><h1 class="heading-3">${editing.id?(ro?"Consultar modelo":"Editar modelo"):"Novo modelo de serviço"}</h1><p class="muted">${ro?"Consulte os fatores cadastrados pela administração.":"Defina uma estrutura de orçamento para reutilizar nos próximos projetos."}</p></div>${editing.id?'<span class="pill violet">Versão '+d.version+'</span>':""}</div><div class="editor-layout"><div class="editor-main">${editorSections(d,true,ro)}</div><aside class="editor-sidebar"><div id="summary">${summary(d)}</div><div class="card stack"><p class="body-4">${ro?"Modelo de serviço":"Salvar modelo padrão"}</p><p class="body-6 muted">${ro?"Utilize este modelo ao criar um projeto.":"Ao salvar, novos projetos utilizarão esta versão. Projetos existentes preservam a estrutura anterior."}</p>${ro?button("Usar em projeto","new-project","full",'data-id="'+d.id+'"'):button("Salvar modelo","save-model","full","","check")}${button("Voltar aos modelos","nav","secondary full",'data-view="modelos"')}</div></aside></div>`);if(ro)document.querySelectorAll("[data-data]").forEach(x=>x.disabled=true)}
function historyCard(p){return `<section class="card editor-section"><div class="section-header"><div><h2 class="heading-6">Últimas 5 simulações</h2><p>Cenários salvos neste projeto, do mais recente ao mais antigo.</p></div><span class="pill gray">${Math.min(5,p.history.length)}/5</span></div><div class="history-list">${p.history.length?p.history.slice(0,5).map(s=>`<div class="history-item"><div><b>${esc(s.name)}</b><small>${date(s.created)} · ${time(s.created)}</small>${budgetTagPill(s.tag)}<span class="amount">${money(calc(s.data).final)}</span></div>${button("Ver","view-simulation","secondary small",'data-id="'+s.id+'"')}</div>`).join(""):'<div class="empty" style="padding:24px 8px"><span class="service-icon">◷</span><p class="body-6 muted">Nenhuma simulação salva. Altere os parâmetros e salve seu primeiro cenário.</p></div>'}</div></section>`}
function projectPage(){let p=state.projects.find(x=>x.id===editing.id),d=editing.data;if(!p){nav("projetos");return}
 shell(`<div class="breadcrumb"><button data-action="nav" data-view="projetos">Projetos</button><span>›</span><span>${esc(p.name)}</span></div><div class="pagehead"><div><h1 class="heading-3">${esc(p.name)}</h1><div class="project-meta"><span class="pill gray">${esc(p.client)}</span><span class="pill">Modelo: ${esc(p.serviceName)} · v${p.modelVersion}</span><span class="pill ${closedBudget(p)?"lime":"violet"}">${esc(projectStatus(p))}</span><span class="pill gray">Data: ${formatCalendar(projectDateOf(p))}</span>${closedBudget(p)?.closedAt?'<span class="pill lime">Fechado em '+formatCalendar(calendarISO(closedBudget(p).closedAt))+'</span>':""}</div></div><div class="row wrap">${button("Editar projeto","project-settings","secondary","","edit")}${projectTab==="simulacao"?button("Salvar cenário","save-simulation","","","check"):""}</div></div><div class="tabs-inline"><button data-action="project-tab" data-tab="simulacao" class="${projectTab==="simulacao"?"active":""}">Simular orçamento</button><button data-action="project-tab" data-tab="historico" class="${projectTab==="historico"?"active":""}">Histórico e comparação</button><button data-action="project-tab" data-tab="contrato" class="${projectTab==="contrato"?"active":""}">Contrato</button></div>${projectTab==="simulacao"?`<div class="editor-layout"><div class="editor-main">${editorSections(d,false,false)}</div><aside class="editor-sidebar"><div id="summary">${summary(d)}</div><div class="card stack"><p class="body-4">Cenário atual</p><p class="body-6 muted">Salve uma versão independente para comparar depois.</p>${button("Salvar simulação","save-simulation","full","","check")}</div>${historyCard(p)}</aside></div>`:projectTab==="historico"?`<div class="intro-grid compare-grid"><section class="card"><h2 class="heading-5">Comparação das simulações</h2><p class="body-6 muted">O histórico mostra até cinco cenários e mantém uma cópia dos parâmetros salvos.</p>${comparison(p)}</section>${historyCard(p)}</div>`:contractSection(p)}`);if(projectTab==="contrato")refreshContractPanel(p)
}
// Contracts are deliberately local to this demo workspace/browser.
const contractProjectKey=(id,cnpj=auth?.cnpj)=>String(cnpj)+":"+id;
const contractLimit=10*1024*1024;
function openContractDB(){return new Promise((resolve,reject)=>{
 if(!window.indexedDB){reject(new Error("Armazenamento local não disponível."));return}
 const request=indexedDB.open("eja-contracts-v1",1);
 request.onupgradeneeded=()=>{const db=request.result;const store=db.createObjectStore("documents",{keyPath:"id"});store.createIndex("projectKey","projectKey",{unique:false})};
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error("Armazenamento temporariamente bloqueado."));
})}
async function contractStore(mode,operation){
 const db=await openContractDB();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction("documents",mode),store=tx.objectStore("documents");let result;
  const request=operation(store);request.onsuccess=()=>{result=request.result};
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||request.error||new Error("Operação não concluída."));
 })}finally{db.close()}
}
const getContracts=key=>contractStore("readonly",store=>store.index("projectKey").getAll(key));
const formatBytes=size=>size>=1048576?decimal(size/1048576)+" MB":decimal(size/1024)+" KB";
function contractSection(p){
 const closed=closedBudget(p);
 return `<section class="card contract-section"><div class="section-header"><div><h2 class="heading-5">Contrato com a empresa</h2><p>${esc(p.client)} · ${esc(p.name)}</p></div>${closed?budgetTagPill(closed.tag):'<span class="pill gray">Aguardando fechamento</span>'}</div>
 ${closed?`<div class="contract-budget"><div><span class="caption-2 muted">Orçamento fechado</span><b>${esc(closed.name)}</b>${closed.closedAt?`<span class="caption-2 muted">Fechamento registrado em ${formatCalendar(calendarISO(closed.closedAt))}</span>`:""}</div><strong>${money(calc(closed.data).final)}</strong></div>`:`<div class="notice"><span class="icon">ⓘ</span><p>Marque uma simulação como <strong>Orçamento fechado</strong> ou <strong>Orçamento fechado com desconto</strong> para habilitar o envio de um contrato.</p></div>`}
 ${closed&&!tour?`<form id="contract-upload-form" class="contract-upload"><div><h3 class="heading-6">Anexar contrato</h3><p class="body-6 muted">PDF ou DOCX, até 10 MB. Novos anexos não substituem os anteriores.</p></div><label class="contract-file field"><span>Selecionar arquivo</span><input name="contract" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required></label><div class="notice warn"><p><strong>Ambiente demonstrativo:</strong> use apenas documentos fictícios. Os arquivos ficam neste navegador, sem servidor, sincronização ou proteção de produção.</p></div><div class="row wrap"><button type="submit" class="btn">Anexar contrato</button><span class="body-6 muted" role="status" id="contract-upload-status"></span></div></form>`:""}
 <div class="contract-documents"><h3 class="heading-6">Documentos do projeto</h3><div id="contract-list" class="muted" aria-live="polite">${tour?"O tutorial não armazena arquivos.":"Carregando documentos…"}</div></div></section>`;
}
async function refreshContractPanel(p){
 const target=$("#contract-list");if(!target||tour)return;
 const key=contractProjectKey(p.id);
 try{const docs=await getContracts(key);if(!target.isConnected)return;
  docs.sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));
  target.className="contract-list";
  target.innerHTML=docs.length?docs.map(doc=>`<div class="contract-document"><span class="document-icon" aria-hidden="true">▤</span><div><strong title="${esc(doc.name)}">${esc(doc.name)}</strong><span class="caption-2 muted">${esc(doc.extension.toUpperCase())} · ${formatBytes(doc.size)} · Anexado em ${date(doc.created)} às ${time(doc.created)}</span></div>${button("Baixar","download-contract","secondary small", 'data-id="'+esc(doc.id)+'"')}</div>`).join(""):'<p class="muted body-6">Nenhum contrato anexado.</p>';
 }catch{if(target.isConnected)target.textContent="Não foi possível acessar os documentos deste navegador."}
}
async function uploadContract(form){
 if(!auth||tour||editing?.kind!=="project"||projectTab!=="contrato")return;
 const p=state.projects.find(x=>x.id===editing.id);if(!p||!closedBudget(p)){toast("Feche um orçamento antes de anexar o contrato.");return}
 const file=form.elements.contract.files?.[0],status=form.querySelector("#contract-upload-status"),submit=form.querySelector("button[type=submit]");
 if(!file){status.textContent="Selecione um arquivo.";return}
 const ext=file.name.toLowerCase().split(".").pop();
 if(!["pdf","docx"].includes(ext)||file.size===0||file.size>contractLimit){status.textContent="Selecione um PDF ou DOCX válido de até 10 MB.";return}
 const projectKey=contractProjectKey(p.id);
 submit.disabled=true;status.textContent="Verificando e salvando…";
 try{
  const header=new Uint8Array(await file.slice(0,8).arrayBuffer());
  const pdf=String.fromCharCode(...header.slice(0,5))==="%PDF-",zip=header[0]===0x50&&header[1]===0x4b&&header[2]===0x03&&header[3]===0x04;
  if((ext==="pdf"&&!pdf)||(ext==="docx"&&!zip)){status.textContent="O conteúdo não corresponde ao formato informado.";return}
  const record={id:projectKey+":"+uid(),projectKey,name:file.name,extension:ext,size:file.size,created:now(),blob:file};
  await contractStore("readwrite",store=>store.add(record));
  if(form.isConnected){form.reset();status.textContent="Contrato anexado.";await refreshContractPanel(p)}
  toast("Contrato anexado ao projeto neste navegador.");
 }catch{if(form.isConnected)status.textContent="Falha ao salvar. Verifique o armazenamento disponível e tente novamente."}
 finally{if(submit.isConnected)submit.disabled=false}
}
async function downloadContract(id){
 if(!auth||tour||editing?.kind!=="project")return;const key=contractProjectKey(editing.id);
 try{const doc=await contractStore("readonly",store=>store.get(id));if(!doc||doc.projectKey!==key){toast("Documento indisponível neste projeto.");return}
  const link=document.createElement("a"),url=URL.createObjectURL(doc.blob);link.href=url;link.download=doc.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch{toast("Não foi possível recuperar o contrato.")}
}
function comparison(p){if(!p.history.length)return '<div class="empty"><h3 class="heading-6">Nenhum cenário para comparar</h3><p class="muted">Salve uma simulação para montar o histórico.</p></div>';let max=Math.max(1,...p.history.slice(0,5).map(s=>calc(s.data).final));return `<div class="stack" style="margin-top:24px">${p.history.slice(0,5).map(s=>{let c=calc(s.data);return `<div class="stack" style="gap:8px"><div class="row between"><div class="comparison-label"><strong class="body-4">${esc(s.name)}</strong>${budgetTagPill(s.tag)}</div><strong>${money(c.final)}</strong></div><div style="height:12px;background:#edf0f6;border-radius:8px;overflow:hidden"><div style="height:100%;width:${Math.max(0,c.final/max*100)}%;border-radius:8px;background:var(--blue)"></div></div><p class="caption-2 muted">${decimal(c.days)} dias · ${decimal(s.data.discount)}% de desconto · ${s.data.consultants} consultores</p></div>`}).join("")}</div>`}
function render(){if(mode==="login")login();else if(mode==="onboard"){onboard();return}else if(view==="institucional")institutional();else if(view==="modelos")models();else if(view==="projetos")projects();else if(view==="editor")editModel();else if(view==="project")projectPage();else institutional();if(tour)requestAnimationFrame(paintTour);else clearTourLayer();syncMotion()}
function nav(v){view=v;menu=false;editing=null;projectTab="simulacao";render();window.scrollTo(0,0)}
function modal(title,content,wide=false){$("#modal-root").innerHTML=`<div class="overlay" role="presentation"><section class="modal ${wide?"wide":""}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="row between"><h2 id="modal-title" class="heading-5">${esc(title)}</h2><button class="close" data-action="close-modal" aria-label="Fechar">×</button></div>${content}</section></div>`;setTimeout(()=>{const first=$("#modal-root input")||$("#modal-root .close");first?.focus()},20)}
function closeModal(){$("#modal-root").innerHTML="";modalAction=null}
function newProject(mid){if(!state.models.length){toast("Crie um modelo de serviço antes de abrir um projeto.");nav("modelos");return}
 modal("Novo projeto",`<p class="muted">Selecione um modelo padrão. A estrutura será copiada para o projeto e poderá ser simulada sem alterar o modelo original.</p><form id="new-project-form" class="stack"><label class="field"><span>Nome do projeto</span><input name="name" placeholder="Ex.: Pesquisa de mercado, cliente X" required></label><label class="field"><span>Empresa cliente</span><input name="client" placeholder="Nome da empresa" required></label><label class="field"><span>Data do projeto</span><input type="date" name="projectDate" value="${calendarISO()}" required></label><label class="field"><span>Modelo de serviço</span><select name="model" required>${state.models.map(m=>`<option value="${m.id}" ${m.id===mid?"selected":""}>${esc(m.name)} · v${m.version}</option>`).join("")}</select></label><div class="form-actions">${button("Cancelar","close-modal","secondary")}<button class="btn" type="submit">Criar projeto</button></div></form>`)
}
function openProject(id){const p=state.projects.find(x=>x.id===id);if(!p)return;editing={kind:"project",id:p.id,data:clone(p.data)};view="project";projectTab="simulacao";menu=false;render();window.scrollTo(0,0)}
function saveModel(){if(!admin())return;let d=editing.data;if(!validate(d,true))return;const exists=state.models.find(m=>m.id===editing.id);d.id=exists?exists.id:uid();d.version=exists?exists.version+1:1;d.updated=now();if(exists)state.models=state.models.map(m=>m.id===d.id?clone(d):m);else state.models.unshift(clone(d));persist();nav("modelos");toast("Modelo de serviço salvo.")}
function validate(d,isModel=false){
 const invalid=[...document.querySelectorAll("#main input[type=number]")].find(x=>!x.checkValidity()||x.value==="");
 if(invalid){if(invalid.value==="")toast("Preencha todos os parâmetros numéricos. Use zero quando não houver custo.");else invalid.reportValidity();invalid.focus();return false}
 if(isModel&&!d.name.trim()){toast("Informe o nome do modelo.");return false}
 if(!d.stages.length||d.stages.some(x=>!x.name.trim())){toast("Informe pelo menos uma etapa com nome.");return false}
 if(d.expenses.some(x=>!x.label.trim())){toast("Informe o nome de todos os fatores de custo.");return false}
 if(calc(d).monthsWarning){toast("Para mais de 9 meses, selecione orientação com valor personalizado.");return false}
 return true
}
function refreshCalc(){if(!editing)return;let d=editing.data;const c=calc(d);if($("#summary"))$("#summary").innerHTML=summary(d);if($("#scope-total"))$("#scope-total").textContent=decimal(c.days)+" dias · "+decimal(c.hours)+" horas";if($("#hourly-label"))$("#hourly-label").textContent=money(c.hourly);if($("#orient-label"))$("#orient-label").textContent=money(c.orientation);d.stages.forEach((s,i)=>{let el=$("#stage-hours-"+i);if(el)el.textContent=decimal(s.days*d.hoursDay+Number(s.extra))+" h";let lbl=$("#stage-label-"+i);if(lbl)lbl.textContent=s.name});d.expenses.forEach((e,i)=>{let el=$("#expense-total-"+i);if(el)el.textContent=money(e.qty*e.unit)})}
function doneTutorial(){finishTour()}
function finishLogin(form){const fd=new FormData(form),cnpj=String(fd.get("cnpj")).replace(/\D/g,"");const email=String(fd.get("email")).trim().toLowerCase();if(cnpj.length!==14){$("#login-error").textContent="Informe 14 dígitos para o CNPJ fictício.";return}auth={cnpj,email,role};safeSave("eja-demo-session",auth);getState();mode=safeLoad(tourKey(),false)?"app":"onboard";view="institucional";onboarding=0;render();window.scrollTo(0,0)}
function simulationModal(){if(!validate(editing.data))return;let c=calc(editing.data);modal("Salvar simulação",`<p class="muted">Crie um nome para reconhecer este cenário no histórico do projeto. O histórico exibe as cinco versões mais recentes, preservando os cenários salvos neste navegador.</p><form id="save-simulation-form" class="stack"><label class="field"><span>Nome da simulação</span><input name="name" placeholder="Ex.: Cenário com desconto" value="Simulação ${time(now())}" required></label><label class="field"><span>Etiqueta do orçamento</span><select name="budgetTag">${budgetTagOptions("Simulação")}</select><small class="caption-5 muted">A etiqueta classifica o cenário, sem alterar o cálculo.</small></label><div class="notice"><span>◇</span><div><strong>Preço final: ${money(c.final)}</strong><p>${decimal(c.days)} dias · ${decimal(c.hours)} horas por consultor</p></div></div><div class="form-actions">${button("Cancelar","close-modal","secondary")}<button type="submit" class="btn">Salvar cenário</button></div></form>`)}
function simulationDetail(id){let p=state.projects.find(x=>x.id===editing.id),s=p.history.find(x=>x.id===id);if(!s)return;let c=calc(s.data);modal(s.name,`<div class="row wrap"><p class="muted">Salvo em ${date(s.created)} às ${time(s.created)} · Modelo v${p.modelVersion}</p>${budgetTagPill(s.tag)}</div><div class="summary"><div><p class="caption-2 muted">Preço final salvo</p><div class="main-price">${money(c.final)}</div></div><div class="sum-line"><span>Custos diretos</span><b>${money(c.cost)}</b></div><div class="sum-line"><span>Horas dos consultores</span><b>${money(c.staff)}</b></div><div class="sum-line"><span>Desconto</span><b>${money(c.discount)}</b></div><div class="sum-line"><span>Fundo social</span><b>${money(c.fund)}</b></div></div><dl class="overview-dl"><div><dt>Escopo</dt><dd>${decimal(c.days)} dias</dd></div><div><dt>Equipe</dt><dd>${s.data.consultants} consultores</dd></div><div><dt>Preço por hora</dt><dd>${money(c.hourly)}</dd></div><div><dt>Pagamento</dt><dd>${s.data.installments} × ${money(c.portion)}</dd></div></dl><form id="budget-tag-form" class="budget-tag-editor"><input type="hidden" name="simulationId" value="${esc(s.id)}"><label class="field"><span>Alterar etiqueta</span><select name="budgetTag">${budgetTagOptions(s.tag)}</select></label><button class="btn secondary" type="submit">Salvar etiqueta</button></form><div class="form-actions">${button("Fechar","close-modal","secondary")}${button("Usar como novo cenário","restore-simulation","", 'data-id="'+id+'"')}</div>`,true)}
function simpleModal(action){
 if(action==="account")modal("Minha conta",`<dl class="overview-dl"><div><dt>Email demonstrativo</dt><dd style="overflow-wrap:anywhere">${esc(auth.email)}</dd></div><div><dt>Perfil</dt><dd>${roleLabel()}</dd></div><div><dt>CNPJ de demonstração</dt><dd>${esc(auth.cnpj)}</dd></div><div><dt>Armazenamento</dt><dd>Neste navegador</dd></div></dl><p class="muted">Não existe autenticação real no mockup. Não use dados ou senhas reais.</p>${button("Fechar","close-modal","secondary full")}`)
 if(action==="access")modal("Perfis e permissões",`<div class="notice"><span>ⓘ</span><p>Perfis simulados no protótipo, sem controle de acesso de produção.</p></div><div class="card stack"><h3 class="heading-6">Administrador</h3><p>Cria e edita modelos, configura parâmetros e realiza simulações em projetos.</p></div><div class="card stack"><h3 class="heading-6">Consultor</h3><p>Consulta modelos, cria projetos e realiza simulações sem editar a base padrão.</p></div>${button("Fechar","close-modal","secondary full")}`)
 if(action==="help")modal("Como o preço é formado",`<p>Baseada na planilha de precificação ABRA, a lógica demonstrativa usa:</p><ol class="stack"><li>Horas de cada etapa × valor da hora × equipe.</li><li>Custos de transporte, materiais, aplicação e orientação.</li><li>Preço base acrescido do percentual da planilha, taxa de marcação e fator de porte.</li><li>Desconto comercial, fundo social e parcelas.</li></ol><div class="notice warn"><p>O modelo usa os 100 dias do escopo original. A planilha de precificação informa 420 horas ao incluir 10 dias na última etapa, enquanto o escopo informa 5. O mockup usa 5 dias, calculando 400 horas. A seleção de porte é obrigatória e inicializada em LTDA como exemplo. Valide a regra tributária e financeira antes do uso real.</p></div>${button("Fechar","close-modal","secondary full")}`)
 if(action==="privacy")modal("Privacidade",`<p>O protótipo guarda modelos, projetos, simulações, perfil e a marca de tutorial no armazenamento local deste navegador. Os contratos fictícios anexados são guardados separadamente no armazenamento local de arquivos (IndexedDB), sem sincronização, backup ou proteção de produção. Não anexe documentos reais. A senha não é armazenada. Não é uma política de privacidade definitiva nem um sistema seguro para dados reais.</p>${button("Fechar","close-modal","secondary full")}`)
 if(action==="terms")modal("Termos de uso do protótipo",`<p>Este ambiente foi criado para avaliar o fluxo e a identidade visual do MVP. Valores e cenários são demonstrativos. Não utilize seus resultados como propostas oficiais antes de validar as regras com a EJA e implementar autenticação, banco de dados e controles de acesso.</p>${button("Fechar","close-modal","secondary full")}`)
}
document.addEventListener("submit",e=>{
 e.preventDefault();let form=e.target,fd=new FormData(form);
 if(form.id==="login-form"){finishLogin(form);return}
 if(form.id==="contract-upload-form"){uploadContract(form);return}
 if(form.id==="new-project-form"){let m=state.models.find(x=>x.id===fd.get("model"));if(!m)return;let p={id:uid(),name:String(fd.get("name")).trim(),client:String(fd.get("client")).trim(),serviceId:m.id,serviceName:m.name,modelVersion:m.version,status:"Em orçamento",created:now(),projectDate:String(fd.get("projectDate")||calendarISO()),data:clone(m),history:[]};if(!p.name||!p.client){toast("Preencha o nome do projeto e do cliente.");return}state.projects.unshift(p);persist();closeModal();openProject(p.id);toast("Projeto criado com o modelo selecionado.")}
 if(form.id==="save-simulation-form"){let p=state.projects.find(x=>x.id===editing.id),name=String(fd.get("name")).trim();if(!name){toast("Informe o nome da simulação.");return}const tag=budgetTag(fd.get("budgetTag")),created=now();p.data=clone(editing.data);p.history.unshift({id:uid(),name,tag,created,...(isClosedTag(tag)?{closedAt:created}:{}),data:clone(editing.data)});persist();closeModal();render();toast(isClosedTag(tag)?"Orçamento fechado. A aba Contrato está liberada.":"Simulação salva no histórico do projeto.")}
 if(form.id==="budget-tag-form"){const p=state.projects.find(x=>x.id===editing.id),sim=p?.history.find(x=>x.id===fd.get("simulationId"));if(!sim)return;const wasClosed=isClosedTag(sim.tag);sim.tag=budgetTag(fd.get("budgetTag"));if(isClosedTag(sim.tag)){if(!wasClosed)sim.closedAt=now()}else delete sim.closedAt;persist();closeModal();render();toast(isClosedTag(sim.tag)?"Orçamento fechado. A aba Contrato está liberada.":"Etiqueta do orçamento atualizada.");return}
 if(form.id==="project-settings-form"){let p=state.projects.find(x=>x.id===editing.id);p.name=String(fd.get("name")).trim();p.client=String(fd.get("client")).trim();p.status=String(fd.get("status"));p.projectDate=String(fd.get("projectDate")||projectDateOf(p));persist();closeModal();render();toast("Informações do projeto atualizadas.")}
});
document.addEventListener("input",e=>{
 let el=e.target;if(el.id==="cnpj"){let raw=el.value.replace(/\D/g,"").slice(0,14),v=raw.slice(0,2);if(raw.length>2)v+="."+raw.slice(2,5);if(raw.length>5)v+="."+raw.slice(5,8);if(raw.length>8)v+="/"+raw.slice(8,12);if(raw.length>12)v+="-"+raw.slice(12,14);el.value=v;return}
 if(el.id==="model-search"){modelQuery=el.value;$("#model-list").innerHTML=state.models.filter(m=>m.name.toLowerCase().includes(modelQuery.toLowerCase())).map(modelCard).join("")||'<div class="card empty"><strong>Nenhum modelo encontrado</strong></div>';return}
 if(el.id==="project-search"){query=el.value;$("#project-list").innerHTML=projectRows(state.projects.filter(p=>(p.name+" "+p.client+" "+p.serviceName).toLowerCase().includes(query.toLowerCase())));return}
 if(!editing||el.disabled)return;let d=editing.data,k=el.dataset.data,value=el.type==="number"?Number(el.value):el.value;
 if(k){d[k]=value;if(k==="size"){d.sizeFactor=sizes[value];let f=document.querySelector('[data-data="sizeFactor"]');if(f)f.value=d.sizeFactor}refreshCalc()}
 if(el.dataset.stage!==undefined){d.stages[+el.dataset.stage][el.dataset.key]=value;refreshCalc()}
 if(el.dataset.expense!==undefined){d.expenses[+el.dataset.expense][el.dataset.key]=value;refreshCalc()}
});
document.addEventListener("change",e=>{if(e.target.tagName==="SELECT")e.target.dispatchEvent(new Event("input",{bubbles:true}))});
document.addEventListener("click",e=>{
 let b=e.target.closest("[data-action]");if(!b){if(e.target.classList.contains("overlay"))closeModal();return}
 let a=b.dataset.action,id=b.dataset.id;
 if(a==="role"){role=b.dataset.role;$("#role-admin").classList.toggle("active",role==="admin");$("#role-consultor").classList.toggle("active",role==="consultor");return}
 if(a==="demo"){ $("#cnpj").value="00.000.000/0000-00";$("#email").value=role==="admin"?"admin@demo.example":"consultor@demo.example";$("#password").value="demo1234";toast("Dados fictícios preenchidos. Clique em entrar.");return}
 if(a==="next-tutorial"){if(onboarding===2)doneTutorial();else{onboarding++;render()}return}
 if(a==="prev-tutorial"){onboarding--;render();return}
 if(a==="skip-tutorial"){doneTutorial();return}
 if(a==="nav"){nav(b.dataset.view);return}
 if(a==="menu"){menu=!menu;render();return}
 if(a==="replay-opening"){menu=false;render();startOpening(true);return}
 if(a==="mascot-motion"){mascotMotionEnabled=!mascotMotionEnabled;safeSave("eja-mascot-motion-v1",mascotMotionEnabled);render();return}
 if(a==="logout"){safeSave("eja-demo-session",null);auth=null;editing=null;state=null;mode="login";menu=false;role="admin";render();return}
 if(a==="tutorial"){startTour();return}
 if(a==="close-modal"){closeModal();return}
 if(["account","access","help","privacy","terms"].includes(a)){menu=false;render();simpleModal(a);return}
 if(a==="new-project"){newProject(id);return}
 if(a==="open-project"){openProject(id);return}
 if(a==="new-model"&&admin()){editing={kind:"model",id:null,data:{...clone(defaultModel),id:"",name:"",description:"",stages:[{name:"Alinhamento inicial",days:1,extra:0,visits:0,commercial:0,km:0,materials:0}],expenses:[],version:1,orienter:""}};view="editor";render();window.scrollTo(0,0);return}
 if(a==="edit-model"){let m=state.models.find(x=>x.id===id);if(m){editing={kind:"model",id:m.id,data:clone(m)};view="editor";render();window.scrollTo(0,0)}return}
 if(a==="save-model"){saveModel();return}
 if(a==="project-tab"){projectTab=b.dataset.tab;render();return}
 if(a==="save-simulation"){simulationModal();return}
 if(a==="view-simulation"){simulationDetail(id);return}
 if(a==="restore-simulation"){let p=state.projects.find(x=>x.id===editing.id),s=p.history.find(x=>x.id===id);editing.data=clone(s.data);projectTab="simulacao";closeModal();render();window.scrollTo(0,0);toast("Parâmetros restaurados como novo cenário. Salve para criar uma versão.");return}
 if(a==="download-contract"){downloadContract(id);return}
 if(a==="project-settings"){let p=state.projects.find(x=>x.id===editing.id);modal("Editar projeto",`<form id="project-settings-form" class="stack"><label class="field"><span>Projeto</span><input name="name" value="${esc(p.name)}" required></label><label class="field"><span>Cliente</span><input name="client" value="${esc(p.client)}" required></label><label class="field"><span>Data do projeto</span><input type="date" name="projectDate" value="${esc(projectDateOf(p))}" required></label><label class="field"><span>Etapa do projeto</span><select name="status">${["Em orçamento","Proposta enviada","Concluído"].map(x=>'<option '+(p.status===x?"selected":"")+'>'+x+'</option>').join("")}</select></label><div class="form-actions">${button("Cancelar","close-modal","secondary")}<button class="btn" type="submit">Salvar alterações</button></div></form>`);return}
 if(!editing||editing.kind==="model"&&!admin())return;
 if(a==="add-stage"){editing.data.stages.push({name:"Nova etapa",days:1,extra:0,visits:0,commercial:0,km:0,materials:0});render();return}
 if(a==="remove-stage"){if(editing.data.stages.length<=1){toast("Mantenha pelo menos uma etapa no serviço.");return}editing.data.stages.splice(+b.dataset.index,1);render();return}
 if(a==="add-expense"){editing.data.expenses.push({label:"Novo fator",qty:1,unit:0});render();return}
 if(a==="remove-expense"){editing.data.expenses.splice(+b.dataset.index,1);render();return}
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if($("#modal-root").innerHTML)closeModal();else if(menu){menu=false;render()}}});
// Motion is progressive enhancement: never block logical interactions or move calculator inputs.
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let motionFrame=0,revealObserver=null,motionRoute="",aboutHero=null;
let filmObserver=null,activeFilm=null;
let mascotMotionEnabled=safeLoad("eja-mascot-motion-v1",true);
const openingAudio=$("#opening-audio"),splash=$("#splash"),splashEnter=$("#splash-enter");
let splashTimer=0,splashStartTimer=0,openingGeneration=0,openingActive=false;
function syncHeroFilm(){
 const next=$("#miner-film");
 if(activeFilm!==next){filmObserver?.disconnect();filmObserver=null;if(activeFilm){activeFilm.pause();activeFilm.removeAttribute("src");activeFilm.querySelectorAll("source").forEach(source=>source.removeAttribute("src"));activeFilm.load()}activeFilm=next;}
 if(!next)return;
 const wrap=next.closest(".hero-film"),allowed=mascotMotionEnabled&&!reducedMotion.matches&&!tour;
 if(!allowed){filmObserver?.disconnect();filmObserver=null;next.pause();wrap.classList.remove("is-playing");if(next.dataset.loaded){next.querySelectorAll("source").forEach(source=>source.removeAttribute("src"));delete next.dataset.loaded;next.load()}return}
 if(filmObserver)return;
 next.muted=true;
 const play=()=>{
   if(next!==activeFilm||document.hidden||openingActive||!mascotMotionEnabled||reducedMotion.matches||tour)return;
   if(!next.dataset.loaded){next.querySelectorAll("source").forEach(source=>source.src=source.dataset.src);next.dataset.loaded="true";next.load()}
   next.play().then(()=>{if(next.isConnected&&!next.paused)wrap.classList.add("is-playing")}).catch(()=>wrap.classList.remove("is-playing"));
 };
 if(!next.dataset.bound){next.dataset.bound="true";next.addEventListener("playing",()=>wrap.classList.add("is-playing"));next.addEventListener("error",()=>wrap.classList.remove("is-playing"));}
 if("IntersectionObserver" in window){
   filmObserver=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)play();else next.pause()},{threshold:.12});filmObserver.observe(wrap);
 }else play();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)activeFilm?.pause();else{filmObserver?.disconnect();filmObserver=null;syncHeroFilm()}});
function endOpening(){
 clearTimeout(splashTimer);clearTimeout(splashStartTimer);openingGeneration++;openingActive=false;splash.hidden=true;openingAudio.pause();
 ["#app","#modal-root","#tour-layer"].forEach(sel=>{const el=$(sel);if(el)el.inert=false});
 filmObserver?.disconnect();filmObserver=null;syncHeroFilm();
 if(tour)requestAnimationFrame(paintTour);
}
function startOpening(manual=false){
 if(!splash)return;
 clearTimeout(splashTimer);clearTimeout(splashStartTimer);
 const generation=++openingGeneration;
 openingActive=true;splash.hidden=false;splashEnter.hidden=true;
 activeFilm?.pause();
 ["#app","#modal-root","#tour-layer"].forEach(sel=>{const el=$(sel);if(el)el.inert=true});
 splash.classList.remove("splash-running","splash-needs-gesture");splash.classList.add("splash-pending");
 openingAudio.pause();try{openingAudio.currentTime=0}catch{}openingAudio.volume=1;openingAudio.muted=false;
 let started=false;
 const begin=()=>{if(started||generation!==openingGeneration)return;started=true;clearTimeout(splashStartTimer);splashEnter.hidden=true;splash.classList.remove("splash-pending","splash-needs-gesture","splash-running");void splash.offsetWidth;splash.classList.add("splash-running");splashTimer=setTimeout(endOpening,6000)};
 const blocked=()=>{
  clearTimeout(splashStartTimer);splash.classList.remove("splash-pending","splash-running");splash.classList.add("splash-needs-gesture");splashEnter.hidden=false;splashEnter.focus({preventScroll:true});
 };
 // Try autoplay immediately. If a browser requires a trusted gesture, offer
 // only a single entry action (not a sound choice), then run the full sequence.
 if(manual){openingAudio.play().catch(()=>{});begin();return}
 splashStartTimer=setTimeout(begin,1200);
 openingAudio.play().then(begin).catch(error=>{if(generation!==openingGeneration||started)return;if(error?.name==="NotAllowedError")blocked();else begin()});
}
splashEnter?.addEventListener("click",()=>startOpening(true));

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
function updateParallax(){
 motionFrame=0;
 if(!aboutHero?.isConnected)return;
 const distance=reducedMotion.matches||tour?0:clamp(window.scrollY,0,aboutHero.offsetHeight);
 aboutHero.style.setProperty("--parallax-back",`${distance*.22}px`);
 aboutHero.style.setProperty("--parallax-mid",`${distance*.135}px`);
 aboutHero.style.setProperty("--parallax-front",`${distance*.055}px`);
}
function queueParallax(){if(aboutHero?.isConnected&&!motionFrame)motionFrame=requestAnimationFrame(updateParallax)}
function animateIn(node,distance=12,duration=340){
 if(!node||reducedMotion.matches||tour||!node.animate)return;
 node.animate([{opacity:.22,transform:`translateY(${distance}px)`},{opacity:1,transform:"translateY(0)"}],{duration,easing:"cubic-bezier(.22,1,.36,1)"});
}
function syncMotion(){
 syncHeroFilm();
 revealObserver?.disconnect();revealObserver=null;
 aboutHero=document.querySelector(".about-page .hero");
 const route=mode+":"+view+(view==="project"?":"+projectTab:"");
 const changed=route!==motionRoute;motionRoute=route;
 queueParallax();
 if(reducedMotion.matches||tour)return;
 if(changed){
   animateIn(document.querySelector("#main > .pagehead"),8,240);
   animateIn(document.querySelector(".about-page .hero-content"),12,420);
   const content=document.querySelector("#main > .stats, #main > .service-grid, #main > .compare-grid");
   if(content)animateIn(content,7,260);
 }
 if(aboutHero&&changed&&"IntersectionObserver" in window){
   revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){animateIn(entry.target,20,450);revealObserver?.unobserve(entry.target)}}},{threshold:.14});
   document.querySelectorAll(".about-reveal").forEach(node=>revealObserver.observe(node));
 }
}
window.addEventListener("scroll",queueParallax,{passive:true});
window.addEventListener("resize",queueParallax,{passive:true});
reducedMotion.addEventListener?.("change",()=>{syncMotion();queueParallax()});
// A short ripple is independent of content and cannot intercept clicks.
function buttonMotion(e){
 if(reducedMotion.matches)return;
 const button=e.target.closest?.("button");
 if(!button||button.disabled||button.getAttribute("aria-disabled")==="true")return;
 if(tour&&!button.closest(".tour-guide")&&!document.querySelector(tourSteps[tour.step].selector)?.contains(button))return;
 const rect=button.getBoundingClientRect();if(!rect.width||!rect.height)return;
 button.animate?.([{scale:".975"},{scale:"1.016",offset:.55},{scale:"1"}],{duration:230,easing:"cubic-bezier(.22,1,.36,1)"});
 const x=e.detail?clamp(e.clientX-rect.left,0,rect.width):rect.width/2;
 const y=e.detail?clamp(e.clientY-rect.top,0,rect.height):rect.height/2;
 const radius=Math.hypot(Math.max(x,rect.width-x),Math.max(y,rect.height-y));
 const computed=getComputedStyle(button),clip=document.createElement("span"),wave=document.createElement("span");
 clip.className="button-ripple-clip";clip.setAttribute("aria-hidden","true");
 Object.assign(clip.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",borderRadius:computed.borderRadius,color:computed.color});
 wave.className="button-ripple-wave";Object.assign(wave.style,{left:x+"px",top:y+"px",width:radius*2+"px",height:radius*2+"px"});
 clip.append(wave);document.body.append(clip);
 const cleanup=()=>clip.remove();
 const animation=wave.animate?.([{transform:"translate(-50%,-50%) scale(.05)",opacity:.25},{transform:"translate(-50%,-50%) scale(1)",opacity:0}],{duration:340,easing:"cubic-bezier(.16,.8,.3,1)"});
 if(animation)animation.finished.then(cleanup,cleanup);else setTimeout(cleanup,340);
 requestAnimationFrame(()=>{
   if(tour||(document.querySelector("#modal-root .modal")&&!button.closest("#modal-root"))){cleanup();return}
   if(button.isConnected)return;
   // Navigation rerenders its controls; keep the press feedback on the replacement.
   const next=button.dataset.view?document.querySelector('.navtab[data-view="'+CSS.escape(button.dataset.view)+'"]'):
     button.dataset.tab?document.querySelector('.tabs-inline [data-tab="'+CSS.escape(button.dataset.tab)+'"]'):null;
   if(!next){cleanup();return}
   const r=next.getBoundingClientRect(), style=getComputedStyle(next);
   Object.assign(clip.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px",borderRadius:style.borderRadius,color:style.color});
   Object.assign(wave.style,{left:r.width/2+"px",top:r.height/2+"px",width:Math.hypot(r.width,r.height)+"px",height:Math.hypot(r.width,r.height)+"px"});
 });
}
// Pointer press is handled by CSS; click handles both pointer and keyboard activation.
document.addEventListener("click",buttonMotion,true);
render();
// Initial autoplay is non-blocking; the splash always closes on schedule.
startOpening();
