
import React, {useEffect, useMemo, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {seedProducts} from './data/products'
import './styles.css'
import { supabase, hasSupabase } from './lib/supabaseClient'


const STORAGE_BASE = (import.meta.env.VITE_SUPABASE_STORAGE_BASE_URL || '').replace(/\/$/, '')
function productImage(p){
  if(!p?.image) return '/logo-arez.jpg'
  const file = String(p.image).split('/').pop()
  return STORAGE_BASE ? `${STORAGE_BASE}/${file}` : p.image
}

const WA = 'https://wa.me/529611753260'
const ADMIN_PASS = 'AREZ2026'

function nprice(v){ if(!v || String(v).toLowerCase().includes('consultar')) return 0; const n=Number(String(v).replace(/[^0-9.]/g,'')); return Number.isFinite(n)?n:0 }
function money(v){ const n=typeof v==='number'?v:nprice(v); return n>0?`$${n.toLocaleString('es-MX')}`:'Consultar' }
function ml(p){ return String(p).includes('10')?10:5 }

function useStore(key, initial){
  const [v,setV]=useState(()=>{try{return JSON.parse(localStorage.getItem(key)) ?? initial}catch{return initial}})
  useEffect(()=>{try{localStorage.setItem(key, JSON.stringify(v))}catch{}},[key,v])
  return [v,setV]
}

function App(){
  const [route,setRoute]=useState(getRoute())
  const [products,setProducts]=useStore('arez-products-2-2', seedProducts)
  const [cart,setCart]=useStore('arez-cart-2-2', [])
  const [orders,setOrders]=useStore('arez-orders-2-2', [])
  const [admin,setAdmin]=useStore('arez-admin-2-2', false)
  const [favorites,setFavorites]=useStore('arez-favorites-4-0', [])
  const [customer,setCustomer]=useStore('arez-customer-4-0', {name:'', phone:'', city:''})
  const [customerSession,setCustomerSession]=useStore('arez-customer-session-5-0', null)
  const [customerUsers,setCustomerUsers]=useStore('arez-customer-users-5-0', [])
  const [cloudProfile,setCloudProfile]=useState(null)

  useEffect(()=>{
    const on=()=>setRoute(getRoute())
    window.addEventListener('hashchange', on)
    return ()=>window.removeEventListener('hashchange', on)
  },[])


  useEffect(()=>{
    if(!hasSupabase || !supabase) return
    supabase.auth.getSession().then(({data})=>{
      const user = data?.session?.user
      if(user) setupCloudUser(user)
    })
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>{
      const user=session?.user
      if(user) setupCloudUser(user)
      else setCloudProfile(null)
    })
    return ()=>listener?.subscription?.unsubscribe()
  },[])

  async function setupCloudUser(user){
    const meta = user.user_metadata || {}
    let sessionUser = {email:user.email, name:meta.name||'', phone:meta.phone||'', city:meta.city||'', auth_user_id:user.id}
    const {data}=await supabase.from('customer_profiles').select('*').eq('auth_user_id', user.id).maybeSingle()
    if(data){
      sessionUser = {...sessionUser, ...data}
      setCloudProfile(data)
    }
    setCustomerSession(sessionUser)
    setCustomer(sessionUser)
  }

  function navigate(r){ window.location.hash = r; setRoute(r) }

  function addToCart(p, presentation){
    const key=`${p.id}-${presentation}`
    const price=presentation==='10 ml'?nprice(p.price10):nprice(p.price5)
    setCart(prev=>{
      const ex=prev.find(i=>i.key===key)
      if(ex) return prev.map(i=>i.key===key?{...i,qty:i.qty+1}:i)
      return [...prev,{key,id:p.id,name:p.name,brand:p.brand,presentation,ml:ml(presentation),price,qty:1}]
    })
  }

  function checkout(customer){
    const used={}
    cart.forEach(i=>used[i.id]=(used[i.id]||0)+i.ml*i.qty)
    setProducts(prev=>prev.map(p=>({...p,stockMl:Math.max(0,Number(p.stockMl||0)-(used[p.id]||0))})))
    const subtotal = cart.reduce((s,i)=>s+i.price*i.qty,0)
    const total = Math.max(0, subtotal - (customer?.discount || 0))
    setOrders(prev=>[{id:`PED-${Date.now()}`,date:new Date().toLocaleString('es-MX'),customer,items:cart,total,status:'Pendiente'},...prev])
    setCart([])
  }

  if(route==='admin') return admin ? <Admin products={products} setProducts={setProducts} orders={orders} setOrders={setOrders} setAdmin={setAdmin} navigate={navigate}/> : <Login setAdmin={setAdmin} navigate={navigate}/>
  if(route==='cart') return <Shell navigate={navigate} cart={cart}><Cart cart={cart} setCart={setCart} checkout={checkout} savedCustomer={customer} setSavedCustomer={setCustomer}/></Shell>
  if(route==='favorites') return <Shell navigate={navigate} cart={cart}><Favorites products={products} favorites={favorites} setFavorites={setFavorites} addToCart={addToCart}/></Shell>
  if(route==='account') return <Shell navigate={navigate} cart={cart}><Account customer={customer} setCustomer={setCustomer} orders={orders} customerSession={customerSession} setCustomerSession={setCustomerSession} customerUsers={customerUsers} setCustomerUsers={setCustomerUsers} cloudProfile={cloudProfile}/></Shell>
  if(route==='enterprise') return admin ? <Enterprise products={products} orders={orders} navigate={navigate} setAdmin={setAdmin}/> : <Login setAdmin={setAdmin} navigate={navigate}/>
  return <Shell navigate={navigate} cart={cart}><Store products={products} addToCart={addToCart} favorites={favorites} setFavorites={setFavorites}/></Shell>
}

