import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const pad =  (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dayOffset = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const money = (n)=> '₱' + Number(n || 0).toFixed(2);
const nice = (k) => String(k).replaceAll('_', ' ');

const NAV_STAFF = [['deliveries', 'Deliveries', '🚚'], ['plans', 'Plans', '🥛'], ['subs', 'Subscriptions', '🗓'], ['bill', 'Bills', '🧾']];
const NAV_SUB = [['deliveries', 'Deliveries', '🚚'], ['subs', 'My subscription', '🗓'], ['bill', 'My bill', '🧾']];

function useLoad(fn, deps) {
  const [s, setS] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(() => {
    setS((p) => ({ ...p, loading: true }));
    fn().then((data) => setS({ data, error: '', loading: false }))
        .catch((e) => setS({ data: null, error: e.message, loading: false }));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}

const Problem = ({ text }) =>
  text ? (
    <p className="problem" role="alert"><span className="problem-icon">!</span>{text}</p>
  ) : null;

const Badge = ({ value }) => (
  <span className={'badge ' + String(value || '').toLowerCase()}>{value}</span>
);

function Bottle() {
  return (
    <svg className="bottle-art" viewBox="0 0 120 220" aria-hidden="true">
      <rect x="44" y="6" width="32" height="26" rx="7" fill="#E87932" />
      <path d="M40 30h40v22c0 14 22 28 22 56v84c0 12-10 20-22 20H40c-12 0-22-8-22-20v-84c0-28 22-42 22-56z" fill="#FFFFFF" stroke="#F5D7B8" strokeWidth="4" />
      <path d="M22 118h76v78c0 10-8 16-18 16H40c-10 0-18-6-18-16z" fill="#FBEBD6" />
      <rect x="34" y="124" width="14" height="70" rx="7" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try { onLogin(await api.login(email, password)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="login-wrap">
      <section className="login-art">
        <Bottle />
        <h1 className="logo-text">GatasLumina</h1>
        <p className="tagline">Fresh milk, delivered only where someone is home.</p>
      </section>
      <section className="login-side">
        <form onSubmit={submit} className="login-card">
          <h2>Welcome back!</h2>
          <p className="muted">Log in to your GatasLumina account</p>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <span className="pw">
              <input id="pw" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
              <button type="button" className="ghost" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </span>
          </div>
          <Problem text={error} />
          <button className="primary big" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
       
       <div className="demo">
            <b>Demo accounts</b>
            <span>Staff: staff@gatas.test / password</span>
            <span>Subscribers: ana@gatas.test, ben@gatas.test, carla@gatas.test / password</span>
          </div>
       
       
       
       
        </form>
      </section>
    </main>
  

);
}

function Deliveries({ staff }) {
  const [date, setDate] = useState(dayOffset(0));
  const { data, error, loading, reload } = useLoad(() => api.deliveries(date), [date]);
  const [actionError, setActionError] = useState('');
  const list = data || [];
  const total = list.reduce((n, d) => n + Number(d.bottles || 0), 0);
  const toGo = list.filter((d) => d.status !== 'delivered').reduce((n, d) => n + Number(d.bottles || 0), 0);

  async function done(id) {
    setActionError('');
    try { await api.markDelivered(id); reload(); } catch (e) { setActionError(e.message); }
  }

  return (
    <div>
      <div className="summary">
        <div className="stat"><span className="stat-icon">🚚</span><div><b>{list.length}</b><span>Stops</span></div></div>
        <div className="stat"><span className="stat-icon">🥛</span><div><b>{toGo}</b><span>Bottles to deliver</span></div></div>
        <div className="stat"><span className="stat-icon">🗓</span><div><b>{date}</b><span>Delivery date</span></div></div>
      </div>
      <section className="card">
        <div className="row between">
          <div>
            <h3>Delivery list</h3>
            <p className="muted">{list.length} stops · {total} bottles. Paused subscriptions are already left out.</p>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Delivery date" />
        </div>
        <Problem text={error || actionError} />
        {loading && <p className="muted">Loading the list…</p>}
        {!loading && !error && list.length === 0 && <p className="empty">No deliveries for this date.</p>}
        {list.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Customer</th><th>Bottles</th><th>Status</th>{staff && <th></th>}</tr></thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.id}>
                    <td>{d.customer ?? d.user_name ?? d.name ?? ('Subscription #' + d.subscription_id)}</td>
                    <td>{d.bottles}</td>
                    <td><Badge value={d.status} /></td>
                    {staff && (
                      <td>{d.status !== 'delivered' && <button className="primary small" onClick={() => done(d.id)}>Mark delivered</button>}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Plans() {
  const { data, error, loading, reload } = useLoad(api.plans, []);
  const blank = { name: '', bottles_per_day: 1, price: '' };
  const [form, setForm] = useState(blank);
  const [problem, setProblem] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setProblem('');
    try { await api.savePlan(form); setForm(blank); reload(); } catch (err) { setProblem(err.message); }
  }
  async function remove(p) {
    if (!window.confirm('Delete the plan ' + p.name + '?')) return;
    try { await api.deletePlan(p.id); reload(); } catch (err) { setProblem(err.message); }
  }

  return (
    <section className="card">
      <h3>Milk plans</h3>
      <Problem text={error || problem} />
      {loading && <p className="muted">Loading plans…</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Plan</th><th>Bottles per day</th><th>Price</th><th></th></tr></thead>
          <tbody>
            {(data || []).map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.bottles_per_day}</td><td>{money(p.price)}</td>
                <td className="actions">
                  <button className="small" onClick={() => setForm(p)}>Edit</button>
                  <button className="small danger" onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={save} className="plan-form">
        <label>Name<input value={form.name} onChange={set('name')} required /></label>
        <label>Bottles per day<input type="number" min="1" value={form.bottles_per_day} onChange={set('bottles_per_day')} required /></label>
        <label>Price<input type="number" min="0" step="0.01" value={form.price} onChange={set('price')} required /></label>
        <button className="primary">{form.id ? 'Save plan' : 'Add plan'}</button>
        {form.id && <button type="button" onClick={() => setForm(blank)}>Cancel edit</button>}
      </form>
    </section>
  );
}

function Pauses({ sub }) {
  const { data, error, reload } = useLoad(() => api.pauses(sub.id), [sub.id]);
  const [date, setDate] = useState('');
  const [problem, setProblem] = useState('');

  async function add(e) {
    e.preventDefault(); setProblem('');
    try { await api.addPause(sub.id, date); setDate(''); reload(); } catch (err) { setProblem(err.message); }
  }
  async function remove(id) {
    setProblem('');
    try { await api.removePause(id); reload(); } catch (err) { setProblem(err.message); }
  }

  return (
    <section className="card">
      <h3>Paused dates</h3>
      <Problem text={error || problem} />
      {(data || []).length === 0 && <p className="muted">No pauses. Milk arrives every day.</p>}
      <ul className="chips">
        {(data || []).map((p) => (
          <li key={p.id}>{p.pause_date}<button onClick={() => remove(p.id)} aria-label={'Remove pause on ' + p.pause_date}>Remove</button></li>
        ))}
      </ul>
      <form onSubmit={add} className="row">
        <input type="date" min={dayOffset(1)} value={date} onChange={(e) => setDate(e.target.value)} required aria-label="Pause date" />
        <button className="primary">Pause this date</button>
      </form>
      <p className="hint">ⓘ Pause at least one day ahead.</p>
    </section>
  );
}

function Subscriptions({ user }) {
  const staff = user.role === 'staff';
  const subs = useLoad(api.subs, []);
  const plans = useLoad(api.plans, []);
  const [planId, setPlanId] = useState('');
  const [start, setStart] = useState(dayOffset(1));
  const [problem, setProblem] = useState('');
  const planOf = (id) => (plans.data || []).find((p) => String(p.id) === String(id));

  async function subscribe(e) {
    e.preventDefault(); setProblem('');
    try { await api.subscribe(planId, start); subs.reload(); } catch (err) { setProblem(err.message); }
  }
  async function patch(id, change) {
    setProblem('');
    try { await api.updateSub(id, change); subs.reload(); } catch (err) { setProblem(err.message); }
  }

  const list = subs.data || [];
  return (
    <div>
      <Problem text={subs.error || plans.error || problem} />
      {subs.loading && <p className="muted">Loading subscriptions…</p>}
      {!subs.loading && list.length === 0 && (
        <p className="empty">{staff ? 'No subscriptions yet.' : 'You have no subscription yet. Pick a plan below.'}</p>
      )}
      {list.map((s) => {
        const plan = planOf(s.plan_id);
        const planName = plan ? plan.name : 'Plan #' + s.plan_id;
        const who = s.user_name ?? s.name ?? ('Subscriber #' + s.user_id);
        return (
          <div key={s.id}>
            <section className="card sub-card">
              <Badge value={s.status} />
              <div className="sub-art">🥛</div>
              <div className="sub-info">
                <h3>{staff ? who : planName}</h3>
                <span className="muted">{staff ? planName + ' · ' : ''}Started {s.start_date}</span>
                {!staff && (
                  <div className="row">
                    <select value={s.plan_id} onChange={(e) => patch(s.id, { plan_id: e.target.value })} aria-label="Change plan">
                      {(plans.data || []).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.bottles_per_day}/day)</option>)}
                    </select>
                    {s.status === 'active'
                      ? <button className="outline" onClick={() => patch(s.id, { status: 'cancelled' })}>Cancel subscription</button>
                      : <button className="primary small" onClick={() => patch(s.id, { status: 'active' })}>Resume subscription</button>}
                  </div>
                )}
              </div>
              <div className="sub-price">
                <b>{plan ? money(plan.price) : '—'}</b>
                <span className="muted">per bottle</span>
              </div>
            </section>
            <Pauses sub={s} />
          </div>
        );
      })}
      {!staff && list.length === 0 && !subs.loading && (
        <form onSubmit={subscribe} className="card plan-form">
          <label>Plan
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} required>
              <option value="">Choose a plan</option>
              {(plans.data || []).map((p) => <option key={p.id} value={p.id}>{p.name} · {p.bottles_per_day}/day · {money(p.price)}</option>)}
            </select>
          </label>
          <label>Start date<input type="date" min={dayOffset(1)} value={start} onChange={(e) => setStart(e.target.value)} required /></label>
          <button className="primary">Start subscription</button>
        </form>
      )}
    </div>
  );
}

function Bill() {
  const [month, setMonth] = useState(iso(new Date()).slice(0, 7));
  const [subId, setSubId] = useState('');
  const subs = useLoad(api.subs, []);
  const list = subs.data || [];
  const chosen = subId || (list[0] ? String(list[0].id) : '');
  const { data, error, loading } = useLoad(
    () => (chosen ? api.bill(chosen, month) : Promise.resolve(null)),
    [chosen, month]
  );

  const obj = data && !Array.isArray(data) ? data : {};
  const total = obj.total ?? obj.amount ?? obj.total_amount ?? null;
  const scalars = Object.entries(obj).filter(([, v]) => v === null || typeof v !== 'object');
  const showValue = (k, v) => (/price|total|amount/i.test(k) ? money(v) : String(v));

  return (
    <div>
      <section className="bill-hero">
        <div>
          <h2>Monthly bill</h2>
          <p className="total">{total != null ? money(total) : '—'}</p>
        </div>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Bill month" />
      </section>
      <section className="card">
        <div className="field">
          <label htmlFor="subpick">Subscription</label>
          <select id="subpick" value={chosen} onChange={(e) => setSubId(e.target.value)}>
            {list.map((s) => (
              <option key={s.id} value={s.id}>
                {(s.user_name ?? s.name ?? ('Subscriber #' + s.user_id)) + ' (subscription ' + s.id + ')'}
              </option>
            ))}
          </select>
        </div>
        <p className="muted">Only bottles that were really delivered are counted.</p>
        <Problem text={error || subs.error} />
        {loading && <p className="muted">Working out the bill…</p>}
        {scalars.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr>{scalars.map(([k]) => <th key={k}>{nice(k)}</th>)}</tr></thead>
              <tbody><tr>{scalars.map(([k, v]) => <td key={k}>{showValue(k, v)}</td>)}</tr></tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('deliveries');

  useEffect(() => {
    api.me().then((u) => setUser(u && u.id ? u : null)).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);

  if (!ready) return <p className="muted pad">Loading…</p>;
  if (!user) return <Login onLogin={(u) => { setUser(u); setTab('deliveries'); }} />;

  const staff = user.role === 'staff';
  const nav = staff ? NAV_STAFF : NAV_SUB;
  const current = nav.find ((n) => n[0] === tab) || nav[0];
  const name = user.name || user.email || '';

  async function logout() { try { await api.logout(); } finally { setUser(null); } }

  return (
    <div className="shell">
      <aside className="side">
        <div className="logo"><span className="logo-mark">🥛</span>GatasLumina</div>
        <nav className="nav" aria-label="Main">
          {nav.map(([key, text, icon]) => (
            <button key={key} className={tab === key ? 'nav-item on' : 'nav-item'} onClick={() => setTab(key)}>
              <span>{icon}</span>{text}
            </button>
          ))}
        </nav>
        <button className="nav-item out" onClick={logout}><span>↪</span>Log out</button>
      </aside>
      <main className="main">
        <header className="topbar">
          <h1 className="page-title"><span className="title-icon">{current[2]}</span>{current[1]}</h1>
          <div className="user-chip"><span className="avatar">{name.slice(0, 1).toUpperCase()}</span>{name}</div>
        </header>
        {tab === 'deliveries' && <Deliveries staff={staff} />}
        {tab === 'plans' && staff && <Plans />}
        {tab === 'subs' && <Subscriptions user={user} />}
        {tab === 'bill' && <Bill />}
      </main>
    </div>
  );
}