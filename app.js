const bots=[{id:"trend",name:"Trend Following",level:"BEGINNER",symbol:"↗",description:"Rule-based trend signals with configurable moving-average periods."},{id:"mean",name:"Mean Reversion",level:"INTERMEDIATE",symbol:"⌁",description:"Identifies potential price deviations around a statistical baseline."},{id:"breakout",name:"Breakout Monitor",level:"ADVANCED",symbol:"⟁",description:"Monitors defined price ranges and flags potential breakout conditions."}];
let selectedBot=null,billing="monthly",currentUserId=null,customerDeployments=[],customerLicenses=[],syncGeneration=0;const $=s=>document.querySelector(s);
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
 const provider=$("#market-provider").value,symbol=$("#market-symbol").value.trim(),timeframe=$("#market-timeframe").value,result=$("#market-result");
 if(!symbol){setEngineMessage("Enter a market symbol.");return;}
 if(!engineBase){setEngineMessage("Engine is not deployed or configured. No signal has been fabricated.");return;}
 result.textContent="Fetching real exchange candles and evaluating SMA 20/50…";
 try{
  const response=await fetch(engineBase+"/v1/strategies/sma-crossover/evaluate",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({provider,symbol,timeframe,fast_period:20,slow_period:50})});
  const data=await response.json();if(!response.ok)throw new Error(data.detail||"Strategy evaluation failed.");
  result.textContent=JSON.stringify(data,null,2);
 }catch(error){result.textContent="Strategy evaluation failed: "+error.message;}
}
$("#refresh-engine")?.addEventListener("click",loadEngineStatus);
$("#load-market")?.addEventListener("click",requestMarketData);
$("#evaluate-strategy")?.addEventListener("click",evaluateLiveStrategy);