function getRoute(){
  const h=(window.location.hash||'#store').replace('#','')
  if(h==='admin') return 'admin'
  if(h==='cart') return 'cart'
  if(h==='favorites') return 'favorites'
  if(h==='account') return 'account'
  return 'store'
}

function Shell({children,navigate,cart}){
  return <>
    <header className="nav">
      <button className="brand" onClick={()=>navigate('store')}><img src="/logo-arez.jpg"/><div><strong>AREZ SELECT PARFUM</strong><span>La firma de tu esencia</span></div></button>
      <nav><button onClick={()=>navigate('store')}>Tienda</button><button onClick={()=>navigate('favorites')}>Favoritos</button><button onClick={()=>navigate('account')}>Cuenta</button><button onClick={()=>navigate('cart')}>Carrito ({cart.reduce((s,i)=>s+i.qty,0)})</button></nav>
      <a className="navCta" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20hacer%20un%20pedido`} target="_blank">WhatsApp</a>
    </header>
    {children}
    <footer>
      <img src="/logo-arez.jpg"/><div><strong>AREZ Select Parfum</strong><p>WhatsApp: +52 961 175 3260 · Facebook: Arez Select Parfum · Instagram: @arezselectparfum</p><button className="adminLink" onClick={()=>navigate('admin')}>Acceso interno</button>
<button className="adminLink" onClick={()=>navigate('enterprise')}>AREZ Enterprise</button></div>
    </footer>
    <a className="floating" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20informaci%C3%B3n`} target="_blank">☏</a>
  </>
}

