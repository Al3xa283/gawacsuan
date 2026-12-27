import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import './DashboardShell.css';

type Tab = 'home' | 'post' | 'confirm' | 'requests' | 'messages' | 'profile';

interface UserAccount {
  user_id: string;
  student_id: string;
  name: string;
  csu_email: string;
  role: string;
  status: string;
}

interface Commission {
  commission_id: string;
  seeker_id: string;
  provider_id: string | null;
  title: string;
  category: string;
  description: string;
  requirements: string;
  deadline: string;
  budget_min: number;
  budget_max: number;
  agreed_price: number | null;
  status: 'Pending' | 'In Progress' | 'Completed';
  created_at: string;
  seeker?: { name: string } | null;
}

interface Message {
  message_id: string;
  commission_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  sent_at: string;
  sender?: { name: string } | null;
}

interface Profile {
  skills: string;
  short_bio: string;
  sample_work_links: string;
  aggregate_rating: number;
}

interface Notification {
  notification_id: string;
  type: string;
  message_text: string;
  read_status: boolean;
  created_at: string;
}

const CATEGORIES = ['All', 'Design', 'Writing', 'Tutoring', 'Tech', 'Other'];

export function DashboardShell({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>('home');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);

  // Post Commission Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Design');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [lastPosted, setLastPosted] = useState<Commission | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Requests / Accept / Rating
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [agreedPriceInput, setAgreedPriceInput] = useState('');
  const [ratingTarget, setRatingTarget] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  // Messages
  const [activeCommissionId, setActiveCommissionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  // Profile
  const [profile, setProfile] = useState<Profile>({
    skills: '',
    short_bio: '',
    sample_work_links: '',
    aggregate_rating: 0,
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function loadInitialData() {
    setLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      setLoading(false);
      return;
    }

    const uid = authData.user.id;
    const { data: acct } = await supabase
      .from('user_account')
      .select('*')
      .eq('user_id', uid)
      .single();
    if (acct) setUser(acct as UserAccount);
    else showToast('Your account record is missing. Check the user_account table in Supabase.');

    const { data: prof } = await supabase
      .from('profile')
      .select('*')
      .eq('user_id', uid)
      .single();
    if (prof) {
      setProfile({
        skills: prof.skills ?? '',
        short_bio: prof.short_bio ?? '',
        sample_work_links: prof.sample_work_links ?? '',
        aggregate_rating: Number(prof.aggregate_rating ?? 0),
      });
    }

    await Promise.all([loadCommissions(), loadNotifications(uid)]);
    setLoading(false);
  }

  async function loadCommissions() {
    const { data, error } = await supabase
      .from('commission_request')
      .select('*, seeker:user_account!seeker_id(name)')
      .order('created_at', { ascending: false });
    if (!error && data) setCommissions(data as Commission[]);
  }

  async function loadNotifications(uid: string) {
    const { data } = await supabase
      .from('notification')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (data) setNotifications(data as Notification[]);
  }

  async function loadMessages(commissionId: string) {
    setActiveCommissionId(commissionId);
    const { data } = await supabase
      .from('message')
      .select('*, sender:user_account!sender_id(name)')
      .eq('commission_id', commissionId)
      .order('sent_at', { ascending: true });
    if (data) setMessages(data as Message[]);
  }

  useEffect(() => {
    loadInitialData();
  }, []);

  // Filtered Feed
  const feedCommissions = commissions.filter((c) => {
    if (c.status !== 'Pending') return false;
    const matchesCat = categoryFilter === 'All' || c.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  // Publish Commission
  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);

    const payload = {
      seeker_id: user.user_id,
      title: title.trim(),
      category,
      budget_min: Number(budgetMin),
      budget_max: Number(budgetMax),
      deadline,
      description: description.trim(),
      requirements: requirements.trim(),
      status: 'Pending',
    };

    const { data, error } = await supabase
      .from('commission_request')
      .insert([payload])
      .select()
      .single();

    setSubmitting(false);
    if (error) {
      showToast(error.message);
      return;
    }

    setLastPosted(data as Commission);
    setTitle('');
    setBudgetMin('');
    setBudgetMax('');
    setDeadline('');
    setDescription('');
    setRequirements('');
    await loadCommissions();
    setTab('confirm');
  }

  // Accept Commission
  async function handleAccept(c: Commission) {
    if (!user) return;
    const price = Number(agreedPriceInput || c.budget_min);
    const { error } = await supabase
      .from('commission_request')
      .update({
        provider_id: user.user_id,
        agreed_price: price,
        status: 'In Progress',
      })
      .eq('commission_id', c.commission_id);

    if (error) {
      showToast(error.message);
      return;
    }

    await supabase.from('notification').insert([
      {
        user_id: c.seeker_id,
        type: 'status',
        message_text: `Your commission "${c.title}" was accepted (₱${price}).`,
      },
    ]);

    setAcceptingId(null);
    setAgreedPriceInput('');
    await loadCommissions();
    showToast('Commission accepted!');
  }

  // Mark Completed
  async function handleComplete(c: Commission) {
    const { error } = await supabase
      .from('commission_request')
      .update({ status: 'Completed' })
      .eq('commission_id', c.commission_id);

    if (error) {
      showToast(error.message);
      return;
    }

    const targets = [c.seeker_id, c.provider_id].filter(Boolean) as string[];
    await supabase.from('notification').insert(
      targets.map((uid) => ({
        user_id: uid,
        type: 'status',
        message_text: `Commission "${c.title}" is now Completed.`,
      }))
    );

    await loadCommissions();
    showToast('Marked as Completed!');
  }

  // Submit Rating
  async function handleRate(commissionId: string) {
    if (!user) return;
    const { error } = await supabase.from('rating_feedback').insert([
      {
        commission_id: commissionId,
        rater_id: user.user_id,
        rating_value: ratingValue,
        comment: ratingComment.trim() || null,
      },
    ]);
    if (error) {
      showToast(error.message);
      return;
    }
    setRatingTarget(null);
    setRatingComment('');
    showToast('Rating submitted!');
  }

  // Send Message
  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!user || !activeCommissionId || !newMessage.trim()) return;
    const comm = commissions.find((c) => c.commission_id === activeCommissionId);
    if (!comm) return;

    const receiverId =
      comm.seeker_id === user.user_id ? comm.provider_id ?? comm.seeker_id : comm.seeker_id;

    const { error } = await supabase.from('message').insert([
      {
        commission_id: activeCommissionId,
        sender_id: user.user_id,
        receiver_id: receiverId,
        content: newMessage.trim(),
      },
    ]);
    if (error) {
      showToast(error.message);
      return;
    }

    if (receiverId !== user.user_id) {
      await supabase.from('notification').insert([
        {
          user_id: receiverId,
          type: 'message',
          message_text: `New message on "${comm.title}".`,
        },
      ]);
    }

    setNewMessage('');
    await loadMessages(activeCommissionId);
  }

  // Save Profile
  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase
      .from('profile')
      .update({
        skills: profile.skills,
        short_bio: profile.short_bio,
        sample_work_links: profile.sample_work_links,
      })
      .eq('user_id', user.user_id);

    if (error) showToast(error.message);
    else showToast('Profile updated!');
  }

  async function markAllRead() {
    if (!user) return;
    await supabase
      .from('notification')
      .update({ read_status: true })
      .eq('user_id', user.user_id);
    await loadNotifications(user.user_id);
  }

  const unreadCount = notifications.filter((n) => !n.read_status).length;
  const myCommissions = commissions.filter(
    (c) => user && (c.seeker_id === user.user_id || c.provider_id === user.user_id)
  );
  const openRequests = commissions.filter(
    (c) => c.status === 'Pending' && user && c.seeker_id !== user.user_id
  );

  if (loading) {
    return (
      <div className="gc-shell">
        <p style={{ textAlign: 'center', padding: 40, color: '#666', width: '100%' }}>
          Loading GawaCSUan...
        </p>
      </div>
    );
  }

  return (
    <div className="gc-shell">
      {/* RESPONSIVE NAVIGATION (Bottom bar on phone, Left sidebar on laptop) */}
      <nav className="gc-nav">
        {(
          [
            ['home', 'Home', '🏠'],
            ['requests', 'Requests', '📋'],
            ['messages', 'Messages', '💬'],
            ['profile', 'Profile', '👤'],
          ] as [Tab, string, string][]
        ).map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`gc-nav-btn ${ tab === key || (tab === 'post' && key === 'home') ? 'active' : '' }`} > <span style={{ fontSize: 18 }}>{icon}</span> <span>{label}</span> </button> ))} </nav>  {/* RIGHT / MAIN WRAPPER */} <div className="gc-content-wrap"> {/* TOP BAR */} <header className="gc-header"> <div> <div style={{ fontSize: 11, color: '#666', textTransform: 'uppercase', letterSpacing: 1 }}> Student Exchange </div> <div style={{ fontSize: 18, fontWeight: 700 }}>GawaCSUan</div> </div> <button type="button" onClick={() => { setShowNotifs((v) => !v); if (!showNotifs && user) markAllRead(); }} style={styles.iconBtn} aria-label="Notifications" > 🔔 {unreadCount > 0 && <span style={styles.badge}>{unreadCount}</span>} </button> </header>  {/* NOTIFICATION DRAWER */} {showNotifs && ( <div style={styles.notifDrawer}> <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}> <strong>Notifications</strong> <button onClick={() => setShowNotifs(false)} style={styles.linkBtn}> Close </button> </div> {notifications.length === 0 ? ( <p style={{ fontSize: 13, color: '#666', margin: 0 }}>No notifications yet.</p> ) : ( notifications.slice(0, 6).map((n) => ( <div key={n.notification_id} style={styles.notifItem}> <span style={{ fontSize: 13 }}>{n.message_text}</span> </div> )) )} </div> )}  {toast && <div style={styles.toast}>{toast}</div>}  {/* MAIN CONTENT */} <main className="gc-main"> {/* 1. HOME / DASHBOARD FEED */} {tab === 'home' && ( <> <input type="text" placeholder="Search commissions or services..." value={search} onChange={(e) => setSearch(e.target.value)} style={styles.input} /> <div style={styles.chipRow}> {CATEGORIES.map((cat) => ( <button key={cat} type="button" onClick={() => setCategoryFilter(cat)} style={{ ...styles.chip, ...(categoryFilter === cat ? styles.chipActive : {}), }} > {cat} </button> ))} </div>  <h3 style={{ margin: '16px 0 12px' }}>Active Commissions</h3> {feedCommissions.length === 0 ? ( <p style={{ color: '#666', fontSize: 14 }}>No commissions found. Post one below!</p> ) : ( <div className="gc-grid"> {feedCommissions.map((c) => ( <div key={c.commission_id} className="gc-card"> <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}> <span style={styles.catTag}>{c.category}</span> <span style={styles.statusTag}>{c.status}</span> </div> <h4 style={{ margin: '8px 0 4px' }}>{c.title}</h4> <p style={{ margin: '0 0 8px', fontSize: 13, color: '#555' }}>{c.description}</p> <div style={{ fontSize: 13, fontWeight: 600 }}> ₱{c.budget_min}–₱{c.budget_max} budget · Due {c.deadline} </div> </div> ))} </div> )}  <button type="button" onClick={() => setTab('post')} className="gc-fab"> + Post Commission </button> </> )}  {/* 2. POST COMMISSION FORM */} {tab === 'post' && ( <form onSubmit={handlePublish} style={{ maxWidth: 640, margin: '0 auto' }}> <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}> <button type="button" onClick={() => setTab('home')} style={styles.linkBtn}> ← Back </button> <h3 style={{ margin: 0 }}>Post a Commission</h3> </div>  <div className="gc-card"> <div style={styles.stepTitle}>1. Service & Category</div> <label style={styles.label}>Service title *</label> <input style={styles.input} placeholder="e.g., Design my thesis slides" value={title} onChange={(e) => setTitle(e.target.value)} required /> <label style={styles.label}>Category *</label> <select style={styles.input} value={category} onChange={(e) => setCategory(e.target.value)} > {CATEGORIES.filter((c) => c !== 'All').map((c) => ( <option key={c} value={c}> {c} </option> ))} </select> </div>  <div className="gc-card"> <div style={styles.stepTitle}>2. Budget & Deadline</div> <div style={{ display: 'flex', gap: 8 }}> <div style={{ flex: 1 }}> <label style={styles.label}>Min (PHP) *</label> <input type="number" min="0" style={styles.input} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} required /> </div> <div style={{ flex: 1 }}> <label style={styles.label}>Max (PHP) *</label> <input type="number" min="0" style={styles.input} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} required /> </div> </div> <label style={styles.label}>Deadline *</label> <input type="date" style={styles.input} value={deadline} onChange={(e) => setDeadline(e.target.value)} required /> </div>  <div className="gc-card"> <div style={styles.stepTitle}>3. Project Details</div> <label style={styles.label}>Project description *</label> <textarea rows={3} style={styles.input} placeholder="Explain the task and expected output..." value={description} onChange={(e) => setDescription(e.target.value)} required /> <label style={styles.label}>Specific requirements (optional)</label> <input style={styles.input} placeholder="e.g., Editable Canva link or PDF" value={requirements} onChange={(e) => setRequirements(e.target.value)} /> </div>  <button type="submit" disabled={submitting} style={styles.primaryBtn}> {submitting ? 'Publishing...' : 'Publish Commission'} </button> </form> )}  {/* 3. CONFIRMATION SCREEN */} {tab === 'confirm' && lastPosted && ( <div style={{ textAlign: 'center', paddingTop: 24, maxWidth: 480, margin: '0 auto' }}> <div style={styles.checkCircle}>✓</div> <h2 style={{ margin: '12px 0 4px' }}>Commission Published!</h2> <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}> Your request is now live in the Home feed. </p> <div className="gc-card" style={{ textAlign: 'left' }}> <p style={styles.summaryRow}> <span>Title</span> <strong>{lastPosted.title}</strong> </p> <p style={styles.summaryRow}> <span>Category</span> <span style={styles.catTag}>{lastPosted.category}</span> </p> <p style={styles.summaryRow}> <span>Budget</span>{' '} <strong> ₱{lastPosted.budget_min}–₱{lastPosted.budget_max} </strong> </p> <p style={styles.summaryRow}> <span>Deadline</span> <strong>{lastPosted.deadline}</strong> </p> <p style={{ ...styles.summaryRow, marginBottom: 0 }}> <span>Status</span> <strong>● {lastPosted.status}</strong> </p> </div> <button type="button" onClick={() => setTab('home')} style={styles.primaryBtn}> Back to Home Feed </button> <button type="button" onClick={() => setTab('requests')} style={{ ...styles.secondaryBtn, marginTop: 8 }} > View My Posts </button> </div> )}  {/* 4. REQUESTS & MY COMMISSIONS */} {tab === 'requests' && ( <> <h3 style={{ marginTop: 0 }}>Open Requests to Accept</h3> {openRequests.length === 0 ? ( <p style={{ color: '#666', fontSize: 13 }}>No open requests from other students.</p> ) : ( <div className="gc-grid"> {openRequests.map((c) => ( <div key={c.commission_id} className="gc-card"> <span style={styles.catTag}>{c.category}</span> <h4 style={{ margin: '8px 0 4px' }}>{c.title}</h4> <p style={{ fontSize: 13, color: '#555', margin: '0 0 8px' }}> Budget: ₱{c.budget_min}–₱{c.budget_max} · Due {c.deadline} </p> {acceptingId === c.commission_id ? ( <div style={{ display: 'flex', gap: 8 }}> <input type="number" placeholder="Agreed ₱" value={agreedPriceInput} onChange={(e) => setAgreedPriceInput(e.target.value)} style={{ ...styles.input, marginBottom: 0, flex: 1 }} /> <button type="button" onClick={() => handleAccept(c)} style={{ ...styles.primaryBtn, width: 'auto', padding: '0 16px' }} > Confirm </button> </div> ) : ( <button type="button" onClick={() => { setAcceptingId(c.commission_id); setAgreedPriceInput(String(c.budget_min)); }} style={styles.secondaryBtn} > Accept Request </button> )} </div> ))} </div> )}  <h3 style={{ marginTop: 24 }}>My Commissions</h3> {myCommissions.length === 0 ? ( <p style={{ color: '#666', fontSize: 13 }}>You have no commissions yet.</p> ) : ( <div className="gc-grid"> {myCommissions.map((c) => ( <div key={c.commission_id} className="gc-card"> <div style={{ display: 'flex', justifyContent: 'space-between' }}> <span style={styles.catTag}>{c.category}</span> <span style={styles.statusTag}>{c.status}</span> </div> <h4 style={{ margin: '8px 0 4px' }}>{c.title}</h4> <p style={{ fontSize: 13, color: '#555', margin: '0 0 8px' }}> {c.agreed_price ? `Agreed: ₱${c.agreed_price}`
                          : `Budget: ₱${c.budget_min}–₱${c.budget_max}`}
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {c.provider_id && (
                        <button
                          type="button"
                          onClick={() => {
                            loadMessages(c.commission_id);
                            setTab('messages');
                          }}
                          style={styles.smallBtn}
                        >
                          Message
                        </button>
                        )}
                        {c.status === 'In Progress' && (
                          <button
                            type="button"
                            onClick={() => handleComplete(c)}
                            style={styles.smallBtnPrimary}
                          >
                            Mark Completed
                          </button>
                        )}
                        {c.status === 'Completed' && c.seeker_id === user?.user_id && (
                          <button
                            type="button"
                            onClick={() => setRatingTarget(c.commission_id)}
                            style={styles.smallBtn}
                          >
                            Rate ★
                          </button>
                        )}
                      </div>
                      {ratingTarget === c.commission_id && (
                        <div style={{ marginTop: 10, borderTop: '1px solid #eee', paddingTop: 10 }}>
                          <select
                            value={ratingValue}
                            onChange={(e) => setRatingValue(Number(e.target.value))}
                            style={styles.input}
                          >
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>
                                {n} Star{n > 1 ? 's' : ''}
                              </option>
                            ))}
                          </select>
                          <input
                            placeholder="Optional feedback..."
                            value={ratingComment}
                            onChange={(e) => setRatingComment(e.target.value)}
                            style={styles.input}
                          />
                          <button
                            type="button"
                            onClick={() => handleRate(c.commission_id)}
                            style={styles.primaryBtn}
                          >
                            Submit Rating
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 5. MESSAGES */}
          {tab === 'messages' && (
            <div style={{ maxWidth: 640, margin: '0 auto' }}>
              <h3 style={{ marginTop: 0 }}>Messages</h3>
              {!activeCommissionId ? (
                myCommissions.length === 0 ? (
                  <p style={{ color: '#666', fontSize: 13 }}>No commission threads yet.</p>
                ) : (
                  myCommissions.filter((c) => c.provider_id).map((c) => (
                    <button
                      key={c.commission_id}
                      type="button"
                      onClick={() => loadMessages(c.commission_id)}
                      className="gc-card"
                      style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                    >
                      <strong>{c.title}</strong>
                      <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>{c.status}</div>
                    </button>
                  ))
                )
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveCommissionId(null)}
                    style={{ ...styles.linkBtn, marginBottom: 8 }}
                  >
                    ← All threads
                  </button>
                  <div style={styles.chatBox}>
                    {messages.length === 0 ? (
                      <p style={{ color: '#666', fontSize: 13, margin: 0 }}>Start the conversation!</p>
                    ) : (
                      messages.map((m) => (
                        <div
                          key={m.message_id}
                          style={{
                            ...styles.bubble,
                            alignSelf: m.sender_id === user?.user_id ? 'flex-end' : 'flex-start',
                            background: m.sender_id === user?.user_id ? '#111' : '#f1f1f1',
                            color: m.sender_id === user?.user_id ? '#fff' : '#111',
                          }}
                        >
                          <div style={{ fontSize: 13 }}>{m.content}</div>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      style={{ ...styles.input, marginBottom: 0, flex: 1 }}
                    />
                    <button
                      type="submit"
                      style={{ ...styles.primaryBtn, width: 'auto', padding: '0 16px' }}
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* 6. PROFILE */}
          {tab === 'profile' && (
            <div style={{ maxWidth: 560, margin: '0 auto' }}>
              <div className="gc-card">
                <h3 style={{ margin: '0 0 4px' }}>{user?.name}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#666' }}>
                  {user?.student_id} · {user?.csu_email}
                </p>
                <p style={{ margin: '8px 0 0', fontSize: 13 }}>
                  Role: <strong>{user?.role}</strong> · Rating:{' '}
                  <strong>{profile.aggregate_rating.toFixed(1)} ★</strong>
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="gc-card">
                <h4 style={{ marginTop: 0 }}>Edit Profile</h4>
                <label style={styles.label}>Skills offered</label>
                <input
                  style={styles.input}
                  placeholder="e.g., Graphic Design, React, Tutoring"
                  value={profile.skills}
                  onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                />
                <label style={styles.label}>Short bio</label>
                <textarea
                  rows={3}
                  style={styles.input}
                  placeholder="Tell fellow CSU students about your work..."
                  value={profile.short_bio}
                  onChange={(e) => setProfile({ ...profile, short_bio: e.target.value })}
                />
                <label style={styles.label}>Sample work links</label>
                <input
                  style={styles.input}
                  placeholder="https://portfolio.example.com"
                  value={profile.sample_work_links}
                  onChange={(e) => setProfile({ ...profile, sample_work_links: e.target.value })}
                />
                <button type="submit" style={styles.primaryBtn}>
                  Save Profile
                </button>
              </form>

              {import.meta.env.VITE_SURVEY_URL && (

                <a href={import.meta.env.VITE_SURVEY_URL} target="_blank" rel="noreferrer" style={{ ...styles.primaryBtn, display: 'block', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box', marginBottom: 8 }}>

                  Answer our survey

                </a>

              )}

              <button type="button" onClick={onLogout} style={styles.secondaryBtn}>
                Log Out
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  iconBtn: {
    background: '#f1f1f1',
    border: 'none',
    borderRadius: 999,
    padding: '8px 12px',
    cursor: 'pointer',
    position: 'relative',
  },
  badge: {
    background: 'crimson',
    color: '#fff',
    fontSize: 10,
    borderRadius: 999,
    padding: '1px 5px',
    marginLeft: 4,
  },
  notifDrawer: {
    background: '#fff',
    borderBottom: '1px solid #ddd',
    padding: 12,
    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
  },
  notifItem: {
    padding: '6px 0',
    borderTop: '1px solid #f0f0f0',
  },
  toast: {
    background: '#111',
    color: '#fff',
    padding: '10px 14px',
    margin: '8px 16px 0',
    borderRadius: 8,
    fontSize: 13,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #d4d4d4',
    fontSize: 14,
    marginBottom: 10,
    boxSizing: 'border-box',
    background: '#fff',
    color: '#111',
  },
  chipRow: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 6,
  },
  chip: {
    padding: '6px 12px',
    borderRadius: 999,
    border: '1px solid #ccc',
    background: '#fff',
    color: '#333',
    fontSize: 12,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  chipActive: {
    background: '#111',
    color: '#fff',
    borderColor: '#111',
  },
  catTag: {
    fontSize: 11,
    fontWeight: 700,
    background: '#eef2ff',
    color: '#1e3a8a',
    padding: '3px 8px',
    borderRadius: 6,
  },
  statusTag: {
    fontSize: 11,
    fontWeight: 600,
    color: '#555',
  },
  stepTitle: {
    fontWeight: 700,
    fontSize: 14,
    marginBottom: 10,
  },
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 4,
    color: '#444',
  },
  primaryBtn: {
    width: '100%',
    padding: 12,
    background: '#111',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontWeight: 600,
    cursor: 'pointer',
  },
  secondaryBtn: {
    width: '100%',
    padding: 12,
    background: '#fff',
    color: '#111',
    border: '1px solid #111',
    borderRadius: 8,
    fontWeight: 600,
    cursor: 'pointer',
  },
  smallBtn: {
    padding: '6px 12px',
    background: '#f1f1f1',
    color: '#111',
    border: '1px solid #ddd',
    borderRadius: 6,
    fontSize: 12,
    cursor: 'pointer',
  },
  smallBtnPrimary: {
    padding: '6px 12px',
    background: '#111',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 12,
    cursor: 'pointer',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#0b57d0',
    cursor: 'pointer',
    padding: 0,
    fontSize: 14,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: '50%',
    background: '#111',
    color: '#fff',
    fontSize: 32,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    margin: '0 0 8px',
    fontSize: 14,
  },
  chatBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    background: '#fff',
    border: '1px solid #e5e5e5',
    borderRadius: 12,
    padding: 12,
    minHeight: 260,
    maxHeight: 380,
    overflowY: 'auto',
  },
  bubble: {
    padding: '8px 12px',
    borderRadius: 12,
    maxWidth: '80%',
  },
};