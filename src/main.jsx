import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import Papa from 'papaparse'
import {Orbit,ChartNoAxesCombined,Users,SlidersHorizontal,Megaphone,ArrowUpRight,Upload,Printer,Search,Copy} from 'lucide-react'

const tabs = [['Overview',ChartNoAxesCombined],['Leads',Users],['Simulator',SlidersHorizontal],['Campaigns',Megaphone]]
const channels = ['Search','Social','Referral','Email']
const money = n => '₹'+Math.round(n).toLocaleString('en-IN')
const percent = n => (100*n).toFixed(1)+'%'
const sum = (list,fn) => list.reduce((s,r)=>s+fn(r),0)
const revenue = list => sum(list,r=>r.amount*r.p)
const priority = r => r.p>=.65?'High':r.p>=.35?'Medium':'Low'
const action = r => r.demo?'Arrange a demo':r.p>=.65?'Offer a call':'Share a guide'
const fields=['id','channel','hours','visits','demo','amount']
function parse(text){
 const {data,errors,meta}=Papa.parse(text.trim(),{header:true,skipEmptyLines:'greedy'})
 if(errors.length || meta.fields.join()!==fields.join() || data.length<1 || data.length>250 ||
    new Set(data.map(r=>r.id)).size!==data.length) throw Error('Use the sample columns and 1–250 distinct IDs.')
 return data.map(row=>{
   for(const field of fields.slice(2)){
     if(!/^\d+(\.\d+)?$/.test(row[field]))throw Error('Check the numeric cells in your CSV.')
     row[field]=Number(row[field])
   }
   return row
 })
}
async function score(rows){
 const res=await fetch('/api/score',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(rows)})
 if(!res.ok)throw Error(res.status===422?'Invalid lead. Check ID, channel and numeric limits in the sample guide.':'Scoring unavailable. Please retry.')
 return (await res.json()).sort((a,b)=>b.p-a.p)
}
function App(){
 const [tab,go]=useState('Overview'),[rows,setRows]=useState([]),[selected,pick]=useState(''),[query,search]=useState('')
 const [error,warn]=useState(''),[busy,loading]=useState(false),[metrics,setMetrics]=useState(null)
 const [hours,setHours]=useState(2),[scenario,setScenario]=useState(null),[channel,choose]=useState('Search')
 const [copied,copyStatus]=useState('')
 async function load(file){
  loading(true);warn('')
  try{
   if(file && file.size>100000)throw Error('Choose a CSV below 100 KB.')
   const text=file?await file.text():await (await fetch('/sample.csv')).text()
   const results=await score(parse(text))
   setRows(results);pick(results[0].id);search('');setScenario(null);choose(results[0].channel)
  }catch(e){warn(e.message)}finally{loading(false)}
 }
 useEffect(()=>{load();fetch('/api/metrics').then(r=>r.json()).then(setMetrics).catch(()=>warn('Metrics unavailable'))},[])
 async function simulate(){
  loading(true);warn('')
  try{
   const changes=rows.map(({reasons,p,...r})=>({...r,hours:Math.min(hours,r.hours)}))
   setScenario(await score(changes))
  }catch(e){warn(e.message)}finally{loading(false)}
 }
 async function copy(text){
  try{await navigator.clipboard.writeText(text);copyStatus('Copied')}catch{copyStatus('Select and copy the text manually.')}
  setTimeout(()=>copyStatus(''),1800)
 }
 const lead=rows.find(r=>r.id===selected)
 const groups=channels.map(name=>({name,list:rows.filter(r=>r.channel===name)}))
 const segment=rows.filter(r=>r.channel===channel)
 const visible=rows.filter(r=>[r.id,r.channel,priority(r)].join(' ').toLowerCase().includes(query.toLowerCase()))
 const draft=lead && ('Hi, thanks for your interest. '+(lead.demo?'You requested a demo. Which time works best for you?':lead.p>=.65?'Would a short call this week help you compare options?':'Would you like a short guide to the available options?'))
 const campaign={Search:'Choosing between options? Get our comparison guide and decide which features matter to you.',Social:'See how the product works in a short walkthrough. Reply if you would like the link.',Email:'Still have questions? Reply with your top priority and we can recommend a starting point.',Referral:'Thanks for the introduction. Would you like a quick tour tailored to your goals?'}[channel]
 return <><header><strong><Orbit size={30}/> LeadNova AI</strong><nav>{tabs.map(([name,Icon])=><button key={name} className={name===tab?'active':''} onClick={()=>{go(name);search('')}}><Icon size={17}/>{name}</button>)}</nav><small>● &nbsp; Demo workspace</small></header>
 <main><div className="flex justify-between items-center flex-wrap gap-3"><div><small>SALES INTELLIGENCE</small><h1>{tab==='Overview'?'Pipeline overview':tab}</h1></div>
 <button className="primary" onClick={()=>window.print()}><Printer size={17}/>Print / save PDF</button></div>
 {error&&<p role="alert">{error} <button onClick={()=>load()}>Reload sample</button></p>}
 {busy&&<p>Scoring…</p>}
 {lead&&<>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[['Active leads',rows.length],['High priority',rows.filter(r=>r.p>=.65).length],['Mean score',percent(sum(rows,r=>r.p)/rows.length)],['Expected revenue',money(revenue(rows))]].map(([k,v])=><section key={k}><p>{k}</p><b className="big">{v}</b></section>)}</div>
 {tab==='Overview'&&<div className="grid md:grid-cols-2 gap-5"><section className="dark"><h2>Expected revenue by channel</h2><p>Deal value × estimated conversion probability</p>
 {groups.map(({name,list})=><div key={name} className="mt-5"><div className="flex justify-between"><span>{name} · {list.length}</span><b>{money(revenue(list))}</b></div><div className="track"><div style={{width:percent(revenue(list)/Math.max(1,...groups.map(g=>revenue(g.list))))}}/></div></div>)}</section>
 <section><h2>Next conversations</h2><p>Ranked by estimated likelihood of conversion</p>{rows.slice(0,5).map(r=><button className="line" key={r.id} onClick={()=>{pick(r.id);go('Leads')}}>{r.id} <span>{r.channel}</span><b>{percent(r.p)}</b><ArrowUpRight size={17}/></button>)}</section>
 {metrics&&<section className="md:col-span-2"><h2>Model performance</h2><p>1,000 synthetic holdout records · 50% classification threshold</p><div className="flex flex-wrap gap-6 mt-4">{['accuracy','precision','recall','auc'].map(k=><b key={k}>{k==='auc'?'ROC AUC '+metrics.auc.toFixed(3):k+' '+percent(metrics[k])}</b>)}</div></section>}</div>}
 {tab==='Leads'&&<><section><div className="flex gap-4 flex-wrap items-center"><Search size={18}/><input placeholder="ID, channel or priority" value={query} onChange={e=>search(e.target.value)}/><a href="/sample.csv" download>Sample CSV</a><label className="btn"><Upload size={16}/>Import mock CSV<input hidden type="file" disabled={busy} accept=".csv" onChange={e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value=''}}/></label></div>
 <p>Use fictional records only. Import replaces this session’s queue. Hours 0–72 · visits 1–9 · demo 0/1 · whole rupees 1–10,000,000.</p></section>
 <div className="grid md:grid-cols-2 gap-5"><section className="queue"><h2>{visible.length} matching leads</h2>{visible.map(r=><button key={r.id} onClick={()=>pick(r.id)} className={'line '+(r===lead?'active':'')}>{r.id}<span>{r.channel}</span><b>{percent(r.p)}</b>{priority(r)}</button>)}</section>
 <section><small>SELECTED LEAD · {lead.id}</small><h2>{action(lead)} · {percent(lead.p)}</h2><p>{lead.channel} · {money(lead.amount)} potential value</p><h3>Top three signals</h3>
 {lead.reasons.map(([label,value])=><div className="line" key={label}>{label}<b>{value>=0?'+':''}{value.toFixed(2)}</b></div>)}
 <p>Log-odds contributions relative to the training average.</p><h3>Follow-up draft</h3><blockquote>{draft}</blockquote><button onClick={()=>copy(draft)}><Copy size={16}/>{copied||'Copy draft'}</button></section></div></>}
 {tab==='Simulator'&&<section><h2>What if the team replied sooner?</h2><p>Cap first-response time across the current queue. Faster replies stay as recorded.</p><h3>Maximum response time · {hours} hours</h3>
 <input aria-label="Maximum response time" className="w-full my-5" disabled={busy} type="range" min="0.5" max="72" step=".5" value={hours} onChange={e=>{setHours(+e.target.value);setScenario(null)}}/>
 <button className="primary" disabled={busy} onClick={simulate}>Run scenario</button>
 {scenario&&<div className="grid md:grid-cols-3 gap-4 mt-5">{[['Current',rows],['Simulated',scenario]].map(([name,list])=><section key={name}><p>{name}</p><b className="big">{money(revenue(list))}</b><p>{percent(sum(list,r=>r.p)/list.length)} mean score</p></section>)}<section className="dark"><p>Estimated difference</p><b className="big">{money(revenue(scenario)-revenue(rows))}</b><p>{rows.filter(r=>r.hours>hours).length} response times changed</p></section></div>}
 <p>Model sensitivity only. A faster response may correlate with other factors. Test the policy before forecasting actual gains.</p></section>}
 {tab==='Campaigns'&&<section><h2>Plan a channel campaign</h2><div className="flex flex-wrap gap-2 my-5">{groups.map(g=><button key={g.name} disabled={!g.list.length} className={channel===g.name?'active':''} onClick={()=>choose(g.name)}>{g.name} · {g.list.length}</button>)}</div>
 <section className="dark"><small>{channel.toUpperCase()} AUDIENCE</small><h2>{segment.filter(r=>r.demo).length>segment.length/2?'Demo scheduling':'Product discovery'}</h2><p>{segment.length} leads · {money(revenue(segment))} expected value</p></section><h3>Suggested message</h3><blockquote>{campaign}</blockquote><button onClick={()=>copy(campaign)}><Copy size={16}/>{copied||'Copy campaign'}</button><p>Template draft for review. No messages are sent.</p></section>}
 </>}<footer>LeadNova AI   /   Synthetic data demo   ·   Session only   ·   Estimates are uncertain</footer></main></>
}
createRoot(document.getElementById('root')).render(<App/>)