function Store({products,addToCart,favorites,setFavorites}){
  const [q,setQ]=useState(''),[gender,setGender]=useState(''),[brand,setBrand]=useState(''),[family,setFamily]=useState(''),[selected,setSelected]=useState(null),[mood,setMood]=useState('')
  const brands=useMemo(()=>[...new Set(products.map(p=>p.brand).filter(Boolean))].sort(),[products])
  const fams=useMemo(()=>[...new Set(products.map(p=>p.family).filter(Boolean))].sort(),[products])
  const filtered=useMemo(()=>products.filter(p=>{
    const t=`${p.brand} ${p.name} ${p.gender} ${p.family} ${p.top} ${p.heart} ${p.base}`.toLowerCase()
    return (!q||t.includes(q.toLowerCase()))&&(!gender||String(p.gender).includes(gender))&&(!brand||p.brand===brand)&&(!family||p.family===family)&&(!mood||t.includes(mood.toLowerCase()))
  }),[products,q,gender,brand,family,mood])
  const featured=products.filter(p=>p.featured).slice(0,8)
  return <main>
    <section className="hero">
      <div><p className="eyebrow">Fragancias originales · Decants premium</p><h1>AREZ Select Parfum</h1><h2>La firma de tu esencia</h2><p className="lead">Catálogo premium, carrito de compra y pedidos por WhatsApp. Próximamente pagos en línea.</p><div className="actions"><a className="btn gold" href="#catalogo">Explorar catálogo</a><a className="btn outline" href={`${WA}?text=Hola%20AREZ%2C%20quiero%20una%20recomendaci%C3%B3n`} target="_blank">Pedir recomendación</a></div></div>
      <div className="seal"><img src="/logo-arez.jpg"/><p>Un perfume no se recuerda por su nombre, se recuerda por la impresión que deja.</p></div>
    </section>
    <section className="stats"><div><strong>{products.length}</strong><span>fragancias</span></div><div><strong>{brands.length}</strong><span>marcas</span></div><div><strong>5 ml / 10 ml</strong><span>presentaciones</span></div><div><strong>WhatsApp</strong><span>pedido directo</span></div></section>
    <section className="advisor">
      <div>
        <p className="eyebrow">Curaduría rápida</p>
        <h2>¿Qué aroma buscas hoy?</h2>
        <p>Elige una intención y AREZ filtrará fragancias que podrían ir contigo.</p>
      </div>
      <div className="advisorButtons">
        <button onClick={()=>setMood('fresco')}>Para uso diario</button>
        <button onClick={()=>setMood('dulce')}>Dulce y llamativo</button>
        <button onClick={()=>setMood('amaderado')}>Elegante / noche</button>
        <button onClick={()=>setMood('cítrico')}>Clima cálido</button>
      </div>
    </section>
    <section className="block"><div className="title"><p className="eyebrow">Selección AREZ</p><h2>Destacados</h2></div><div className="grid">{featured.map(p=><Card key={p.id} p={p} setSelected={setSelected} addToCart={addToCart} favorites={favorites} setFavorites={setFavorites}/>)}</div></section>
    <section id="catalogo" className="block"><div className="title"><p className="eyebrow">Catálogo completo</p><h2>Encuentra tu próxima fragancia</h2></div>
      <div className="filters"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar perfume, marca o nota..."/><select value={gender} onChange={e=>setGender(e.target.value)}><option value="">Género</option><option>Caballero</option><option>Dama</option><option>Unisex</option></select><select value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Marca</option>{brands.map(b=><option key={b}>{b}</option>)}</select><select value={family} onChange={e=>setFamily(e.target.value)}><option value="">Familia</option>{fams.map(f=><option key={f}>{f}</option>)}</select></div>
      <div className="quickFilters">
        <button onClick={()=>setMood('fresco')}>Fresco</button><button onClick={()=>setMood('dulce')}>Dulce</button><button onClick={()=>setMood('amaderado')}>Amaderado</button><button onClick={()=>setMood('cítrico')}>Cítrico</button><button onClick={()=>{setQ('');setGender('');setBrand('');setFamily('');setMood('')}}>Limpiar filtros</button>
      </div>
      <div className="found">{filtered.length} perfumes encontrados</div><div className="grid">{filtered.slice(0,160).map(p=><Card key={p.id} p={p} setSelected={setSelected} addToCart={addToCart} favorites={favorites} setFavorites={setFavorites}/>)}</div>
    </section>
    {selected&&<Modal p={selected} onClose={()=>setSelected(null)} addToCart={addToCart}/>}
  </main>
}

