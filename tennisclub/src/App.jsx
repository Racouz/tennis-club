import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'

// ─── Config ──────────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'tennis2025'
const MAX_PLAYERS    = 2
const LEVELS         = ['Débutant', 'Intermédiaire', 'Avancé']
const PREMIER_URL    = 'https://www.premier-service.fr/_start/index.php?club=57920428'
const VIEWS = {
  LOGIN:'login', PLAYERS:'players', NEW_PLAYER:'new_player',
  POLLS:'polls', NEW_POLL:'new_poll', POLL_DETAIL:'poll_detail',
  HISTORY:'history', HISTORY_DETAIL:'history_detail',
}

// Code personnel = initiales (maj) + 4 derniers chiffres du tél
function makeCode(name, phone) {
  const initials = name.trim().split(/\s+/).map(w => w[0].toUpperCase()).join('')
  const digits   = phone.replace(/\D/g, '').slice(-4)
  return `${initials}${digits}`
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtDate      = d => new Date(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})
const fmtDateShort = d => new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})
const fmtTime      = d => new Date(d).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})

const smsText = (poll, players) => {
  const creator = players.find(p => p.id === poll.creator_id)
  return `🎾 ${poll.title}\n📅 ${fmtDate(poll.date)} à ${fmtTime(poll.date)}${creator ? `\nOrganisé par : ${creator.name}` : ''}\n\nConfirmez-vous votre présence ? Répondez OUI ou NON.`
}

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:#0a1628;}
  ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#2a3f5f;border-radius:4px}
  input,select,textarea{outline:none;}
  button{cursor:pointer;font-family:'DM Sans',sans-serif;}
  .card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:16px;}
  .btn-p{background:#c8f53a;color:#0a1628;border:none;border-radius:10px;padding:11px 20px;font-weight:600;font-size:14px;transition:all .2s;}
  .btn-p:hover{background:#d4fa50;transform:translateY(-1px);}
  .btn-g{background:transparent;border:1px solid rgba(255,255,255,0.15);color:#f0f4f8;border-radius:10px;padding:11px 20px;font-size:14px;transition:all .2s;}
  .btn-g:hover{border-color:rgba(255,255,255,0.3);background:rgba(255,255,255,0.05);}
  .btn-danger{background:rgba(255,80,80,.12);border:1px solid rgba(255,80,80,.25);color:#ff6b6b;border-radius:10px;padding:11px 20px;font-size:14px;transition:all .2s;}
  .inp{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:11px 14px;color:#f0f4f8;font-family:'DM Sans',sans-serif;font-size:14px;width:100%;transition:border .2s;}
  .inp:focus{border-color:#c8f53a;}
  .inp::placeholder{color:rgba(255,255,255,0.3);}
  .chip{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:20px;font-size:12px;font-weight:500;}
  .nav-btn{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 12px;border:none;background:transparent;color:rgba(255,255,255,0.4);font-size:11px;cursor:pointer;transition:color .2s;position:relative;}
  .nav-btn.active{color:#c8f53a;}
  .nav-btn svg{width:20px;height:20px;}
  .slide{animation:sli .3s ease;}
  @keyframes sli{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .pill-yes{background:rgba(100,220,130,.15);color:#64dc82;border:1px solid rgba(100,220,130,.25);}
  .pill-no{background:rgba(255,80,80,.12);color:#ff6b6b;border:1px solid rgba(255,80,80,.2);}
  .pill-pending{background:rgba(255,190,60,.12);color:#ffbe3c;border:1px solid rgba(255,190,60,.2);}
  .pill-waitlist{background:rgba(160,100,255,.15);color:#b07fff;border:1px solid rgba(160,100,255,.25);}
  .lvl-d{background:rgba(100,180,255,.12);color:#64b4ff;}
  .lvl-i{background:rgba(200,245,58,.12);color:#c8f53a;}
  .lvl-a{background:rgba(255,120,60,.12);color:#ff783c;}
  select option{background:#1a2d48;}
  .sms-box{background:rgba(200,245,58,.06);border:1px dashed rgba(200,245,58,.25);border-radius:12px;padding:14px;font-size:13px;color:rgba(255,255,255,.7);line-height:1.6;white-space:pre-wrap;}
  .pb{height:6px;background:rgba(255,255,255,.07);border-radius:3px;overflow:hidden;}
  .pf{height:100%;border-radius:3px;background:linear-gradient(90deg,#c8f53a,#64dc82);transition:width .5s ease;}
  .shake{animation:shake .4s;}
  @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
  .badge{position:absolute;top:3px;right:6px;width:16px;height:16px;background:#c8f53a;border-radius:50%;font-size:10px;color:#0a1628;font-weight:700;display:flex;align-items:center;justify-content:center;}
  .hrow{display:flex;align-items:center;gap:12px;padding:12px;cursor:pointer;transition:background .15s;border-radius:12px;}
  .hrow:hover{background:rgba(255,255,255,.04);}
  .code-box{background:rgba(200,245,58,.08);border:1px solid rgba(200,245,58,.2);border-radius:10px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;}
  .avatar{display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-weight:700;}
  .spinner{width:32px;height:32px;border:3px solid rgba(255,255,255,.1);border-top-color:#c8f53a;border-radius:50%;animation:spin .8s linear infinite;}
  @keyframes spin{to{transform:rotate(360deg)}}
`

// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [role,       setRole]       = useState(null) // null | 'admin' | player object
  const [codeInput,  setCodeInput]  = useState('')
  const [codeError,  setCodeError]  = useState(false)
  const [view,       setView]       = useState(VIEWS.POLLS)
  const [players,    setPlayers]    = useState([])
  const [polls,      setPolls]      = useState([])
  const [history,    setHistory]    = useState([])
  const [selPoll,    setSelPoll]    = useState(null)
  const [selHistory, setSelHistory] = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [saving,     setSaving]     = useState(false)
  const [notif,      setNotif]      = useState(null)
  const [newPlayer,  setNewPlayer]  = useState({name:'',phone:'',level:'Intermédiaire'})
  const [pollForm,   setPollForm]   = useState({title:'',date:'',time:'10:00',notes:''})

  const isAdmin = role === 'admin'
  const me      = role && role !== 'admin' ? role : null // player object
  const myCode  = me ? makeCode(me.name, me.phone) : null

  // ── Notification helper ──
  const notify = (msg, type='success') => {
    setNotif({msg, type})
    setTimeout(() => setNotif(null), 3200)
  }

  // ── Load data ──
  const loadAll = useCallback(async () => {
    setLoading(true)
    const [{ data: p }, { data: po }, { data: h }] = await Promise.all([
      supabase.from('players').select('*').order('name'),
      supabase.from('polls').select('*, poll_responses(*)').order('created_at', { ascending: false }),
      supabase.from('history').select('*, history_players(player_id)').order('closed_at', { ascending: false }),
    ])
    setPlayers(p || [])
    // Normalize polls: attach responses as players array
    setPolls((po || []).map(poll => ({
      ...poll,
      players: (poll.poll_responses || []).map(r => ({ playerId: r.player_id, status: r.status }))
    })))
    setHistory((h || []).map(m => ({
      ...m,
      players: (m.history_players || []).map(r => r.player_id)
    })))
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // Keep selPoll in sync
  useEffect(() => {
    if (selPoll) {
      const updated = polls.find(p => p.id === selPoll.id)
      if (updated) setSelPoll(updated)
    }
  }, [polls])

  // ── Realtime subscription ──
  useEffect(() => {
    const channel = supabase
      .channel('db-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => loadAll())
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [loadAll])

  // ── Auth ──
  const handleLogin = () => {
    const code = codeInput.trim().toUpperCase()
    if (code === ADMIN_PASSWORD.toUpperCase()) {
      setRole('admin'); setCodeInput(''); setCodeError(false); return
    }
    const found = players.find(p => makeCode(p.name, p.phone) === code)
    if (found) {
      setRole(found); setCodeInput(''); setCodeError(false)
    } else {
      setCodeError(true); setTimeout(() => setCodeError(false), 1500)
    }
  }

  const logout = () => { setRole(null); setView(VIEWS.POLLS); setSelPoll(null) }

  // ── Poll helpers ──
  const canEditPoll = poll => isAdmin || poll.creator_id === me?.id
  const openPolls   = polls.filter(p => p.status === 'open')

  const getEffectiveStatus = (pollPlayers, playerId, newStatus) => {
    if (newStatus !== 'yes') return newStatus
    const confirmedOthers = pollPlayers.filter(p => p.playerId !== playerId && p.status === 'yes').length
    return confirmedOthers >= MAX_PLAYERS ? 'waitlist' : 'yes'
  }

  // ── Create poll ──
  const createPoll = async () => {
    if (!pollForm.title || !pollForm.date) { notify('Titre et date sont requis.', 'error'); return }
    setSaving(true)
    const dt = new Date(`${pollForm.date}T${pollForm.time}`)
    const { data: poll, error } = await supabase.from('polls').insert({
      title: pollForm.title,
      date: dt.toISOString(),
      notes: pollForm.notes || null,
      creator_id: me?.id || null,
      status: 'open',
    }).select().single()

    if (error || !poll) { notify('Erreur lors de la création.', 'error'); setSaving(false); return }

    // Insert responses for all players (creator = yes, others = pending)
    const responses = players.map(p => ({
      poll_id: poll.id,
      player_id: p.id,
      status: p.id === me?.id ? 'yes' : 'pending',
    }))
    await supabase.from('poll_responses').insert(responses)

    setPollForm({title:'',date:'',time:'10:00',notes:''})
    setSaving(false)
    notify('Sondage envoyé à tous les joueurs !')
    await loadAll()
    const fresh = polls.find(p => p.id === poll.id) || { ...poll, players: responses.map(r => ({ playerId: r.player_id, status: r.status })) }
    setSelPoll(fresh)
    setView(VIEWS.POLL_DETAIL)
  }

  // ── Vote ──
  const setMyVote = async (pollId, status) => {
    if (!me) return
    const poll = polls.find(p => p.id === pollId)
    const effStatus = getEffectiveStatus(poll.players, me.id, status)
    if (effStatus === 'waitlist') notify('Créneau complet — vous êtes sur liste d\'attente.', 'info')
    await supabase.from('poll_responses')
      .update({ status: effStatus })
      .eq('poll_id', pollId)
      .eq('player_id', me.id)
    loadAll()
  }

  const setAnyVote = async (pollId, playerId, status) => {
    const poll = polls.find(p => p.id === pollId)
    const effStatus = getEffectiveStatus(poll.players, playerId, status)
    await supabase.from('poll_responses')
      .update({ status: effStatus })
      .eq('poll_id', pollId)
      .eq('player_id', playerId)
    loadAll()
  }

  // ── Confirm match ──
  const confirmMatch = async (poll) => {
    setSaving(true)
    const confirmed = poll.players.filter(p => p.status === 'yes')
    const { data: entry } = await supabase.from('history').insert({
      title: poll.title,
      date: poll.date,
      creator_id: poll.creator_id,
    }).select().single()

    if (entry) {
      await supabase.from('history_players').insert(
        confirmed.map(p => ({ history_id: entry.id, player_id: p.playerId }))
      )
    }
    await supabase.from('polls').update({ status: 'closed' }).eq('id', poll.id)
    setSaving(false)
    notify('Match confirmé et archivé !')
    loadAll()
  }

  // ── Delete poll ──
  const deletePoll = async (pollId) => {
    await supabase.from('poll_responses').delete().eq('poll_id', pollId)
    await supabase.from('polls').delete().eq('id', pollId)
    setView(VIEWS.POLLS)
    notify('Sondage supprimé.')
    loadAll()
  }

  // ── Add player (admin) ──
  const addPlayer = async () => {
    if (!newPlayer.name || !newPlayer.phone) { notify('Nom et téléphone requis.', 'error'); return }
    setSaving(true)
    const code = makeCode(newPlayer.name, newPlayer.phone)
    const { error } = await supabase.from('players').insert({
      name: newPlayer.name,
      phone: newPlayer.phone,
      level: newPlayer.level,
      code,
    })
    if (error) { notify('Erreur : ' + error.message, 'error'); setSaving(false); return }
    setNewPlayer({name:'',phone:'',level:'Intermédiaire'})
    setSaving(false)
    setView(VIEWS.PLAYERS)
    notify(`Joueur ajouté — code : ${code}`)
    loadAll()
  }

  // ── Delete player (admin) ──
  const deletePlayer = async (id) => {
    await supabase.from('players').delete().eq('id', id)
    notify('Joueur supprimé.')
    loadAll()
  }

  // ─── Render helpers ──────────────────────────────────────────────────────────
  const Avatar = ({ player, size=40, fontSize=16 }) => (
    <div className="avatar" style={{
      width:size, height:size, borderRadius:size*0.3,
      background:`hsl(${(player.id*137)%360},45%,30%)`, fontSize, flexShrink:0,
    }}>{player.name.charAt(0)}</div>
  )

  const LevelChip = ({ level }) => (
    <span className={`chip ${level==='Débutant'?'lvl-d':level==='Intermédiaire'?'lvl-i':'lvl-a'}`} style={{fontSize:11}}>{level}</span>
  )

  const BackBtn = ({ to, label='Retour' }) => (
    <button onClick={() => setView(to)} style={{background:'none',border:'none',color:'rgba(255,255,255,.5)',fontSize:13,marginBottom:16,display:'flex',alignItems:'center',gap:6}}>
      ← {label}
    </button>
  )

  const SectionTitle = ({ children, sub }) => (
    <div style={{marginBottom:16}}>
      <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:20}}>{children}</div>
      {sub && <div style={{fontSize:12,color:'rgba(255,255,255,.4)',marginTop:2}}>{sub}</div>}
    </div>
  )

  const StatusBadge = ({ status }) => (
    <span style={{padding:'3px 9px',borderRadius:6,fontSize:11,fontWeight:600,flexShrink:0,
      background:status==='open'?'rgba(200,245,58,.15)':'rgba(255,255,255,.06)',
      color:status==='open'?'#c8f53a':'rgba(255,255,255,.3)'}}>
      {status==='open'?'● Ouvert':'✓ Fermé'}
    </span>
  )

  const PollCard = ({ poll }) => {
    const yes      = poll.players.filter(p=>p.status==='yes').length
    const waitlist = poll.players.filter(p=>p.status==='waitlist').length
    const isFull   = yes >= MAX_PLAYERS
    const creator  = players.find(p=>p.id===poll.creator_id)
    const myEntry  = poll.players.find(p=>p.playerId===me?.id)
    return (
      <div className="card" style={{padding:16,cursor:'pointer'}} onClick={()=>{setSelPoll(poll);setView(VIEWS.POLL_DETAIL)}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
          <div style={{flex:1,paddingRight:8}}>
            <div style={{fontWeight:600,fontSize:15,marginBottom:2}}>{poll.title}</div>
            <div style={{fontSize:12,color:'rgba(255,255,255,.45)'}}>{fmtDate(poll.date)} · {fmtTime(poll.date)}</div>
          </div>
          <StatusBadge status={poll.status}/>
        </div>
        <div style={{fontSize:12,color:'rgba(255,255,255,.4)',marginBottom:8,display:'flex',gap:14}}>
          {creator && <span>👤 {creator.name}</span>}
          {isFull && poll.status==='open' && <span style={{color:'#b07fff'}}>🔒 Complet{waitlist>0?` · ${waitlist} en attente`:''}</span>}
        </div>
        {myEntry && poll.status==='open' && (
          <div style={{marginBottom:8}}>
            <span className={`chip pill-${myEntry.status}`} style={{fontSize:11}}>
              {myEntry.status==='yes'?'✓ Tu participes':myEntry.status==='no'?'✗ Tu déclines':myEntry.status==='waitlist'?'⏳ Liste d\'attente':'⏳ En attente'}
            </span>
          </div>
        )}
        <div className="pb"><div className="pf" style={{width:`${Math.min(yes/MAX_PLAYERS*100,100)}%`,background:isFull?'linear-gradient(90deg,#64dc82,#64dc82)':undefined}}/></div>
        <div style={{display:'flex',justifyContent:'space-between',marginTop:6}}>
          <div style={{fontSize:11,color:'rgba(255,255,255,.35)'}}>{yes}/{MAX_PLAYERS} confirmé{yes>1?'s':''}</div>
          <div style={{fontSize:11,color:isFull?'#64dc82':'rgba(255,255,255,.3)'}}>{isFull?'✓ Complet':''}</div>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════════
  return (
    <div style={{minHeight:'100vh',background:'#0a1628',fontFamily:"'DM Sans',sans-serif",color:'#f0f4f8'}}>
      <style>{CSS}</style>

      {/* BG glow */}
      <div style={{position:'fixed',top:-100,right:-100,width:400,height:400,borderRadius:'50%',background:'radial-gradient(circle,rgba(200,245,58,.07) 0%,transparent 70%)',pointerEvents:'none'}}/>
      <div style={{position:'fixed',bottom:-80,left:-80,width:300,height:300,borderRadius:'50%',background:'radial-gradient(circle,rgba(100,180,255,.05) 0%,transparent 70%)',pointerEvents:'none'}}/>

      {/* Notification */}
      {notif && (
        <div style={{position:'fixed',top:20,left:'50%',transform:'translateX(-50%)',zIndex:999,
          background:notif.type==='error'?'rgba(255,80,80,.95)':notif.type==='info'?'rgba(160,100,255,.95)':'rgba(200,245,58,.95)',
          color:notif.type==='error'||notif.type==='info'?'#fff':'#0a1628',
          padding:'12px 22px',borderRadius:12,fontSize:13,fontWeight:600,
          boxShadow:'0 8px 30px rgba(0,0,0,.3)',animation:'sli .3s ease',whiteSpace:'nowrap',maxWidth:'90vw'}}>
          {notif.msg}
        </div>
      )}

      <div style={{maxWidth:480,margin:'0 auto',minHeight:'100vh',display:'flex',flexDirection:'column'}}>

        {/* ══ LOGIN ══════════════════════════════════════════════════════════════ */}
        {!role && (
          <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:32}}>
            <div style={{width:68,height:68,borderRadius:20,background:'#c8f53a',display:'flex',alignItems:'center',justifyContent:'center',fontSize:36,marginBottom:24}}>🎾</div>
            <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:28,marginBottom:6,textAlign:'center'}}>TennisClub</div>
            <div style={{fontSize:13,color:'rgba(255,255,255,.4)',marginBottom:36,textAlign:'center'}}>Entrez votre code personnel</div>

            {loading ? (
              <div className="spinner"/>
            ) : (
              <div style={{width:'100%',maxWidth:300}}>
                <input
                  className={`inp ${codeError?'shake':''}`}
                  placeholder="Votre code (ex: SM5678)"
                  value={codeInput}
                  onChange={e=>setCodeInput(e.target.value.toUpperCase())}
                  onKeyDown={e=>e.key==='Enter'&&handleLogin()}
                  style={{textAlign:'center',fontSize:20,letterSpacing:3,marginBottom:12,fontWeight:600}}
                />
                {codeError && <div style={{textAlign:'center',color:'#ff6b6b',fontSize:12,marginBottom:8}}>Code incorrect — contactez l'organisateur</div>}
                <button className="btn-p" onClick={handleLogin} style={{width:'100%',padding:14,fontSize:15}}>Accéder →</button>

                <div style={{marginTop:24,padding:14,background:'rgba(255,255,255,.03)',borderRadius:12,border:'1px solid rgba(255,255,255,.07)',fontSize:12,color:'rgba(255,255,255,.4)',lineHeight:1.7}}>
                  <div style={{fontWeight:600,color:'rgba(255,255,255,.6)',marginBottom:4}}>💡 Mon code ?</div>
                  Initiales + 4 derniers chiffres du tél<br/>
                  <span style={{color:'rgba(200,245,58,.7)'}}>Sophie Martin · 06 12 34 <b>56 78</b> → SM5678</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ APP ════════════════════════════════════════════════════════════════ */}
        {role && (
          <>
            {/* Header */}
            <div style={{padding:'20px 20px 0',display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <div style={{width:32,height:32,borderRadius:8,background:'#c8f53a',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🎾</div>
                <div>
                  <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:17,letterSpacing:-.5}}>TennisClub</div>
                  <div style={{fontSize:10,color:'rgba(255,255,255,.35)'}}>{isAdmin?'👑 Admin':me?`👤 ${me.name}`:''}</div>
                </div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                {saving && <div className="spinner" style={{width:18,height:18,borderWidth:2}}/>}
                <button onClick={logout} style={{background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.09)',color:'rgba(255,255,255,.4)',borderRadius:8,padding:'5px 12px',fontSize:12}}>
                  Déco.
                </button>
              </div>
            </div>

            {/* Content */}
            <div style={{flex:1,padding:'16px 20px 90px',overflowY:'auto'}}>

              {/* ─── POLLS ──────────────────────────────────────────────────── */}
              {view===VIEWS.POLLS && (
                <div className="slide">
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                    <SectionTitle sub={`${openPolls.length} en cours`}>Sondages</SectionTitle>
                    <button className="btn-p" onClick={()=>setView(VIEWS.NEW_POLL)} style={{padding:'8px 14px',fontSize:13}}>+ Créer</button>
                  </div>
                  {loading ? (
                    <div style={{display:'flex',justifyContent:'center',padding:40}}><div className="spinner"/></div>
                  ) : polls.length===0 ? (
                    <div style={{textAlign:'center',padding:'60px 20px',color:'rgba(255,255,255,.3)'}}>
                      <div style={{fontSize:40,marginBottom:12}}>📋</div>
                      <div style={{fontSize:14}}>Aucun sondage pour l'instant</div>
                      <div style={{fontSize:12,marginTop:4}}>Créez le premier !</div>
                    </div>
                  ) : (
                    <div style={{display:'flex',flexDirection:'column',gap:10}}>
                      {openPolls.length>0 && <>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.3)',fontWeight:600,textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>En cours</div>
                        {openPolls.map(poll=><PollCard key={poll.id} poll={poll}/>)}
                      </>}
                      {polls.filter(p=>p.status==='closed').length>0 && <>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.3)',fontWeight:600,textTransform:'uppercase',letterSpacing:1,margin:'8px 0 4px'}}>Terminés</div>
                        {polls.filter(p=>p.status==='closed').map(poll=><PollCard key={poll.id} poll={poll}/>)}
                      </>}
                    </div>
                  )}
                </div>
              )}

              {/* ─── NEW POLL ────────────────────────────────────────────────── */}
              {view===VIEWS.NEW_POLL && (
                <div className="slide">
                  <BackBtn to={VIEWS.POLLS} label="Sondages"/>
                  <SectionTitle>Créer un sondage</SectionTitle>
                  {!isAdmin && me && (
                    <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 14px',background:'rgba(200,245,58,.06)',border:'1px solid rgba(200,245,58,.15)',borderRadius:12,marginBottom:16}}>
                      <Avatar player={me} size={36} fontSize={15}/>
                      <div>
                        <div style={{fontSize:13,fontWeight:600}}>{me.name}</div>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>Organisateur du match</div>
                      </div>
                    </div>
                  )}
                  <div style={{display:'flex',flexDirection:'column',gap:14}}>
                    <div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Titre du match</div>
                      <input className="inp" placeholder="Entraînement samedi matin" value={pollForm.title} onChange={e=>setPollForm(f=>({...f,title:e.target.value}))}/>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                      <div>
                        <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Date</div>
                        <input type="date" className="inp" value={pollForm.date} onChange={e=>setPollForm(f=>({...f,date:e.target.value}))}/>
                      </div>
                      <div>
                        <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Heure</div>
                        <input type="time" className="inp" value={pollForm.time} onChange={e=>setPollForm(f=>({...f,time:e.target.value}))}/>
                      </div>
                    </div>
                    <div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Notes (optionnel)</div>
                      <textarea className="inp" rows={2} placeholder="Apportez vos raquettes…" value={pollForm.notes} onChange={e=>setPollForm(f=>({...f,notes:e.target.value}))} style={{resize:'none'}}/>
                    </div>
                    <div style={{background:'rgba(255,255,255,.03)',border:'1px solid rgba(255,255,255,.07)',borderRadius:12,padding:'12px 14px',fontSize:12,color:'rgba(255,255,255,.4)',display:'flex',alignItems:'center',gap:8}}>
                      <span style={{fontSize:16}}>👥</span>
                      <span>Envoyé à tous les <strong style={{color:'rgba(255,255,255,.6)'}}>{players.length} joueurs</strong> du club</span>
                    </div>
                    <button className="btn-p" onClick={createPoll} disabled={saving} style={{padding:14,fontSize:15,opacity:saving?0.6:1}}>
                      {saving?'Création…':'🎾 Envoyer le sondage'}
                    </button>
                  </div>
                </div>
              )}

              {/* ─── POLL DETAIL ─────────────────────────────────────────────── */}
              {view===VIEWS.POLL_DETAIL && selPoll && (() => {
                const yes      = selPoll.players.filter(p=>p.status==='yes').length
                const pend     = selPoll.players.filter(p=>p.status==='pending').length
                const no       = selPoll.players.filter(p=>p.status==='no').length
                const waitlist = selPoll.players.filter(p=>p.status==='waitlist').length
                const isFull   = yes >= MAX_PLAYERS
                const creator  = players.find(p=>p.id===selPoll.creator_id)
                const myEntry  = selPoll.players.find(p=>p.playerId===me?.id)
                const canEdit  = canEditPoll(selPoll)
                const isOpen   = selPoll.status==='open'
                const colors   = {yes:'#64dc82',waitlist:'#b07fff',pending:'#ffbe3c',no:'#ff6b6b'}

                return (
                  <div className="slide">
                    <BackBtn to={VIEWS.POLLS} label="Sondages"/>

                    {/* Header */}
                    <div className="card" style={{padding:18,marginBottom:14}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10}}>
                        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:18,flex:1,paddingRight:10}}>{selPoll.title}</div>
                        <StatusBadge status={selPoll.status}/>
                      </div>
                      <div style={{fontSize:13,color:'rgba(255,255,255,.55)',marginBottom:creator?8:14}}>
                        📅 {fmtDate(selPoll.date)} · {fmtTime(selPoll.date)}
                      </div>
                      {creator && (
                        <div style={{fontSize:12,color:'rgba(255,255,255,.4)',marginBottom:14,display:'flex',alignItems:'center',gap:6}}>
                          <Avatar player={creator} size={20} fontSize={10}/>
                          Organisé par <strong style={{color:'rgba(255,255,255,.6)'}}>{creator.name}</strong>
                        </div>
                      )}

                      {/* 2 spots visual */}
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:12}}>
                        {[0,1].map(i => {
                          const confirmed = selPoll.players.filter(p=>p.status==='yes')
                          const occupant  = confirmed[i] ? players.find(p=>p.id===confirmed[i].playerId) : null
                          return (
                            <div key={i} style={{borderRadius:12,padding:'12px',border:`1px solid ${occupant?'rgba(100,220,130,.3)':'rgba(255,255,255,.08)'}`,background:occupant?'rgba(100,220,130,.06)':'rgba(255,255,255,.02)',textAlign:'center'}}>
                              {occupant ? (
                                <>
                                  <div style={{margin:'0 auto 6px',width:32,height:32,borderRadius:10,background:`hsl(${(occupant.id*137)%360},45%,30%)`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:14}}>{occupant.name.charAt(0)}</div>
                                  <div style={{fontSize:12,fontWeight:600,marginTop:4}}>{occupant.name.split(' ')[0]}</div>
                                  <div style={{fontSize:10,color:'#64dc82',marginTop:2}}>✓ Confirmé</div>
                                </>
                              ) : (
                                <>
                                  <div style={{width:32,height:32,borderRadius:10,background:'rgba(255,255,255,.05)',border:'1px dashed rgba(255,255,255,.15)',margin:'0 auto',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,color:'rgba(255,255,255,.2)'}}>?</div>
                                  <div style={{fontSize:11,color:'rgba(255,255,255,.3)',marginTop:6}}>Place libre</div>
                                </>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {waitlist>0 && (
                        <div style={{background:'rgba(160,100,255,.08)',border:'1px solid rgba(160,100,255,.2)',borderRadius:10,padding:'8px 12px',fontSize:12,color:'#b07fff',marginBottom:8}}>
                          ⏳ {waitlist} joueur{waitlist>1?'s':''} sur liste d'attente
                        </div>
                      )}
                      {isOpen && isFull && (
                        <div style={{background:'rgba(100,220,130,.08)',border:'1px solid rgba(100,220,130,.2)',borderRadius:10,padding:'8px 12px',fontSize:12,color:'#64dc82'}}>
                          🔒 Créneau complet !
                        </div>
                      )}
                      {selPoll.notes && <div style={{marginTop:10,fontSize:12,color:'rgba(255,255,255,.4)',fontStyle:'italic'}}>📝 {selPoll.notes}</div>}
                    </div>

                    {/* My vote */}
                    {!isAdmin && myEntry && isOpen && (
                      <div className="card" style={{padding:16,marginBottom:14}}>
                        <div style={{fontWeight:600,fontSize:14,marginBottom:12}}>Ma réponse</div>
                        {myEntry.status==='waitlist' ? (
                          <div style={{background:'rgba(160,100,255,.08)',border:'1px solid rgba(160,100,255,.2)',borderRadius:10,padding:'12px 14px',fontSize:13,color:'#b07fff',textAlign:'center'}}>
                            ⏳ Vous êtes sur liste d'attente<br/>
                            <span style={{fontSize:11,opacity:.7}}>Une place se libèrera si quelqu'un se désiste</span>
                          </div>
                        ) : (
                          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                            <button onClick={()=>setMyVote(selPoll.id,'yes')} style={{padding:'13px 8px',borderRadius:10,border:`2px solid ${myEntry.status==='yes'?'#64dc82':'rgba(255,255,255,.1)'}`,background:myEntry.status==='yes'?'rgba(100,220,130,.15)':'transparent',color:myEntry.status==='yes'?'#64dc82':'rgba(255,255,255,.45)',fontWeight:600,fontSize:15,transition:'all .15s',opacity:(isFull&&myEntry.status!=='yes')?0.4:1}}>
                              ✓ Je participe
                            </button>
                            <button onClick={()=>setMyVote(selPoll.id,'no')} style={{padding:'13px 8px',borderRadius:10,border:`2px solid ${myEntry.status==='no'?'#ff6b6b':'rgba(255,255,255,.1)'}`,background:myEntry.status==='no'?'rgba(255,80,80,.12)':'transparent',color:myEntry.status==='no'?'#ff6b6b':'rgba(255,255,255,.45)',fontWeight:600,fontSize:15,transition:'all .15s'}}>
                              ✗ Je décline
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Players by section */}
                    {['yes','waitlist','pending','no'].map(section => {
                      const sp = selPoll.players.filter(p=>p.status===section)
                      if (!sp.length) return null
                      const labels = {yes:'✓ Confirmés',waitlist:'⏳ Liste d\'attente',pending:'En attente',no:'✗ Déclinent'}
                      return (
                        <div key={section} style={{marginBottom:14}}>
                          <div style={{fontSize:11,fontWeight:600,color:colors[section],textTransform:'uppercase',letterSpacing:.8,marginBottom:8}}>{labels[section]}</div>
                          <div style={{display:'flex',flexDirection:'column',gap:6}}>
                            {sp.map(({playerId}) => {
                              const player = players.find(p=>p.id===playerId)
                              if (!player) return null
                              const isMe = player.id === me?.id
                              return (
                                <div key={playerId} className="card" style={{padding:'10px 14px',outline:isMe?'1px solid rgba(200,245,58,.2)':'none'}}>
                                  <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:(canEdit&&isOpen)?8:0}}>
                                    <Avatar player={player} size={34} fontSize={14}/>
                                    <div style={{flex:1}}>
                                      <div style={{fontWeight:600,fontSize:13}}>
                                        {player.name} {isMe && <span style={{fontSize:10,color:'rgba(200,245,58,.6)'}}>• vous</span>}
                                      </div>
                                      <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>{player.phone}</div>
                                    </div>
                                  </div>
                                  {canEdit && isOpen && (
                                    <div style={{display:'flex',gap:5}}>
                                      {['yes','waitlist','no','pending'].map(s => (
                                        <button key={s} onClick={()=>setAnyVote(selPoll.id,playerId,s)}
                                          style={{flex:1,padding:'6px 2px',fontSize:11,borderRadius:7,border:`1px solid ${section===s?colors[s]:'rgba(255,255,255,.08)'}`,background:section===s?`rgba(${s==='yes'?'100,220,130':s==='waitlist'?'160,100,255':s==='no'?'255,80,80':'255,190,60'},.12)`:'transparent',color:section===s?colors[s]:'rgba(255,255,255,.25)',transition:'all .15s'}}>
                                          {s==='yes'?'Oui':s==='waitlist'?'Att.':s==='no'?'Non':'?'}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}

                    {/* SMS */}
                    {canEdit && (
                      <>
                        <div style={{fontWeight:600,fontSize:14,marginBottom:10,color:'rgba(255,255,255,.7)'}}>📱 SMS à envoyer</div>
                        <div className="sms-box" style={{marginBottom:10}}>{smsText(selPoll,players)}</div>
                        <button className="btn-g" onClick={()=>{navigator.clipboard?.writeText(smsText(selPoll,players));notify('SMS copié !')}} style={{width:'100%',marginBottom:12,fontSize:13}}>📋 Copier le SMS</button>
                      </>
                    )}

                    {canEdit && isOpen && isFull && (
                      <button className="btn-p" onClick={()=>confirmMatch(selPoll)} disabled={saving} style={{width:'100%',padding:13,fontSize:15,marginBottom:10,opacity:saving?0.6:1}}>
                        {saving?'Confirmation…':'✓ Confirmer le match'}
                      </button>
                    )}
                    {canEdit && (
                      <button className="btn-danger" onClick={()=>deletePoll(selPoll.id)} style={{width:'100%',marginBottom:12}}>
                        🗑 Supprimer ce sondage
                      </button>
                    )}

                    {/* Premier Service */}
                    <div style={{background:'rgba(255,255,255,.03)',border:'1px solid rgba(255,255,255,.08)',borderRadius:14,padding:16}}>
                      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                        <div style={{width:32,height:32,borderRadius:8,background:'rgba(200,245,58,.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>🏟️</div>
                        <div>
                          <div style={{fontWeight:600,fontSize:13}}>Réserver le court</div>
                          <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>Via Premier Service</div>
                        </div>
                      </div>
                      <a href={PREMIER_URL} target="_blank" rel="noopener noreferrer" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,width:'100%',padding:'11px',borderRadius:10,background:'rgba(200,245,58,.1)',border:'1px solid rgba(200,245,58,.25)',color:'#c8f53a',fontWeight:600,fontSize:14,textDecoration:'none'}}>
                        Ouvrir Premier Service
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                      </a>
                    </div>
                  </div>
                )
              })()}

              {/* ─── PLAYERS ─────────────────────────────────────────────────── */}
              {view===VIEWS.PLAYERS && (
                <div className="slide">
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                    <SectionTitle sub={`${players.length} membres`}>Joueurs</SectionTitle>
                    {isAdmin && <button className="btn-p" onClick={()=>setView(VIEWS.NEW_PLAYER)} style={{padding:'8px 14px',fontSize:13}}>+ Ajouter</button>}
                  </div>
                  {!isAdmin && me && (
                    <div className="code-box" style={{marginBottom:16}}>
                      <div>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.4)',marginBottom:2}}>Votre code personnel</div>
                        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:20,letterSpacing:2,color:'#c8f53a'}}>{myCode}</div>
                      </div>
                      <button onClick={()=>{navigator.clipboard?.writeText(myCode);notify('Code copié !')}} style={{background:'none',border:'1px solid rgba(200,245,58,.25)',color:'rgba(200,245,58,.7)',borderRadius:8,padding:'6px 12px',fontSize:12}}>Copier</button>
                    </div>
                  )}
                  <div style={{display:'flex',flexDirection:'column',gap:8}}>
                    {players.map(p => (
                      <div key={p.id} className="card" style={{padding:'12px 16px',display:'flex',alignItems:'center',justifyContent:'space-between',outline:p.id===me?.id?'1px solid rgba(200,245,58,.2)':'none'}}>
                        <div style={{display:'flex',alignItems:'center',gap:12}}>
                          <Avatar player={p} size={40} fontSize={16}/>
                          <div>
                            <div style={{fontWeight:600,fontSize:14}}>{p.name} {p.id===me?.id&&<span style={{fontSize:10,color:'rgba(200,245,58,.6)'}}>• vous</span>}</div>
                            <div style={{fontSize:12,color:'rgba(255,255,255,.4)',marginTop:1}}>{p.phone}</div>
                            {isAdmin && <div style={{fontSize:11,color:'rgba(200,245,58,.5)',marginTop:1,letterSpacing:1}}>Code : {p.code || makeCode(p.name,p.phone)}</div>}
                          </div>
                        </div>
                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                          <LevelChip level={p.level}/>
                          {isAdmin && (
                            <button onClick={()=>deletePlayer(p.id)} style={{background:'none',border:'none',color:'rgba(255,100,100,.4)',fontSize:18,padding:'2px 4px'}}>×</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─── NEW PLAYER ──────────────────────────────────────────────── */}
              {view===VIEWS.NEW_PLAYER && isAdmin && (
                <div className="slide">
                  <BackBtn to={VIEWS.PLAYERS} label="Joueurs"/>
                  <SectionTitle>Nouveau joueur</SectionTitle>
                  <div style={{display:'flex',flexDirection:'column',gap:12}}>
                    <div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Nom complet</div>
                      <input className="inp" placeholder="Sophie Martin" value={newPlayer.name} onChange={e=>setNewPlayer(p=>({...p,name:e.target.value}))}/>
                    </div>
                    <div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Téléphone</div>
                      <input className="inp" placeholder="06 12 34 56 78" value={newPlayer.phone} onChange={e=>setNewPlayer(p=>({...p,phone:e.target.value}))}/>
                    </div>
                    <div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.5)',marginBottom:6}}>Niveau</div>
                      <select className="inp" value={newPlayer.level} onChange={e=>setNewPlayer(p=>({...p,level:e.target.value}))}>
                        {LEVELS.map(l=><option key={l}>{l}</option>)}
                      </select>
                    </div>
                    {newPlayer.name && newPlayer.phone && (
                      <div className="code-box">
                        <div style={{fontSize:12,color:'rgba(255,255,255,.5)'}}>Code généré :</div>
                        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:18,letterSpacing:2,color:'#c8f53a'}}>{makeCode(newPlayer.name,newPlayer.phone)}</div>
                      </div>
                    )}
                    <button className="btn-p" onClick={addPlayer} disabled={saving} style={{marginTop:4,padding:13,opacity:saving?0.6:1}}>
                      {saving?'Ajout…':'Ajouter le joueur'}
                    </button>
                  </div>
                </div>
              )}

              {/* ─── HISTORY ─────────────────────────────────────────────────── */}
              {view===VIEWS.HISTORY && (
                <div className="slide">
                  <SectionTitle sub={`${history.length} match${history.length!==1?'s':''}`}>Historique</SectionTitle>
                  {history.length===0 ? (
                    <div style={{textAlign:'center',padding:'60px 20px',color:'rgba(255,255,255,.3)'}}>
                      <div style={{fontSize:40,marginBottom:12}}>🏆</div>
                      <div style={{fontSize:14}}>Aucun match confirmé pour l'instant</div>
                    </div>
                  ) : (<>
                    {/* Top players */}
                    {(() => {
                      const counts = {}
                      history.forEach(m => m.players.forEach(pid => { counts[pid]=(counts[pid]||0)+1 }))
                      const top = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3)
                      return top.length>0 && (
                        <div className="card" style={{padding:16,marginBottom:16}}>
                          <div style={{fontWeight:600,fontSize:13,marginBottom:12,color:'rgba(255,255,255,.6)'}}>🏅 Joueurs les plus actifs</div>
                          <div style={{display:'flex',flexDirection:'column',gap:8}}>
                            {top.map(([pid,count],i) => {
                              const pl=players.find(p=>p.id===pid); if(!pl) return null
                              return (
                                <div key={pid} style={{display:'flex',alignItems:'center',gap:10}}>
                                  <div style={{fontSize:18,width:24,textAlign:'center'}}>{'🥇🥈🥉'[i]}</div>
                                  <Avatar player={pl} size={28} fontSize={12}/>
                                  <div style={{flex:1,fontSize:13,fontWeight:500}}>{pl.name}</div>
                                  <div style={{fontSize:12,color:'rgba(255,255,255,.4)'}}>{count} match{count>1?'s':''}</div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()}
                    <div style={{display:'flex',flexDirection:'column',gap:2}}>
                      {history.map(match => {
                        const mp = match.players.map(pid=>players.find(p=>p.id===pid)).filter(Boolean)
                        const creator = players.find(p=>p.id===match.creator_id)
                        return (
                          <div key={match.id} className="hrow" onClick={()=>{setSelHistory(match);setView(VIEWS.HISTORY_DETAIL)}}>
                            <div style={{width:44,height:44,borderRadius:12,background:'rgba(200,245,58,.08)',border:'1px solid rgba(200,245,58,.15)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                              <div style={{fontSize:14,fontWeight:700,color:'#c8f53a',lineHeight:1}}>{new Date(match.date).getDate()}</div>
                              <div style={{fontSize:10,color:'rgba(255,255,255,.4)',textTransform:'uppercase'}}>{new Date(match.date).toLocaleDateString('fr-FR',{month:'short'})}</div>
                            </div>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontWeight:600,fontSize:14,marginBottom:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{match.title}</div>
                              <div style={{fontSize:12,color:'rgba(255,255,255,.4)'}}>
                                {mp.length} joueur{mp.length>1?'s':''}
                                {creator&&` · ${creator.name}`}
                              </div>
                            </div>
                            <div style={{display:'flex',flexShrink:0}}>
                              {mp.slice(0,3).map((p,i)=>(
                                <div key={p.id} style={{width:26,height:26,borderRadius:'50%',border:'2px solid #0a1628',marginLeft:i>0?-8:0,background:`hsl(${(p.id*137)%360},45%,28%)`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>
                                  {p.name.charAt(0)}
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>)}
                </div>
              )}

              {/* ─── HISTORY DETAIL ──────────────────────────────────────────── */}
              {view===VIEWS.HISTORY_DETAIL && selHistory && (
                <div className="slide">
                  <BackBtn to={VIEWS.HISTORY} label="Historique"/>
                  <div className="card" style={{padding:20,marginBottom:16}}>
                    <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:20,marginBottom:8}}>{selHistory.title}</div>
                    <div style={{fontSize:13,color:'rgba(255,255,255,.55)',marginBottom:16}}>📅 {fmtDate(selHistory.date)} · {fmtTime(selHistory.date)}</div>
                    <div style={{display:'flex',gap:20}}>
                      <div>
                        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:28,color:'#c8f53a'}}>{selHistory.players.length}</div>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>joueurs</div>
                      </div>
                      <div>
                        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:22,color:'rgba(255,255,255,.5)'}}>{fmtDateShort(selHistory.closed_at)}</div>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>confirmé le</div>
                      </div>
                    </div>
                  </div>
                  <div style={{fontWeight:600,fontSize:14,marginBottom:10,color:'rgba(255,255,255,.7)'}}>Participants</div>
                  <div style={{display:'flex',flexDirection:'column',gap:8}}>
                    {selHistory.players.map(pid => {
                      const p=players.find(pl=>pl.id===pid)
                      if(!p) return <div key={pid} style={{fontSize:12,color:'rgba(255,255,255,.25)',padding:'8px 0'}}>Joueur supprimé</div>
                      return (
                        <div key={pid} className="card" style={{padding:'12px 16px',display:'flex',alignItems:'center',gap:12}}>
                          <Avatar player={p} size={36} fontSize={15}/>
                          <div style={{flex:1}}>
                            <div style={{fontWeight:600,fontSize:14}}>{p.name}</div>
                            <div style={{fontSize:11,color:'rgba(255,255,255,.4)'}}>{p.phone}</div>
                          </div>
                          <LevelChip level={p.level}/>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

            </div>{/* end content */}

            {/* Bottom nav */}
            <div style={{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:480,background:'rgba(10,22,40,.96)',backdropFilter:'blur(20px)',borderTop:'1px solid rgba(255,255,255,.06)',display:'flex',justifyContent:'space-around',padding:'10px 0 20px',zIndex:100}}>
              <button className={`nav-btn ${[VIEWS.POLLS,VIEWS.NEW_POLL,VIEWS.POLL_DETAIL].includes(view)?'active':''}`} onClick={()=>setView(VIEWS.POLLS)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>
                Sondages
                {openPolls.length>0&&<span className="badge">{openPolls.length}</span>}
              </button>
              <button className={`nav-btn ${[VIEWS.PLAYERS,VIEWS.NEW_PLAYER].includes(view)?'active':''}`} onClick={()=>setView(VIEWS.PLAYERS)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85"/></svg>
                Joueurs
              </button>
              <button className={`nav-btn ${[VIEWS.HISTORY,VIEWS.HISTORY_DETAIL].includes(view)?'active':''}`} onClick={()=>setView(VIEWS.HISTORY)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="9"/></svg>
                Historique
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
