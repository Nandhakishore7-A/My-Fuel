'use client'
import {useState,useEffect,useRef,type CSSProperties} from 'react'
import {ArrowLeft,ArrowRight,ShoppingBag,ChefHat,X,Minus,Plus,Flame,Utensils,Clock3,Check,Pencil,Trash2,Menu,ChevronRight,ConciergeBell,ReceiptText} from 'lucide-react'
import {dishes,photos,progress,cost,options,spices,portions,extras,colors,type Food,type Line} from './menu'
type Bag=Line&{name:string,photo:string}
const blank:Line={id:'',qty:1,portion:0,spice:1,addons:[],price:0}
const money=(n:number)=>'₹'+n
function Qty({q,set}:{q:number,set:(n:number)=>void}){return <div className="qty"><button aria-label="Decrease quantity" disabled={q<=1} onClick={()=>set(q-1)}><Minus/></button>{q}<button aria-label="Increase quantity" disabled={q>=20} onClick={()=>set(q+1)}><Plus/></button></div>}

const editing=location.hash==='#editor'
let draft=null
async function request(body){
 if(body instanceof Blob){return {photo:await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(body)})}}
 if(body?.action==='menu'){draft=body.menu;sessionStorage.setItem('myfuel-draft',JSON.stringify(draft))}
 if(editing&&!draft)draft=JSON.parse(sessionStorage.getItem('myfuel-draft')||'null')
 const menu=draft||await fetch('./menu.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>dishes)
 return {owner:editing,revision:1,signed:false,menu,tickets:[]}
}
export default function Home(){
 const [menu,setMenu]=useState<Food[]>(dishes),[revision,rev]=useState(0),[owner,own]=useState(false),[signed,sign]=useState(false),[tickets,list]=useState<any[]>([]),[connection,offline]=useState(false)
 const [id,select]=useState(''),[line,change]=useState(blank),[bag,save]=useState<Bag[]>([]),[screen,view]=useState(''),[edit,modify]=useState<Food|null>(null),[error,warn]=useState(''),[busy,wait]=useState(false),[done,confirm]=useState('')
 const staff=['Kitchen','Incoming','Edit dish'].includes(screen)
 const serial=useRef(0),token=useRef(''),start=useRef(0),dialog=useRef<HTMLDialogElement>(null)
 async function sync(all=staff){
 const n=++serial.current
 try{const data=await request(undefined,all)
 if(n!==serial.current)return
 setMenu(data.menu);rev(data.revision);own(data.owner);sign(data.signed);list(data.tickets);offline(false)
 }catch{if(n===serial.current)offline(true)}
 }
 useEffect(()=>{sync();const t=setInterval(()=>{if(!document.hidden)sync()},6500);return ()=>{clearInterval(t);serial.current++}},[staff])
 useEffect(()=>{try{save(JSON.parse(localStorage.getItem('myfuel-pages-v1')||'[]'))}catch{}
 },[])
 useEffect(()=>{if(revision && !window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.getElementById('motion')){
 const s=document.createElement('script');s.id='motion';s.src='./motion.js';document.body.appendChild(s)
 }},[!!revision])
 function store(a:Bag[]){save(a);try{localStorage.setItem('myfuel-pages-v1',JSON.stringify(a))}catch{}}
 function open(s=''){warn('');confirm('');view(s);if(s==='Checkout'||s==='Reserve a table')token.current=crypto.randomUUID()}
 useEffect(()=>{if(screen){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}else dialog.current?.close()},[screen])
 const available=(revision?menu:[]).filter(d=>d.available), index=Math.max(0,available.findIndex(d=>d.id===id)), d=available[index], c=colors[d?.color||0]
 const l=d&&line.id===d.id?line:{...blank,id:d?.id}
 const update=(a:Partial<Line>)=>change({...l,...a})
 function pick(i:number){select(available[(i+available.length)%available.length].id);change(blank);open()}
 const total=bag.reduce((a,b)=>a+b.qty*b.price,0),count=bag.reduce((a,b)=>a+b.qty,0)
 const stale=(b:Bag)=>!available.some(f=>f.id===b.id&&b.price===cost(f,b)&&b.name===f.name&&!(f.veg&&b.addons.includes(1)))
 function add(){
 const item={...l,price:cost(d,l),photo:d.photo,name:d.name}
 const ix=bag.findIndex(b=>b.id===d.id&&b.name===d.name&&b.price===item.price&&options(b)===options(l)&&b.qty+l.qty<=20)
 store(ix<0?[...bag,item]:bag.map((b,j)=>j===ix?{...b,qty:b.qty+l.qty}:b));change(blank);open('Your bag')
 }
 async function send(data:any,next?:string){
 if(busy)return
 wait(true);warn('')
 try{const r=await request(data)
 if(r.photo&&edit)modify({...edit,photo:r.photo})
 if(data.action==='pickup')store([])
 await sync()
 if(next)open(next)
 if(data.id&&next==='My orders')confirm(data.action==='table'?'Table request sent. Wait for confirmation.':'Order received. Pay at pickup.')
 }catch(e:any){warn(e.message);await sync()}finally{wait(false)}
 }
 function publish(a:Food[],next?:string){send({action:'menu',menu:a,revision},next)}
 function editor(f?:Food){modify(f||{...dishes[0],id:crypto.randomUUID(),name:'',desc:'',price:0,veg:false});open('Edit dish')}
 async function photo(file?:File){
 if(!file||!edit)return
 try{const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),k=Math.min(1,1200/Math.max(bitmap.width,bitmap.height))
 canvas.width=bitmap.width*k;canvas.height=bitmap.height*k;canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 canvas.toBlob(blob=>blob?send(blob):warn('Choose another image.'),'image/webp',0.9)
 }catch{warn('Choose a JPG, PNG or WebP.')}}
 const parts=d?.name.split(' ')||[],last=parts.pop()
 const nav=<><button onClick={()=>open('Menu')}>Menu</button><button onClick={()=>pick((index+1)%Math.max(available.length,1))} disabled={!available.length}>Next dish</button><button onClick={()=>open('How to order')}>How to order</button></>
 const summary=['My Fuel',...bag.map(b=>b.qty+' × '+b.name+' · '+options(b)+' · '+money(b.price*b.qty)),'Total '+money(total)].join('\n')
 return <main style={{'--base':c[0],'--sun':c[1],'--dark':c[2],'--accent':c[3]} as CSSProperties} onPointerMove={e=>{if(e.pointerType==='mouse'){e.currentTarget.style.setProperty('--x',String(e.clientX/innerWidth-.5));e.currentTarget.style.setProperty('--y',String(e.clientY/innerHeight-.5))}}}>
 <header><button className="logo" onClick={()=>{if(available.length)pick(0)}}><svg viewBox="0 0 42 52"><path fill="currentColor" d="M22 0C27 15 7 21 13 31Q4 27 6 17C-7 37 6 51 19 51C8 39 24 34 23 25C37 40 28 47 25 51C47 46 47 22 22 0Z"/></svg>MY FUEL</button>
 <nav>{nav}</nav><div className="tools">{owner&&<button title="Kitchen" aria-label="Kitchen" className="round" onClick={()=>open('Kitchen')}><ChefHat/></button>}<button className="bag" onClick={()=>open('Your bag')}><ShoppingBag/> <span>Your bag</span><b>{count}</b></button><button className="mobile" aria-label="Navigation" onClick={()=>open('Explore')}><Menu/></button></div></header>
 {connection&&<div className="alert">Offline · Reconnecting to the kitchen…</div>}
 {d?<><section className="hero">
 <div className="scene" onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=start.current-e.changedTouches[0].clientX;if(Math.abs(dx)>50)pick(Math.sign(dx))}}>
 <div className="shadow"/><div key={d.id} className="entrance"><div className="float"><img className="bowl" src={d.photo} alt={d.name}/></div></div>
 {['pepper','mint','onion','lime'].map(a=><img key={a} alt="" className={'garnish '+a} src={'./'+a+'.webp'}/>)}
 </div>
 <canvas id="spices"/>
 <div className="intro" key={d.id} style={{'--len':Math.max(9,last!.length,parts.join(' ').length>12?Math.max(...parts.map(w=>w.length)):parts.join(' ').length)} as CSSProperties}>
 <div className="kicker"><i className={d.veg?'veg':''}/>{d.veg?'Vegetarian':'Non-vegetarian'}</div>
 <h1>{parts.join(' ')}<em>{last}</em></h1>
 <p>{d.desc}</p><div className="price">{money(d.price)} <small>/ regular</small></div>
 </div>
 <aside><h2>Make it yours</h2>
 <label>Portion</label><div className="segments">{portions.map((v,i)=><button key={v} aria-pressed={l.portion===i} onClick={()=>update({portion:i})}>{v}{i?' +₹80':''}</button>)}</div>
 <label>Spice level</label><div className="segments">{spices.map((v,i)=><button key={v} aria-pressed={l.spice===i} onClick={()=>update({spice:i})}>{v}{i===2&&<Flame size={14}/>}</button>)}</div>
 <label>Add-ons</label>{extras.map((v,i)=>d.veg&&i===1?null:<label key={i} className="check"><input type="checkbox" checked={l.addons.includes(i)} onChange={e=>update({addons:e.target.checked?[...l.addons,i].sort():l.addons.filter(a=>a!==i)})}/>{v.name}<span>+{money(v.price)}</span></label>)}
 <div className="buy"><Qty q={l.qty} set={qty=>update({qty})}/><button className="cta" onClick={add}>Add to bag <strong>{money(cost(d,l)*l.qty)}</strong></button></div></aside>
 <div className="rail"><button className="round" aria-label="Previous dish" onClick={()=>pick(index-1)}><ArrowLeft/></button>
 {available.slice(Math.max(0,Math.min(index-2,available.length-5)),Math.max(0,Math.min(index-2,available.length-5))+5).map(f=><button key={f.id} title={f.name} aria-label={f.name} aria-pressed={d.id===f.id} className="thumb" onClick={()=>pick(available.indexOf(f))}><img src={f.photo} alt=""/></button>)}
 <button className="round" aria-label="Next dish" onClick={()=>pick(index+1)}><ArrowRight/></button></div>
 </section></>:<section className="empty">{revision?'The kitchen is between menus. Check back soon.':'Loading menu…'}</section>}
 <footer><div>{Array.from({length:6},(_,i)=><span key={i}>Hyderabadi flavours <b>✳</b> Cooked to order <b>✳</b> Fresh from the kitchen <b>✳</b> </span>)}</div></footer>
 <dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)open()}} onClick={e=>{if(e.target===dialog.current&&!busy)open()}}>
 <article><div className="head"><h2>{screen}</h2><button className="round" aria-label="Close" disabled={busy} onClick={()=>open()}><X/></button></div>
 {done&&<p className="success">{done}</p>}
 {screen==='Explore'&&<div className="links">{nav}</div>}
 {screen==='Menu'&&<>{available.map((f,i)=><button key={f.id} className="row" onClick={()=>pick(i)}><img src={f.photo} alt=""/><div><b>{f.name}</b><small>{f.veg?'Veg':'Non-veg'} · {money(f.price)}</small></div><ChevronRight/></button>)}{!available.length&&'No dishes available right now.'}</>}
 {screen==='Your bag'&&<>{bag.map((b,i)=><div key={i} className="row"><img src={b.photo} alt=""/><div><b>{b.name}</b><small>{options(b)}</small>{stale(b)?<p role="alert">Changed or sold out. Remove to continue.</p>:<Qty q={b.qty} set={qty=>store(bag.map((v,j)=>j===i?{...v,qty}:v))}/>}</div><section>{money(b.qty*b.price)}<button aria-label="Remove" onClick={()=>store(bag.filter((_,j)=>i!==j))}><Trash2/></button></section></div>)}
 {!bag.length&&<p>Your bag is empty.</p>}
 <button className="secondary" onClick={()=>open('Menu')}>{bag.length?'Add another dish':'Explore menu'}</button>
 {!!bag.length&&<button disabled={bag.some(stale)||connection} className="cta" onClick={()=>open('Checkout')}>Review order · {money(total)}</button>}</>}


 {screen==='How to order'&&<p>Choose a dish, customise it and add it to your bag. Show your list at the counter or copy it to share. This sample menu does not submit orders or accept payment.</p>}
 {screen==='Checkout'&&<><p>Show this list at the counter. No order has been sent.</p><textarea readOnly rows={8} value={summary}/><button className="cta" onClick={async()=>{try{await navigator.clipboard.writeText(summary);confirm('Copied to clipboard')}catch{warn('Select the text above to copy.')}}}>Copy order</button></>}
 {screen==='Kitchen'&&owner&&<><p>Draft preview only. Tick dishes to show them. Download the menu and replace menu.json in GitHub to publish.</p><a className="secondary" download="menu.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(menu,null,2))}>Download menu.json</a>{menu.map(f=><div className="row" key={f.id}><input type="checkbox" aria-label={'Show '+f.name} disabled={busy||connection} checked={f.available} onChange={()=>publish(menu.map(v=>f.id===v.id?{...v,available:!v.available}:v))}/><img src={f.photo} alt=""/><div><b>{f.name}</b><small>{money(f.price)} · {f.available?'Visible':'Hidden'}</small></div><button aria-label={'Edit '+f.name} onClick={()=>editor(f)}><Pencil/></button></div>)}<button className="cta" onClick={()=>editor()}>+ Add dish</button></>}
 {screen==='Edit dish'&&edit&&owner&&<form onSubmit={e=>{e.preventDefault();publish(menu.some(f=>f.id===edit.id)?menu.map(f=>f.id===edit.id?edit:f):[...menu,edit],'Kitchen')}}>
 <label>Name<input required maxLength={48} value={edit.name} onChange={e=>modify({...edit,name:e.target.value})}/></label>
 <label>Description<textarea required maxLength={160} value={edit.desc} onChange={e=>modify({...edit,desc:e.target.value})}/></label>
 <label>Regular price (₹)<input type="number" required min={1} max={50000} value={edit.price||''} onChange={e=>modify({...edit,price:+e.target.value})}/></label>
 <label className="check"><input type="checkbox" checked={edit.veg} onChange={()=>modify({...edit,veg:!edit.veg})}/>Vegetarian</label>
 <label className="check"><input type="checkbox" checked={edit.available} onChange={()=>modify({...edit,available:!edit.available})}/>Available</label>
 <div className="photos">{Array.from(new Set([...photos,edit.photo])).map(p=><button key={p} type="button" aria-pressed={p===edit.photo} onClick={()=>modify({...edit,photo:p})}><img alt="Dish photo" src={p}/></button>)}</div>
 <label>Upload photo (transparent PNG works best)<input type="file" accept="image/*" disabled={busy} onChange={e=>photo(e.target.files?.[0])}/></label>
 <label>Background</label><div className="photos">{colors.map((a,i)=><button key={i} aria-label={'Theme '+(i+1)} type="button" style={{background:a[0]}} onClick={()=>modify({...edit,color:i})}>{edit.color===i&&<Check/>}</button>)}</div>
 <button className="cta" disabled={busy}>Save dish</button><button type="button" className="secondary" onClick={()=>open('Kitchen')}>Cancel</button></form>}
 {error&&<p role="alert">{error}</p>}</article></dialog></main>
}




import {createRoot} from 'react-dom/client';createRoot(document.getElementById('root')!).render(<Home/>)