const GUEST_DEPLOYMENTS_KEY="joes-guest-deployments";
function readGuestDeployments(){try{return JSON.parse(localStorage.getItem(GUEST_DEPLOYMENTS_KEY)||"[]");}catch{return [];}}
function saveGuestDeployments(list){localStorage.setItem(GUEST_DEPLOYMENTS_KEY,JSON.stringify(list));}
async function syncCustomerData(user){
 const generation=++syncGeneration;
 currentUserId=user?.id||null;
 customerDeployments=[];
 customerLicenses=[];
 deployments();
 renderLicenses();
 if(!user)return;
 const client=supabaseClient();if(!client)return;
 const profile={id:user.id,display_name:user.user_metadata?.display_name||user.email||null,updated_at:new Date().toISOString()};
 const profileResult=await client.from("profiles").upsert(profile,{onConflict:"id"});
 if(profileResult.error)console.warn("Profile sync failed:",profileResult.error.message);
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
function card(b){return `<article class="bot-card"><div class="bot-icon">${b.symbol}</div><span class="tag">${b.level}</span><h3>${b.name}</h3><p>${b.description}</p><div class="card-meta"><span>Paper configuration</span><button class="text-button" data-config="${b.id}">Configure ↗</button></div></article>`}
$("#featured").innerHTML=bots.map(card).join("");$("#market-grid").innerHTML=bots.map(card).join("");
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#page-title").textContent=({overview:"Overview",bots:"Bot marketplace",deployments:"My deployments",risk:"Risk controls",billing:"Plans & billing",settings:"Settings"})[name];window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
function openConfig(id){selectedBot=bots.find(b=>b.id===id);$("#modal-title").textContent=selectedBot.name;$("#modal-description").textContent=selectedBot.description;$("#modal").hidden=false}
document.addEventListener("click",e=>{const b=e.target.closest("[data-config]");if(b)openConfig(b.dataset.config)});
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true});
function renderLicenses(){const root=$("#license-list");if(!root)return;if(!currentUserId){root.innerHTML='<div class="notice">Sign in to view licences assigned to your account.</div>';return;}if(!customerLicenses.length){root.innerHTML='<div class="notice">No licences are assigned to this account yet. Checkout is not enabled, so plans cannot currently be purchased here.</div>';return;}root.innerHTML=customerLicenses.map(item=>{const plan=({starter:"Starter",professional:"Professional",business:"Business"})[item.plan_key]||"Unknown plan";const status=({active:"Active",pending:"Pending",past_due:"Payment overdue",canceled:"Canceled",expired:"Expired",refunded:"Refunded"})[item.status]||"Unknown";const end=item.ends_at?new Date(item.ends_at).toLocaleDateString():"No scheduled expiry";return `<article class="license-row"><div><b>${plan} · ${item.purchase_type==="lifetime"?"Lifetime":"Monthly"}</b><small>Licence ${String(item.id).slice(0,8)} · ${end}</small></div><span class="license-status" data-status="${item.status}">${status}</span></article>`}).join("")}
function deployments(){const list=currentUserId?customerDeployments:readGuestDeployments();$("#deployment-list").innerHTML=list.length?list.map(d=>`<article class="stats" style="margin:12px 0;display:flex;justify-content:space-between"><div><b>${d.bot}</b><small>${d.symbol} · ${d.timeframe} · Paper balance $ ${Number(d.balance).toLocaleString()}</small></div><button class="text-button" data-remove="${d.id}">Remove</button></article>`).join(""):'<div class="notice">No paper configurations yet. Visit the bot marketplace to configure a strategy.</div>'}
$("#create-deployment").addEventListener("click",async()=>{const symbol=$("#symbol").value.trim().toUpperCase(),balance=Number($("#balance").value);if(!symbol||balance<100||balance>1000000){alert("Enter a symbol and a paper balance between $100 and $1,000,000.");return}const timeframe=$("#timeframe").value;const addToList=id=>{const row={id,bot:selectedBot.name,symbol,timeframe,balance,strategy:selectedBot.id};if(currentUserId)customerDeployments=[row,...customerDeployments];else saveGuestDeployments([...readGuestDeployments(),row]);$("#modal").hidden=true;deployments();showView("deployments")};if(currentUserId){const ownerId=currentUserId,client=supabaseClient();if(!client){alert("Account connection is unavailable. Sign in again.");return;}const {data,error}=await client.from("bot_configs").insert({user_id:ownerId,name:selectedBot.name,strategy_key:selectedBot.id,market_symbol:symbol,timeframe,config:{balance}}).select("id").single();if(error){alert("Could not save this configuration to your account: "+error.message);return;}if(currentUserId!==ownerId)return;addToList(data.id);}else{addToList(Date.now())}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-remove]");if(!b)return;const id=b.dataset.remove;if(currentUserId){const ownerId=currentUserId,client=supabaseClient();const {error}=await client.from("bot_configs").delete().eq("id",id).eq("user_id",ownerId);if(error){alert("Could not remove this configuration: "+error.message);return;}if(currentUserId!==ownerId)return;customerDeployments=customerDeployments.filter(row=>String(row.id)!==id);}else{saveGuestDeployments(readGuestDeployments().filter(row=>String(row.id)!==id));}deployments()});
const plans=[{name:"Starter",monthly:19,lifetime:199,features:["1 bot licence","Paper configurations","Core parameters","Community support"]},{name:"Professional",monthly:49,lifetime:499,features:["Up to 3 bot licences","Advanced configuration","Performance reports (planned)","Priority support"],featured:true},{name:"Business",monthly:149,lifetime:1499,features:["Up to 10 bot licences","Team workspace (planned)","Custom strategy onboarding","Dedicated support"]}];
function pricing(){$("#pricing-grid").innerHTML=plans.map(p=>`<article class="pricing-card ${p.featured?"featured":""}"><div class="eyebrow">${p.featured?"MOST POPULAR":"LICENCE TIER"}</div><h3>${p.name}</h3><p>${p.name==="Starter"?"For individual exploration":p.name==="Professional"?"For independent traders":"For teams and trading businesses"}</p><div class="price">$ ${p[billing].toLocaleString()}<small> / ${billing==="monthly"?"month":"once"}</small></div><ul>${p.features.map(f=>`<li>${f}</li>`).join("")}</ul><button class="primary" data-plan="${p.name}">Select ${p.name}</button></article>`).join("")}
document.querySelectorAll("[data-billing]").forEach(b=>b.addEventListener("click",()=>{billing=b.dataset.billing;document.querySelectorAll("[data-billing]").forEach(x=>x.classList.toggle("selected",x===b));pricing()}));
$("#pricing-grid").addEventListener("click",async e=>{const b=e.target.closest("[data-plan]");if(!b)return;if(!currentUserId){alert("Sign in before starting checkout.");return;}const client=supabaseClient();if(!client){alert("Payment checkout is not configured yet.");return;}const button=b;b.disabled=true;button.textContent="Opening secure checkout…";try{const {data,error}=await client.functions.invoke("create-checkout-session",{body:{planKey:b.dataset.plan.toLowerCase(),purchaseType:billing}});if(error)throw error;if(!data?.url)throw new Error(data?.error||"Checkout URL was not returned.");window.location.assign(data.url);}catch(error){console.error("Checkout could not be started:",error);alert(error.message||"Checkout is not available yet. Try again later.");button.disabled=false;button.textContent="Select "+b.dataset.plan;}});
$("#risk-slider").addEventListener("input",e=>$("#risk-value").textContent=Number(e.target.value).toFixed(2));
$("#save-risk").addEventListener("click",()=>{const s={risk:Number($("#risk-slider").value),drawdown:Number($("#drawdown").value),positions:Number($("#positions").value)};if(s.drawdown<1||s.drawdown>20||s.positions<1||s.positions>10){$("#risk-status").textContent="Enter drawdown 1–20% and positions 1–10.";return}localStorage.setItem("joes-risk-settings",JSON.stringify(s));$("#risk-status").textContent="Paper settings saved in this browser."});
pricing();deployments();renderLicenses();loadEngineStatus();
const checkoutResult=new URLSearchParams(window.location.search).get("checkout");
if(checkoutResult==="success")alert("Checkout returned. Your licence will appear only after the payment webhook verifies the transaction.");
if(checkoutResult==="cancelled")alert("Checkout was cancelled. No licence was activated.");