function Card({p,setSelected,addToCart,favorites=[],setFavorites=()=>{}}){
  const isFav = favorites.includes(p.id)
  function toggleFav(){ setFavorites(prev => prev.includes(p.id) ? prev.filter(id=>id!==p.id) : [...prev,p.id]) }
  return <article className="card"><div><div className="imagePlaceholder"><img src={productImage(p)} alt={`${p.brand} ${p.name}`}/>{!p.image&&<span>Imagen pendiente</span>}</div><span className="badge">{p.gender}</span><h3>{p.name}</h3><h4>{p.brand}</h4><p className="family">{p.family}</p><p className="notes">{[p.top,p.heart,p.base].filter(Boolean).join(' · ')||'Notas por curaduría AREZ.'}</p></div><div><div className="prices"><span>5 ml: {money(p.price5)}</span><span>10 ml: {money(p.price10)}</span></div><p className="availability">{Number(p.stockMl||0)>0?'Disponible':'Agotado'}</p><div className="cardActions"><button onClick={()=>setSelected(p)}>Ver</button><button onClick={()=>addToCart(p,'5 ml')}>+5 ml</button><button onClick={()=>addToCart(p,'10 ml')}>+10 ml</button></div><button className="favBtn" onClick={toggleFav}>{isFav?'♥ En favoritos':'♡ Guardar'}</button></div></article>
}

function Modal({p,onClose,addToCart}){
  const msg=encodeURIComponent(`Hola AREZ, me interesa ${p.name} de ${p.brand}. ¿Me das información?`)
  return <div className="modalBg" onClick={onClose}><div className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={onClose}>×</button><div className="modalImage"><img src={productImage(p)} alt={`${p.brand} ${p.name}`}/>{!p.image&&<span>Imagen pendiente</span>}</div><span className="badge">{p.gender}</span><h2>{p.name}</h2><h3>{p.brand}</h3><p>{p.description}</p><div className="detail"><div><b>Familia</b><span>{p.family}</span></div><div><b>Salida</b><span>{p.top||'Consultar'}</span></div><div><b>Corazón</b><span>{p.heart||'Consultar'}</span></div><div><b>Fondo</b><span>{p.base||'Consultar'}</span></div><div><b>Disponibilidad</b><span>{Number(p.stockMl||0)>0?'Disponible':'Agotado'}</span></div></div><div className="modalButtons"><button onClick={()=>addToCart(p,'5 ml')}>Agregar 5 ml</button><button onClick={()=>addToCart(p,'10 ml')}>Agregar 10 ml</button><a className="btn gold" href={`${WA}?text=${msg}`} target="_blank">WhatsApp</a></div></div></div>
}

function Cart({cart,setCart,checkout,savedCustomer,setSavedCustomer}){
  const [customer,setCustomer]=useState(savedCustomer||{name:'',phone:'',city:''}); const [coupon,setCoupon]=useState('')
  const subtotal=cart.reduce((s,i)=>s+i.price*i.qty,0); const discount=coupon.toUpperCase()==='AREZ10'?subtotal*0.10:0; const total=Math.max(0,subtotal-discount)
  const msg=encodeURIComponent(`Hola AREZ, quiero confirmar mi pedido:%0A${cart.map(i=>`- ${i.qty} x ${i.name} ${i.presentation}`).join('%0A')}%0ATotal: ${money(total)}`)
  function qty(key,d){setCart(prev=>prev.map(i=>i.key===key?{...i,qty:Math.max(1,i.qty+d)}:i))}
  return <main className="block page"><div className="title"><p className="eyebrow">Pedido</p><h2>Carrito AREZ</h2><p>Estás a un paso de recibir una fragancia excepcional.</p></div>{cart.length===0?<p className="empty">Tu carrito está vacío.</p>:<><div className="cartList">{cart.map(i=><div className="cartItem" key={i.key}><div><b>{i.name}</b><span>{i.brand} · {i.presentation} · {money(i.price)}</span></div><div className="qty"><button onClick={()=>qty(i.key,-1)}>-</button><strong>{i.qty}</strong><button onClick={()=>qty(i.key,1)}>+</button><button onClick={()=>setCart(prev=>prev.filter(x=>x.key!==i.key))}>Quitar</button></div></div>)}</div><div className="checkout"><h3>Subtotal: {money(subtotal)}</h3>{discount>0&&<h3>Descuento AREZ10: -{money(discount)}</h3>}<h3>Total: {money(total)}</h3><input placeholder="Nombre" value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})}/><input placeholder="WhatsApp" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/><input placeholder="Ciudad" value={customer.city} onChange={e=>setCustomer({...customer,city:e.target.value})}/><input placeholder="Cupón de descuento" value={coupon} onChange={e=>setCoupon(e.target.value)}/><button className="btn gold" onClick={()=>{setSavedCustomer(customer);checkout({...customer,coupon,discount})}}>✨ Finalizar compra</button><a className="btn outline" href={`${WA}?text=${msg}`} target="_blank">Enviar pedido por WhatsApp</a><button className="btn disabled" disabled>💳 Pago en línea próximamente</button></div></>}</main>
}


