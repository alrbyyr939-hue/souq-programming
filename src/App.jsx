import { useEffect, useState } from 'react'
import { sb, configured } from './supabase'

const WA = import.meta.env.VITE_WHATSAPP || '966500000000'
const AD_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT
const AD_SLOT = import.meta.env.VITE_ADSENSE_SLOT
const CATS = ['مواقع وتطبيقات', 'قوالب', 'أكواد جاهزة', 'دورات', 'تصميم', 'استشارات']
const OWN_ADS = [
  { t: 'مساحة إعلانية متاحة', d: 'اعرض خدمتك أو منتجك لزوار سوق البرمجة.', cta: 'تواصل لمعرفة الأسعار' },
  { t: 'أعلن هنا', d: 'وصّل إعلانك للمبرمجين والمصممين.', cta: 'اطلب مساحتك' },
]

function Ad({ i = 0 }) {
  useEffect(() => {
    if (!AD_CLIENT) return
    if (!document.getElementById('adsense')) {
      const s = document.createElement('script')
      s.id = 'adsense'
      s.async = true
      s.crossOrigin = 'anonymous'
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CLIENT}`
      document.head.appendChild(s)
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}) } catch { /* ignore */ }
  }, [])
  if (AD_CLIENT) {
    return (
      <div className="card ad">
        <span className="adtag">إعلان</span>
        <ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client={AD_CLIENT}
          data-ad-slot={AD_SLOT} data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    )
  }
  const a = OWN_ADS[i % OWN_ADS.length]
  return (
    <a className="card ad" href={`https://wa.me/${WA}`} target="_blank" rel="noopener sponsored">
      <span className="adtag">إعلان</span><h3>{a.t}</h3><p>{a.d}</p><span className="price">{a.cta}</span>
    </a>
  )
}

function Modal({ onClose, children }) {
  return (
    <div className="ov" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}

function Auth({ onDone }) {
  const [mode, setMode] = useState('signup')
  const [f, setF] = useState({ role: '', name: '', phone: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function go() {
    setErr('')
    if (mode === 'signup' && (!f.role || f.name.trim().length < 2)) return setErr('اختر نوع حسابك واكتب اسمك')
    if (!f.email || f.password.length < 6) return setErr('اكتب البريد وكلمة مرور من 6 خانات على الأقل')
    setBusy(true)
    const r = mode === 'signup'
      ? await sb.auth.signUp({ email: f.email, password: f.password,
          options: { data: { name: f.name.trim(), phone: f.phone.trim(), role: f.role } } })
      : await sb.auth.signInWithPassword({ email: f.email, password: f.password })
    setBusy(false)
    if (r.error) return setErr(r.error.message)
    if (mode === 'signup' && !r.data.session) return setErr('أرسلنا رابط تأكيد على بريدك. أكده ثم سجل الدخول.')
    onDone()
  }

  return (
    <>
      <h2>{mode === 'signup' ? 'أهلاً بك في سوق البرمجة' : 'تسجيل الدخول'}</h2>
      {mode === 'signup' && (
        <>
          <p className="by">اختر نوع حسابك:</p>
          <div className="roles">
            <button className={'rb' + (f.role === 'buyer' ? ' on' : '')} onClick={() => setF({ ...f, role: 'buyer' })}>
              🛍️ مشتري<small>أتصفح وأطلب</small>
            </button>
            <button className={'rb' + (f.role === 'seller' ? ' on' : '')} onClick={() => setF({ ...f, role: 'seller' })}>
              💻 بائع<small>أبيع وأعرض تصاميمي</small>
            </button>
          </div>
          <label>الاسم</label><input value={f.name} onChange={set('name')} autoComplete="name" />
          <label>رقم الجوال</label><input value={f.phone} onChange={set('phone')} type="tel" inputMode="tel" />
        </>
      )}
      <label>البريد الإلكتروني</label>
      <input value={f.email} onChange={set('email')} type="email" dir="ltr" autoComplete="email" />
      <label>كلمة المرور</label>
      <input value={f.password} onChange={set('password')} type="password" dir="ltr" autoComplete="current-password" />
      <div className="err">{err}</div>
      <button className="btn" disabled={busy} onClick={go}>{busy ? 'لحظة...' : mode === 'signup' ? 'إنشاء حساب' : 'دخول'}</button>
      <button className="link" onClick={() => { setErr(''); setMode(mode === 'signup' ? 'login' : 'signup') }}>
        {mode === 'signup' ? 'عندي حساب، أبي أسجل دخول' : 'ما عندي حساب، أنشئ حساب جديد'}
      </button>
    </>
  )
}

function ItemForm({ user, profile, onDone }) {
  const [f, setF] = useState({ kind: 'service', cat: CATS[0], title: '', descr: '', price: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  async function go() {
    if (f.title.trim().length < 3 || f.descr.trim().length < 5 || !(Number(f.price) > 0)) return setErr('عبّ العنوان والوصف والسعر')
    setBusy(true)
    const { error } = await sb.from('items').insert({ seller_id: user.id, seller_name: profile.name, kind: f.kind,
      cat: f.cat, title: f.title.trim(), descr: f.descr.trim(), price: Number(f.price) })
    setBusy(false)
    if (error) return setErr(error.message)
    onDone()
  }
  return (
    <>
      <h2>أضف خدمة أو منتج</h2>
      <label>النوع</label>
      <select value={f.kind} onChange={set('kind')}><option value="service">خدمة</option><option value="product">منتج رقمي</option></select>
      <label>العنوان</label><input value={f.title} onChange={set('title')} />
      <label>التصنيف</label>
      <select value={f.cat} onChange={set('cat')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
      <label>الوصف</label><textarea rows="3" value={f.descr} onChange={set('descr')} />
      <label>السعر (ر.س)</label><input type="number" min="1" inputMode="numeric" value={f.price} onChange={set('price')} />
      <div className="err">{err}</div>
      <button className="btn" disabled={busy} onClick={go}>{busy ? 'لحظة...' : 'نشر'}</button>
    </>
  )
}

function PostForm({ user, profile, onDone }) {
  const [f, setF] = useState({ type: 'post', title: '', descr: '', link: '' })
  const [file, setFile] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    if (f.title.trim().length < 3) return setErr('اكتب عنواناً للتصميم')
    if (f.type === 'video' && !file && !/^https?:\/\//i.test(f.link)) return setErr('ارفع فيديو أو الصق رابطاً كاملاً')
    if (f.type === 'post' && !file && f.descr.trim().length < 5) return setErr('أضف صورة أو وصفاً')
    if (file && file.size > 50 * 1024 * 1024) return setErr('الحد الأقصى للملف 50 ميجا')
    setBusy(true)
    let img_url = null
    let video_url = f.type === 'video' && f.link ? f.link : null
    if (file) {
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
      const path = `${user.id}/${Date.now()}.${ext}`
      const up = await sb.storage.from('designs').upload(path, file)
      if (up.error) { setBusy(false); return setErr(up.error.message) }
      const url = sb.storage.from('designs').getPublicUrl(path).data.publicUrl
      if (f.type === 'video') video_url = url
      else img_url = url
    }
    const { error } = await sb.from('posts').insert({ seller_id: user.id, seller_name: profile.name, type: f.type,
      title: f.title.trim(), descr: f.descr.trim() || null, img_url, video_url })
    setBusy(false)
    if (error) return setErr(error.message)
    onDone()
  }
  return (
    <>
      <h2>انشر تصميمك</h2>
      <label>النوع</label>
      <select value={f.type} onChange={(e) => { setF({ ...f, type: e.target.value }); setFile(null) }}>
        <option value="post">منشور (صورة ونص)</option><option value="video">فيديو</option>
      </select>
      <label>العنوان</label><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <label>الوصف</label><textarea rows="3" value={f.descr} onChange={(e) => setF({ ...f, descr: e.target.value })} />
      <label>{f.type === 'video' ? 'ملف الفيديو (حتى 50 ميجا)' : 'صورة التصميم'}</label>
      <input key={f.type} type="file" accept={f.type === 'video' ? 'video/*' : 'image/*'} onChange={(e) => setFile(e.target.files[0] || null)} />
      {f.type === 'video' && (
        <>
          <label>أو رابط فيديو (يوتيوب، تيك توك...)</label>
          <input dir="ltr" type="url" placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        </>
      )}
      <div className="err">{err}</div>
      <button className="btn" disabled={busy} onClick={go}>{busy ? 'جاري الرفع...' : 'نشر'}</button>
    </>
  )
}

function Post({ p }) {
  const stored = p.video_url?.includes('/storage/v1/object/public/')
  const safe = p.video_url && /^https?:\/\//i.test(p.video_url)
  return (
    <div className="card post">
      {p.img_url && <img src={p.img_url} alt={p.title} loading="lazy" />}
      {safe && (stored
        ? <video src={p.video_url} controls preload="metadata" playsInline />
        : <a className="vid" href={p.video_url} target="_blank" rel="noopener noreferrer">▶ شاهد الفيديو</a>)}
      <div className="kind">{p.type === 'video' ? 'فيديو' : 'منشور تصميم'}</div>
      <h3>{p.title}</h3>
      {p.descr && <p>{p.descr}</p>}
      <div className="by">من {p.seller_name}</div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [items, setItems] = useState([])
  const [posts, setPosts] = useState([])
  const [kind, setKind] = useState('all')
  const [cat, setCat] = useState('all')
  const [term, setTerm] = useState('')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem('souq_cart')) || {} } catch { return {} } })

  const user = session?.user
  const seller = profile?.role === 'seller'
  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2200) }

  async function loadAll() {
    const [a, b] = await Promise.all([
      sb.from('items').select('*').order('created_at', { ascending: false }),
      sb.from('posts').select('*').order('created_at', { ascending: false }),
    ])
    setItems(a.data || [])
    setPosts(b.data || [])
  }
  async function loadProfile(u) {
    const { data } = await sb.from('profiles').select('*').eq('id', u.id).single()
    setProfile(data)
  }

  useEffect(() => {
    loadAll()
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
      if (!data.session) setModal('auth')
    })
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (user) loadProfile(user); else setProfile(null) }, [user?.id])
  useEffect(() => { try { localStorage.setItem('souq_cart', JSON.stringify(cart)) } catch { /* ignore */ } }, [cart])

  const t = term.trim().toLowerCase()
  const shownItems = items.filter((x) => (kind === 'all' || x.kind === kind) && (cat === 'all' || x.cat === cat)
    && (!t || `${x.title} ${x.descr} ${x.cat}`.toLowerCase().includes(t)))
  const shownPosts = posts.filter((p) => !t || `${p.title} ${p.descr || ''}`.toLowerCase().includes(t))
  const count = Object.values(cart).reduce((a, c) => a + c.qty, 0)
  const total = Object.values(cart).reduce((a, c) => a + c.qty * c.item.price, 0)

  const add = (item) => { setCart({ ...cart, [item.id]: { item, qty: (cart[item.id]?.qty || 0) + 1 } }); say('انضاف للسلة') }
  const step = (id, d) => {
    const n = { ...cart }
    n[id] = { ...n[id], qty: n[id].qty + d }
    if (n[id].qty <= 0) delete n[id]
    setCart(n)
  }
  function order() {
    if (!user || !profile) return setModal('auth')
    const lines = Object.values(cart).map((c) => `- ${c.item.title} × ${c.qty} = ${c.item.price * c.qty} ر.س`)
    const msg = `طلب جديد من سوق البرمجة\nالاسم: ${profile.name}\nالجوال: ${profile.phone || '-'}\n\n${lines.join('\n')}\n\nالمجموع: ${total} ر.س`
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank')
    setCart({})
    setModal(null)
    say('تم تجهيز الطلب في واتساب')
  }
  async function becomeSeller() {
    const { error } = await sb.from('profiles').update({ role: 'seller' }).eq('id', user.id)
    if (error) return say(error.message)
    await loadProfile(user)
    setModal(null)
    say('صار حسابك بائع')
  }
  async function logout() { await sb.auth.signOut(); setModal('auth') }

  const kinds = [['all', 'الكل'], ['service', 'خدمات'], ['product', 'منتجات'], ['gallery', 'المعرض']]
  const cards = []
  shownItems.forEach((x, i) => {
    cards.push(
      <div className="card" key={x.id}>
        <div className="ico">{x.kind === 'service' ? '⚙️' : '📦'}</div>
        <div className="kind">{x.kind === 'service' ? 'خدمة' : 'منتج رقمي'} - {x.cat}</div>
        <h3>{x.title}</h3><p>{x.descr}</p><div className="by">من {x.seller_name}</div>
        <div className="price">{x.kind === 'service' ? 'يبدأ من ' : ''}{Number(x.price)} ر.س</div>
        <button className={'btn' + (cart[x.id] ? ' alt' : '')} onClick={() => add(x)}>
          {cart[x.id] ? `في السلة (${cart[x.id].qty})` : 'أضف للسلة'}
        </button>
      </div>)
    if ((i + 1) % 4 === 0) cards.push(<Ad key={'ad' + i} i={i} />)
  })

  return (
    <>
      {!configured && <div className="warn">لم يتم ربط Supabase. أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في إعدادات المشروع.</div>}
      <header>
        <div className="row">
          <div className="logo">سوق البرمجة
            <small>{profile ? `أهلاً ${profile.name} (${seller ? 'بائع' : 'مشتري'})` : 'خدمات ومنتجات رقمية'}</small>
          </div>
          <button className="ib" aria-label="حسابي" onClick={() => setModal(user ? 'account' : 'auth')}>👤</button>
          <button className="ib" aria-label="السلة" onClick={() => setModal('cart')}>🛒{count > 0 && <span className="badge">{count}</span>}</button>
        </div>
        <input className="search" type="search" placeholder="ابحث عن خدمة أو منتج" value={term} onChange={(e) => setTerm(e.target.value)} />
        <div className="chips">
          {kinds.map(([k, l]) => <button key={k} className={'chip' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>{l}</button>)}
        </div>
        {kind !== 'gallery' && (
          <div className="chips">
            <button className={'chip' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>كل التصنيفات</button>
            {CATS.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        )}
      </header>
      <main>
        <div className="grid">
          {kind === 'gallery'
            ? (shownPosts.length ? shownPosts.map((p) => <Post key={p.id} p={p} />) : <div className="empty">ما فيه تصاميم بعد. أول بائع ينشر يظهر هنا.</div>)
            : (cards.length ? cards : <div className="empty">{ready ? 'ما لقينا نتائج. جرب كلمة ثانية أو غيّر التصنيف.' : 'جاري التحميل...'}</div>)}
        </div>
        {seller && (
          <div style={{ marginTop: 16 }}>
            <button className="btn" onClick={() => setModal('item')}>+ أضف خدمة أو منتج</button>
            <button className="btn alt" style={{ marginTop: 8 }} onClick={() => setModal('post')}>+ انشر تصميمك في المعرض</button>
          </div>
        )}
        <div style={{ marginTop: 16 }}><Ad i={1} /></div>
      </main>

      {modal === 'auth' && <Modal onClose={() => user && setModal(null)}><Auth onDone={() => setModal(null)} /></Modal>}
      {modal === 'account' && user && (
        <Modal onClose={() => setModal(null)}>
          <h2>حسابي</h2>
          <p>الاسم: {profile?.name}<br />النوع: {seller ? 'بائع' : 'مشتري'}<br />البريد: {user.email}</p>
          {!seller && <button className="btn" style={{ marginBottom: 8 }} onClick={becomeSeller}>التحويل إلى حساب بائع</button>}
          <button className="btn alt" onClick={logout}>تسجيل الخروج</button>
        </Modal>
      )}
      {modal === 'item' && seller && <Modal onClose={() => setModal(null)}><ItemForm user={user} profile={profile} onDone={() => { setModal(null); loadAll(); say('تم النشر') }} /></Modal>}
      {modal === 'post' && seller && <Modal onClose={() => setModal(null)}><PostForm user={user} profile={profile} onDone={() => { setModal(null); setKind('gallery'); loadAll(); say('تم النشر في المعرض') }} /></Modal>}
      {modal === 'cart' && (
        <Modal onClose={() => setModal(null)}>
          <h2>السلة</h2>
          {count === 0 ? <div className="empty">السلة فاضية. أضف خدمة أو منتج وارجع.</div> : (
            <>
              {Object.values(cart).map((c) => (
                <div className="ci" key={c.item.id}>
                  <b>{c.item.title}<br /><span className="by">{Number(c.item.price)} ر.س</span></b>
                  <span className="q row"><button onClick={() => step(c.item.id, -1)}>-</button><span>{c.qty}</span><button onClick={() => step(c.item.id, 1)}>+</button></span>
                </div>
              ))}
              <div className="tot"><span>المجموع</span><span>{total} ر.س</span></div>
              <button className="btn" onClick={order}>{user ? 'اطلب عبر واتساب' : 'سجل الدخول للمتابعة'}</button>
            </>
          )}
        </Modal>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
