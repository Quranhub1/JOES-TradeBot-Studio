const bots=[{id:"trend",name:"Trend Following",level:"BEGINNER",symbol:"↗",description:"Rule-based trend signals with configurable moving-average periods."},{id:"mean",name:"Mean Reversion",level:"INTERMEDIATE",symbol:"⌁",description:"Identifies potential price deviations around a statistical baseline."},{id:"breakout",name:"Breakout Monitor",level:"ADVANCED",symbol:"⟁",description:"Monitors defined price ranges and flags potential breakout conditions."}];
let selectedBot=null,billing="monthly",currentUserId=null,customerDeployments=[],customerLicenses=[],syncGeneration=0,paperAccountId=null;const $=s=>document.querySelector(s);
const supabaseClient=()=>window.JOES_SUPABASE_CLIENT||null;

const engineBase=(window.JOES_ENGINE_API_URL||"").replace(/\/$/,"");
function setEngineMessage(message){const node=$("#market-result");if(node)node.textContent=message;}
function renderProviderStatus(items){
 const root=$("#provider-status");if(!root)return;root.replaceChildren();
 for(const item of items){
  const card=document.createElement("article");card.className="provider-card";
  const name=document.createElement("b");name.textContent=item.name;
  const market=document.createElement("span");market.textContent="Market data: "+item.market_data.replaceAll("_"," ");
  const account=document.createElement("span");account.textContent="Account: "+item.account_access.replaceAll("_"," ");
  const orders=document.createElement("span");orders.textContent="Orders: "+item.order_execution;
  const note=document.createElement("small");note.textContent=item.requirement;
  card.append(name,market,account,orders,note);root.append(card);
 }
}
async function loadEngineStatus(){
 const state=$("#engine-state"),detail=$("#engine-detail"),root=$("#provider-status");
 if(!engineBase){if(state)state.textContent="Not deployed";if(detail)detail.textContent="Set the ENGINE_API_URL GitHub Actions secret after deploying the engine service.";if(root)root.innerHTML='<div class="notice">No engine endpoint is configured. No connection is being simulated.</div>';return;}
 if(state)state.textContent="Connecting…";
 try{
  const health=await fetch(engineBase+"/health",{headers:{Accept:"application/json"}});
  if(!health.ok)throw new Error("Engine health check returned HTTP "+health.status);
  const data=await health.json();
  const response=await fetch(engineBase+"/v1/providers",{headers:{Accept:"application/json"}});
  if(!response.ok)throw new Error("Provider status returned HTTP "+response.status);
  const providers=await response.json();
  if(state)state.textContent="Connected";
  if(detail)detail.textContent=data.service+" · API reachable · order execution "+data.execution;
  renderProviderStatus(providers.providers||[]);
 }catch(error){if(state)state.textContent="Connection failed";if(detail)detail.textContent=error.message;if(root)root.innerHTML='<div class="notice">Engine status could not be retrieved. Check the service URL and availability.</div>';}
}
async function requestMarketData(){
 const provider=$("#market-provider").value,symbol=$("#market-symbol").value.trim(),result=$("#market-result");
 if(!symbol){setEngineMessage("Enter a market symbol.");return;}
 if(!engineBase){setEngineMessage("Engine is not deployed or configured. No market data has been fabricated.");return;}
 result.textContent="Requesting ticker from "+provider+"…";
 try{
  const query=new URLSearchParams({symbol});
  const response=await fetch(engineBase+"/v1/market/"+encodeURIComponent(provider)+"/ticker?"+query.toString(),{headers:{Accept:"application/json"}});
  const data=await response.json();if(!response.ok)throw new Error(data.detail||"Market-data request failed.");
  result.textContent=JSON.stringify(data,null,2);
 }catch(error){result.textContent="Market-data request failed: "+error.message;}
}
async function evaluateLiveStrategy(){
 const provider=$("#market-provider").value,symbol=$("#market-symbol").value.trim(),timeframe=$("#market-timeframe").value,strategy=$("#market-strategy").value,result=$("#market-result");
 if(!symbol){setEngineMessage("Enter a market symbol.");return;}
 if(!engineBase){setEngineMessage("Engine is not deployed or configured. No signal has been fabricated.");return;}
 const definitions={
  trend:{path:"sma-crossover",body:{fast_period:20,slow_period:50},description:"SMA 20/50 trend"},
  mean:{path:"mean-reversion",body:{period:20,deviations:2},description:"Bollinger 20/2 mean reversion"},
  breakout:{path:"breakout",body:{lookback_period:20},description:"20-candle range breakout"}
 };
 const selected=definitions[strategy]||definitions.trend;
 result.textContent="Fetching real exchange candles and evaluating "+selected.description+"…";
 try{
  const response=await fetch(engineBase+"/v1/strategies/"+selected.path+"/evaluate",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({provider,symbol,timeframe,...selected.body})});
  const data=await response.json();if(!response.ok)throw new Error(data.detail||"Strategy evaluation failed.");
  result.textContent=JSON.stringify(data,null,2);
 }catch(error){result.textContent="Strategy evaluation failed: "+error.message;}
}
$("#refresh-engine")?.addEventListener("click",loadEngineStatus);
$("#load-market")?.addEventListener("click",requestMarketData);
$("#evaluate-strategy")?.addEventListener("click",evaluateLiveStrategy);