function Favorites({products,favorites,setFavorites,addToCart}){
  const favProducts = products.filter(p=>favorites.includes(p.id))
  return <main className="block page"><div className="title"><p className="eyebrow">Favoritos</p><h2>Tus fragancias guardadas</h2><p>Guarda perfumes para compararlos o pedirlos después.</p></div>{favProducts.length===0?<p className="empty">Aún no tienes favoritos.</p>:<div className="grid">{favProducts.map(p=><Card key={p.id} p={p} setSelected={()=>{}} addToCart={addToCart} favorites={favorites} setFavorites={setFavorites}/>)}</div>}</main>
}


function Account({customer,setCustomer,orders,customerSession,setCustomerSession,customerUsers,setCustomerUsers,cloudProfile}){
  if(!customerSession){
    return <CustomerAuth customerUsers={customerUsers} setCustomerUsers={setCustomerUsers} setCustomerSession={setCustomerSession} setCustomer={setCustomer}/>
  }

  const [section,setSection]=useState('resumen')
  const related = orders.filter(o=>!customerSession.phone||o.customer?.phone===customerSession.phone)
  const totalSpent = related.reduce((s,o)=>s+(o.total||0),0)
  const points = Math.floor(totalSpent / 10)
  const level = points >= 1000 ? 'Black' : points >= 400 ? 'Gold' : 'Silver'
  const nextLevel = level === 'Silver' ? 400 : level === 'Gold' ? 1000 : null
  const progress = nextLevel ? Math.min(100, Math.round((points/nextLevel)*100)) : 100

  async function updateProfile(field,value){
    const updated = {...customerSession,[field]:value}
    setCustomerSession(updated)
    setCustomer(updated)
    setCustomerUsers(prev=>prev.map(u=>u.email===customerSession.email?{...u,...updated}:u))
    if(hasSupabase && supabase && customerSession?.auth_user_id){
      await supabase.from('customer_profiles').update({[field]:value}).eq('auth_user_id', customerSession.auth_user_id)
    }
  }

  return <main className="block page customerPage">
    <section className="customerHero">
      <div className="customerAvatar">{(customerSession.name||'A').slice(0,1).toUpperCase()}</div>
      <div>
        <p className="eyebrow">Cuenta del cliente</p>
        <h2>{customerSession.name ? `Hola, ${customerSession.name}` : 'Mi perfil AREZ'}</h2>
        <p>Administra tus datos, pedidos, favoritos, puntos AREZ y beneficios.</p><span className="cloudBadge">{hasSupabase ? '☁️ Cuenta conectada a Supabase' : '💻 Cuenta demo local'}</span>
        <button className="btn outline" onClick={async()=>{ if(hasSupabase&&supabase) await supabase.auth.signOut(); setCustomerSession(null) }}>Cerrar sesión</button>
      </div>
    </section>

    <section className="customerStats">
      <div><strong>{level}</strong><span>Nivel AREZ</span></div>
      <div><strong>{points}</strong><span>Puntos acumulados</span></div>
      <div><strong>{related.length}</strong><span>Pedidos</span></div>
      <div><strong>{money(totalSpent)}</strong><span>Total comprado</span></div>
    </section>

    <div className="customerLayout">
      <aside className="customerMenu">
        <button className={section==='resumen'?'active':''} onClick={()=>setSection('resumen')}>📊 Resumen</button>
        <button className={section==='perfil'?'active':''} onClick={()=>setSection('perfil')}>👤 Mis datos</button>
        <button className={section==='pedidos'?'active':''} onClick={()=>setSection('pedidos')}>📦 Mis pedidos</button>
        <button className={section==='club'?'active':''} onClick={()=>setSection('club')}>🎖️ Club AREZ</button>
        <button className={section==='direcciones'?'active':''} onClick={()=>setSection('direcciones')}>🏠 Direcciones</button>
        <button className={section==='cupones'?'active':''} onClick={()=>setSection('cupones')}>🎟️ Cupones</button>
      </aside>

      <section className="customerPanel">
        {section==='resumen'&&<>
          <h3>Resumen de tu cuenta</h3>
          <p>Tu experiencia AREZ se irá personalizando conforme compres, guardes favoritos y recibas recomendaciones.</p>
          <div className="progressBox"><span>Progreso nivel {level}</span><div><b style={{width:`${progress}%`}}></b></div><small>{nextLevel ? `${points}/${nextLevel} puntos para el siguiente nivel` : 'Nivel máximo alcanzado'}</small></div>
          <div className="benefitGrid"><div>✨ Curaduría personalizada</div><div>🎁 Promos exclusivas</div><div>📦 Seguimiento de pedidos</div><div>❤️ Favoritos</div></div>
        </>}
        {section==='perfil'&&<>
          <h3>Mis datos</h3>
          <div className="accountBox">
            <input placeholder="Nombre" value={customerSession.name||''} onChange={e=>updateProfile('name',e.target.value)}/>
            <input placeholder="WhatsApp" value={customerSession.phone||''} onChange={e=>updateProfile('phone',e.target.value)}/>
            <input placeholder="Correo" value={customerSession.email||''} disabled/>
            <input placeholder="Ciudad" value={customerSession.city||''} onChange={e=>updateProfile('city',e.target.value)}/>
            <input placeholder="Cumpleaños (opcional)" value={customerSession.birthday||''} onChange={e=>updateProfile('birthday',e.target.value)}/>
            <input placeholder="Aromas favoritos (fresco, dulce, amaderado...)" value={customerSession.preferences||''} onChange={e=>updateProfile('preferences',e.target.value)}/>
          </div>
        </>}
        {section==='pedidos'&&<>
          <h3>Mis pedidos</h3>
          <div className="cartList">{related.length===0?<p className="empty">Aún no hay pedidos guardados.</p>:related.slice(0,10).map(o=><div className="cartItem" key={o.id}><div><b>{o.id}</b><span>{o.date} · Estado: {o.status||'Pendiente'}</span></div><strong>{money(o.total)}</strong></div>)}</div>
        </>}
        {section==='club'&&<>
          <h3>Club AREZ</h3><p>Acumula puntos por cada compra y sube de nivel.</p>
          <div className="levels"><div className={level==='Silver'?'active':''}>🥉 Silver</div><div className={level==='Gold'?'active':''}>🥈 Gold</div><div className={level==='Black'?'active':''}>🥇 Black</div></div>
        </>}
        {section==='direcciones'&&<>
          <h3>Mis direcciones</h3>
          <div className="accountBox"><input placeholder="Dirección principal" value={customerSession.address||''} onChange={e=>updateProfile('address',e.target.value)}/><input placeholder="Referencia" value={customerSession.reference||''} onChange={e=>updateProfile('reference',e.target.value)}/></div>
        </>}
        {section==='cupones'&&<>
          <h3>Mis cupones</h3>
          <div className="couponCard"><strong>AREZ10</strong><span>10% de descuento demo</span></div>
          <div className="couponCard"><strong>BIENVENIDO</strong><span>Promoción de bienvenida próximamente</span></div>
        </>}
      </section>
    </div>
  </main>
}