async function paperApi(path,options={}){
 const client=supabaseClient();if(!client)throw new Error('Account connection is unavailable. Sign in again.');
 const {data,error}=await client.auth.getSession();if(error)throw error;
 const token=data?.session?.access_token;if(!token)throw new Error('Sign in before using paper trading.');
 const response=await fetch(engineBase+path,{...options,headers:{'Content-Type':'application/json','Accept':'application/json','Authorization':'Bearer '+token,...(options.headers||{})}});
 const payload=await response.json().catch(()=>({}));if(!response.ok)throw new Error(payload.detail||'Paper trading request failed.');return payload;
}

function paperMessage(message,isError=false){const node=$("#paper-status");if(node){node.textContent=message;node.dataset.error=isError?'true':'false';}}

function renderPaperPositions(positions){
 const root=$("#paper-positions");if(!root)return;root.replaceChildren();
 if(!positions?.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No paper positions yet.';root.append(empty);return;}
 for(const position of positions){
  const card=document.createElement('article');card.className='paper-position';
  const heading=document.createElement('div');heading.className='paper-position-heading';
  const symbol=document.createElement('b');symbol.textContent=position.symbol+' · '+position.provider.toUpperCase();
  const status=document.createElement('span');status.className='license-status';status.textContent=position.status==='open'?'OPEN':'CLOSED';
  heading.append(symbol,status);card.append(heading);
  const details=document.createElement('p');details.textContent='Qty '+Number(position.quantity).toLocaleString(undefined,{maximumFractionDigits:8})+' · Entry function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 await refreshPaperAccount();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",paper:"Paper trading",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(position.entry_price).toFixed(4)+' · Stop function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(position.stop_loss).toFixed(4)+(position.take_profit?' · Target function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(position.take_profit).toFixed(4):'');card.append(details);
  if(position.status==='closed'){const pnl=document.createElement('p');pnl.textContent='Realized P/L: '+(Number(position.realized_pnl)>=0?'+':'')+'function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(position.realized_pnl).toFixed(2);card.append(pnl);}
  else{const close=document.createElement('button');close.type='button';close.className='text-button';close.textContent='Close at market';close.dataset.paperClose=position.id;card.append(close);}
  root.append(card);
 }
}

async function refreshPaperAccount(){
 const summary=$("#paper-account-summary"),create=$("#paper-create-form"),controls=$("#paper-trade-form");
 if(!currentUserId){paperAccountId=null;if(summary)summary.textContent='Sign in to create a private paper account.';if(create)create.hidden=true;if(controls)controls.hidden=true;renderPaperPositions([]);return;}
 if(!engineBase){paperMessage('Trading engine URL is not configured.',true);return;}
 try{
  const accounts=await paperApi('/v1/paper/accounts');
  if(!accounts.length){paperAccountId=null;if(summary)summary.textContent='No paper account exists yet. Create one to start a simulation.';if(create)create.hidden=false;if(controls)controls.hidden=true;renderPaperPositions([]);return;}
  paperAccountId=accounts[0].id;if(create)create.hidden=true;if(controls)controls.hidden=false;
  const data=await paperApi('/v1/paper/accounts/'+encodeURIComponent(paperAccountId));
  const account=data.account;
  if(summary)summary.textContent=account.name+' · Cash function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(account.cash_balance).toFixed(2)+' · Starting balance function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");+Number(account.starting_balance).toFixed(2)+' · Risk '+Number(account.max_risk_pct).toFixed(2)+'% / trade · Daily drawdown '+Number(account.max_daily_drawdown_pct).toFixed(2)+'% · Max positions '+account.max_open_positions;
  renderPaperPositions(data.positions||[]);paperMessage('Paper account synced. Quotes and fills use the selected public exchange ticker; no real orders are sent.');
 }catch(error){paperMessage(error.message,true);}
}

$("#paper-create-form")?.addEventListener('submit',async event=>{
 event.preventDefault();const button=$("#paper-create-button");button.disabled=true;paperMessage('Creating paper account…');
 try{await paperApi('/v1/paper/accounts',{method:'POST',body:JSON.stringify({name:$('#paper-account-name').value.trim()||'Paper account',starting_balance:Number($('#paper-starting-balance').value)})});await refreshPaperAccount();}
 catch(error){paperMessage(error.message,true);}finally{button.disabled=false;}
});

$("#paper-trade-form")?.addEventListener('submit',async event=>{
 event.preventDefault();if(!paperAccountId){paperMessage('Create or load a paper account first.',true);return;}
 const button=$("#paper-open-button");button.disabled=true;paperMessage('Fetching current market price and checking risk limits…');
 try{
  await paperApi('/v1/paper/accounts/'+encodeURIComponent(paperAccountId)+'/positions',{method:'POST',body:JSON.stringify({provider:$('#paper-provider').value,symbol:$('#paper-symbol').value.trim().toUpperCase(),quantity:Number($('#paper-quantity').value),stop_loss:Number($('#paper-stop').value),take_profit:$('#paper-take').value?Number($('#paper-take').value):null,client_order_id:crypto.randomUUID()})});
  await refreshPaperAccount();
 }catch(error){paperMessage(error.message,true);}finally{button.disabled=false;}
});

$("#paper-positions")?.addEventListener('click',async event=>{
 const button=event.target.closest('[data-paper-close]');if(!button||!paperAccountId)return;button.disabled=true;paperMessage('Fetching current market price and closing simulated position…');
 try{await paperApi('/v1/paper/accounts/'+encodeURIComponent(paperAccountId)+'/positions/'+encodeURIComponent(button.dataset.paperClose)+'/close',{method:'POST',body:'{}'});await refreshPaperAccount();}
 catch(error){paperMessage(error.message,true);button.disabled=false;}
});

$("#refresh-paper")?.addEventListener('click',refreshPaperAccount);
window.addEventListener('joes-auth-state',event=>{if(event.detail?.user)refreshPaperAccount();else refreshPaperAccount();});
function readGuestDeployments(){return [];}
function saveGuestDeployments(){/* Guest strategy persistence is intentionally disabled. */}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const [configs,licenses]=await Promise.all([
  client.from("bot_configs").select("id,name,strategy_key,market_symbol,timeframe,config").order("created_at",{ascending:false}),
  client.from("licenses").select("id,plan_key,purchase_type,status,starts_at,ends_at,created_at").order("created_at",{ascending:false})
 ]);
 if(generation!==syncGeneration||currentUserId!==user.id)return;
 if(configs.error){console.error("Could not load customer configurations:",configs.error.message);$("#deployment-list").innerHTML='<div class="notice">Your account is signed in, but configurations could not be loaded. Retry after checking the connection.</div>';}
 else customerDeployments=(configs.data||[]).map(row=>({id:row.id,bot:row.name,symbol:row.market_symbol,timeframe:row.timeframe,balance:Number(row.config?.balance)||10000,strategy:row.strategy_key}));
 if(licenses.error){console.error("Could not load customer licences:",licenses.error.message);$("#license-list").innerHTML='<div class="notice">Licence records could not be loaded. Refresh after checking your connection.</div>';}
 else customerLicenses=licenses.data||[];
 deployments();renderLicenses();
}
window.addEventListener("joes-auth-state",event=>{const user=event.detail?.user||null;syncCustomerData(user).catch(error=>console.error("Account data sync failed:",error));});
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Saved configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:[];$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Reference capital $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No saved configurations yet. Visit the bot marketplace to create one.</div>'}
$("#create-deployment").addEventListener("click",async()=>{if(!currentUserId){alert("Sign in before saving a strategy configuration.");return;}const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a reference capital between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Strategy configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}$("#risk-status").textContent="Risk enforcement is unavailable until a broker execution service is connected."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");