function CustomerAuth({customerUsers,setCustomerUsers,setCustomerSession,setCustomer}){
  const [mode,setMode]=useState('login')
  const [form,setForm]=useState({name:'',phone:'',city:'',email:'',password:''})
  const [error,setError]=useState('')

  async function register(){
    setError('')
    if(!form.name || !form.phone || !form.email || !form.password){ setError('Completa nombre, WhatsApp, correo y contraseña.'); return }

    if(hasSupabase && supabase){
      const {data,error}=await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options:{ data:{ name:form.name, phone:form.phone, city:form.city } }
      })
      if(error){ setError(error.message); return }
      const user=data?.user
      if(user){
        await supabase.from('customer_profiles').insert({auth_user_id:user.id,name:form.name,phone:form.phone,city:form.city})
        const sessionUser={...form,auth_user_id:user.id}
        setCustomerSession(sessionUser)
        setCustomer(sessionUser)
      }else{
        setError('Cuenta creada. Revisa tu correo si Supabase pide confirmación.')
      }
      return
    }

    if(customerUsers.some(u=>u.email.toLowerCase()===form.email.toLowerCase())){ setError('Ese correo ya está registrado.'); return }
    const user = {...form, createdAt:new Date().toLocaleString('es-MX')}
    setCustomerUsers(prev=>[...prev,user])
    setCustomerSession(user)
    setCustomer(user)
  }

  async function login(){
    setError('')
    if(hasSupabase && supabase){
      const {data,error}=await supabase.auth.signInWithPassword({email:form.email,password:form.password})
      if(error){ setError(error.message); return }
      const user=data?.user
      if(user){
        const meta=user.user_metadata||{}
        const sessionUser={email:user.email,name:meta.name||'',phone:meta.phone||'',city:meta.city||'',auth_user_id:user.id}
        setCustomerSession(sessionUser)
        setCustomer(sessionUser)
      }
      return
    }

    const user = customerUsers.find(u=>u.email.toLowerCase()===form.email.toLowerCase() && u.password===form.password)
    if(!user){ setError('Correo o contraseña incorrectos.'); return }
    setCustomerSession(user)
    setCustomer(user)
  }

  return <main className="loginPage customerAuthPage">
    <div className="loginBox customerAuth">
      <img src="/logo-arez.jpg"/>
      <p className="eyebrow">{mode==='login'?'Iniciar sesión':'Crear cuenta'}</p>
      <h1>Cuenta AREZ</h1>
      <p>{mode==='login'?'Entra para ver tus pedidos, favoritos y puntos AREZ.':'Crea tu cuenta para guardar tus datos, pedidos y beneficios.'}</p>
      {mode==='register'&&<>
        <input placeholder="Nombre completo" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <input placeholder="WhatsApp" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>
        <input placeholder="Ciudad" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/>
      </>}
      <input placeholder="Correo electrónico" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
      <input type="password" placeholder="Contraseña" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
      {error&&<p className="error">{error}</p>}
      <button className="btn gold full" onClick={mode==='login'?login:register}>{mode==='login'?'Entrar':'Crear cuenta'}</button>
      <button className="btn outline full" onClick={()=>{setError('');setMode(mode==='login'?'register':'login')}}>{mode==='login'?'Crear cuenta nueva':'Ya tengo cuenta'}</button>
      <small>{hasSupabase ? 'Registro conectado a Supabase Auth.' : 'Modo demo: configura Supabase para activar cuentas reales.'}</small>
    </div>
  </main>
}

function Login({setAdmin,navigate}){
  const [pass,setPass]=useState(''),[err,setErr]=useState('')
  function go(){ if(pass===ADMIN_PASS){setAdmin(true);navigate('admin')}else setErr('Contraseña incorrecta') }
  return <main className="loginPage"><div className="loginBox"><img src="/logo-arez.jpg"/><p className="eyebrow">Acceso interno</p><h1>Panel AREZ</h1><p>Área privada para administrar productos, pedidos y disponibilidad.</p><input type="password" placeholder="Contraseña" value={pass} onChange={e=>setPass(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')go()}}/>{err&&<p className="error">{err}</p>}<button className="btn gold full" onClick={go}>Entrar</button><button className="btn outline full" onClick={()=>navigate('store')}>Volver a la tienda</button><small>Demo: AREZ2026. Después se conecta con login seguro real.</small></div></main>
}

function Admin({products,setProducts,orders,setOrders,setAdmin,navigate}){
  const [q,setQ]=useState('')
  const [tab,setTab]=useState('productos')
  const filtered=products.filter(p=>`${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase())).slice(0,80)
  const low=products.filter(p=>Number(p.stockMl||0)<=20).length
  function upd(id,field,value){setProducts(prev=>prev.map(p=>p.id===id?{...p,[field]:value}:p))}
  function updateOrder(id,status){setOrders(prev=>prev.map(o=>o.id===id?{...o,status}:o))}
  return <main className="block page"><div className="title"><p className="eyebrow">Panel interno</p><h2>Administrador AREZ</h2><p><span className="cloudBadge">{hasSupabase ? '☁️ Supabase configurado' : '💻 Modo demo local'}</span></p><button className="btn outline" onClick={()=>{setAdmin(false);navigate('store')}}>Cerrar sesión</button></div><section className="stats adminStats"><div><strong>{products.length}</strong><span>productos</span></div><div><strong>{orders.length}</strong><span>pedidos</span></div><div><strong>{low}</strong><span>stock bajo</span></div><div><strong>{money(orders.reduce((s,o)=>s+o.total,0))}</strong><span>ventas demo</span></div></section>
  <div className="adminTabs"><button className={tab==='productos'?'active':''} onClick={()=>setTab('productos')}>Productos</button><button className={tab==='pedidos'?'active':''} onClick={()=>setTab('pedidos')}>Pedidos</button><button className={tab==='alertas'?'active':''} onClick={()=>setTab('alertas')}>Alertas</button><button className={tab==='sistema'?'active':''} onClick={()=>setTab('sistema')}>Sistema</button></div>
  {tab==='productos'&&<><input className="adminSearch" placeholder="Buscar producto..." value={q} onChange={e=>setQ(e.target.value)}/><div className="adminTable">{filtered.map(p=><div className="adminRow" key={p.id}><div><b>{p.name}</b><span>{p.brand}</span></div><input value={p.price5} onChange={e=>upd(p.id,'price5',e.target.value)} placeholder="Precio 5 ml"/><input value={p.price10} onChange={e=>upd(p.id,'price10',e.target.value)} placeholder="Precio 10 ml"/><input type="number" value={p.stockMl} onChange={e=>upd(p.id,'stockMl',Number(e.target.value))} placeholder="ml"/></div>)}</div></>}
  {tab==='pedidos'&&<><h3>Pedidos</h3><div className="cartList">{orders.length===0?<p className="empty">Aún no hay pedidos guardados.</p>:orders.slice(0,20).map(o=><div className="cartItem" key={o.id}><div><b>{o.id}</b><span>{o.date} · {o.customer?.name||'Cliente'} · {o.customer?.phone||'Sin WhatsApp'} · {o.items.length} productos · {o.status||'Pendiente'}</span></div><div className="orderActions"><strong>{money(o.total)}</strong><select value={o.status||'Pendiente'} onChange={e=>updateOrder(o.id,e.target.value)}><option>Pendiente</option><option>Preparando</option><option>Enviado</option><option>Entregado</option><option>Cancelado</option></select></div></div>)}</div></>}
  {tab==='alertas'&&<><h3>Disponibilidad baja</h3><div className="adminTable">{products.filter(p=>Number(p.stockMl||0)<=20).slice(0,50).map(p=><div className="adminRow" key={p.id}><div><b>{p.name}</b><span>{p.brand}</span></div><input value={p.price5} onChange={e=>upd(p.id,'price5',e.target.value)} /><input value={p.price10} onChange={e=>upd(p.id,'price10',e.target.value)} /><input type="number" value={p.stockMl} onChange={e=>upd(p.id,'stockMl',Number(e.target.value))}/></div>)}</div></>}
  {tab==='sistema'&&<div className="systemBox"><h3>AREZ 3.0 preparado para base de datos</h3><p>Esta versión incluye la estructura para conectar Supabase/PostgreSQL. Cuando creemos la cuenta de Supabase, los precios, pedidos, clientes e inventario se guardarán en la nube y no solo en este navegador.</p><ul><li>Productos en base de datos real</li><li>Pedidos permanentes</li><li>Clientes registrados</li><li>Movimientos de inventario por mililitros</li><li>Preparación para Mercado Pago</li></ul></div>}
</main>
}

createRoot(document.getElementById('root')).render(<App/>)
