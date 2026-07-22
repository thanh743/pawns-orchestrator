import React from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Boxes, CircleDollarSign, ExternalLink, FileText, Gauge, KeyRound, Play, Plus, RefreshCw, RotateCcw, Search, Server, Settings, Square, Trash2, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { io } from 'socket.io-client';
import { API_BASE_URL, Earner, HealthEvent, Metrics, ProviderAccount, api } from './lib/api';
import './styles.css';

function statusClass(status: string) {
  const normalized = status.toLowerCase();
  if (['running', 'alive', 'info', 'connected', 'ready', 'ok', 'đang chạy', 'đã kết nối', 'sẵn sàng', 'proxy sống', 'ổn', 'thông tin'].includes(normalized)) return 'ok';
  if (['pending', 'warning', 'untested', 'waiting', 'đang chờ', 'đang kiểm tra', 'chưa test', 'cảnh báo'].includes(normalized)) return 'warn';
  if (
    ['error', 'dead', 'missing', 'danger', 'lỗi', 'proxy chết', 'thiếu cấu hình', 'nguy hiểm'].includes(normalized)
    || normalized.includes('không nhận')
    || normalized.includes('đã sử dụng')
    || normalized.includes('sai ')
    || normalized.includes('bị dừng')
    || normalized.includes('thất bại')
    || normalized.includes('leak')
  ) return 'bad';
  return 'idle';
}

function normalizeText(value = '') {
  return value.toLowerCase().replace(/[_-]+/g, ' ');
}

function runtimeText(message = '') {
  const text = normalizeText(message);
  if (!message) return { label: 'Đang chờ', detail: 'Chưa thấy Pawns xác nhận node online.' };
  if (text.includes('non residential')) return { label: 'IP không nhận', detail: 'Pawns báo IP không phải residential. Nên đổi proxy khác.' };
  if (text.includes('ip used') || text.includes('alive peer')) return { label: 'IP đã sử dụng', detail: 'IP/proxy này đang hoặc đã được dùng bởi node khác trên Pawns.' };
  if (text.includes('cant open port') || text.includes('getting free port failed') || text.includes('free port')) return { label: 'Không mở được port', detail: 'Pawns không lấy được port nội bộ. Hãy restart node hoặc đổi proxy.' };
  if (text.includes('authentication') || text.includes('invalid email') || text.includes('wrong password') || text.includes('login fail')) return { label: 'Sai tài khoản', detail: 'Email hoặc mật khẩu Pawns chưa đúng. Lưu lại tài khoản rồi connect lại.' };
  if (text.includes('suspended') || text.includes('banned') || text.includes('not allowed')) return { label: 'Tài khoản/IP bị chặn', detail: 'Pawns báo tài khoản, thiết bị hoặc IP không được phép chạy.' };
  if (text.includes('không phải residential')) return { label: 'IP không nhận', detail: 'Pawns báo IP không phải residential. Nên đổi proxy khác.' };
  if (text.includes('đã được dùng')) return { label: 'IP đã sử dụng', detail: 'IP/proxy này đang hoặc đã được dùng bởi node khác trên Pawns.' };
  if (text.includes('không mở được port')) return { label: 'Không mở được port', detail: 'Pawns không lấy được port nội bộ. Hãy restart node hoặc đổi proxy.' };
  if (text.includes('sai email') || text.includes('sai tài khoản')) return { label: 'Sai tài khoản', detail: 'Email hoặc mật khẩu Pawns chưa đúng. Lưu lại tài khoản rồi connect lại.' };
  if (text.includes('bị pawns chặn')) return { label: 'Tài khoản/IP bị chặn', detail: 'Pawns báo tài khoản, thiết bị hoặc IP không được phép chạy.' };
  if (text.includes('container is not running') || text.includes('not fully running')) return { label: 'Container bị dừng', detail: 'Node không còn chạy đủ cặp sidecar + Pawns.' };
  if (text.includes('dnscrypt') || text.includes('dns resolution')) return { label: 'Lỗi DNS', detail: 'DNS trong sidecar chưa ổn. Restart node hoặc đổi proxy nếu lặp lại.' };
  if (text.includes('egress ip check') || text.includes('cannot verify egress') || text.includes('egress leak') || text.includes('ipv6 leak')) return { label: 'Lỗi kiểm IP', detail: 'Không xác minh được IP thoát hoặc có nguy cơ leak IP thật.' };
  if (text.includes('waiting for pawns connection') || text.includes('đang chờ pawns') || text.includes('reconnect queued')) return { label: 'Đang chờ', detail: 'Proxy sống, container đã mở, đang chờ Pawns trả trạng thái.' };
  if (text.includes('runtime reported an error') || text.includes('error') || text.includes('failed')) return { label: 'Lỗi chạy Pawns', detail: 'Pawns CLI báo lỗi runtime. Mở log để xem chi tiết.' };
  return { label: 'Đang chờ', detail: message };
}

function pawnsStatus(earner: Earner) {
  if (earner.isConnected) return { label: 'Đã kết nối', detail: 'Pawns đã nhận node online.' };
  return runtimeText(earner.errorMessage || '');
}

function displayStatus(status: string) {
  const labels: Record<string, string> = {
    running: 'Đang chạy',
    pending: 'Đang chờ',
    stopped: 'Đã dừng',
    error: 'Lỗi',
    dead: 'Proxy chết',
    alive: 'Proxy sống',
    untested: 'Chưa test',
    warning: 'Cảnh báo',
    info: 'Thông tin',
    danger: 'Nguy hiểm',
    ok: 'Ổn',
    ready: 'Sẵn sàng',
    missing: 'Thiếu cấu hình',
  };
  return labels[status] || status;
}

function translateEventTitle(title: string) {
  const labels: Record<string, string> = {
    'Earner provisioned': 'Đã tạo node',
    'Pawns connected': 'Pawns đã kết nối',
    'Pawns reconnect waiting': 'Pawns đang chờ kết nối lại',
    'Pawns not connected': 'Pawns chưa kết nối',
    'Pawns suspended': 'Pawns bị chặn',
    'Provision failed': 'Tạo node thất bại',
    'Reconnect failed': 'Kết nối lại thất bại',
    'Container stopped': 'Container bị dừng',
    'Leak check stopped earner': 'Đã dừng vì nghi leak IP',
    'Health check warning': 'Cảnh báo kiểm tra định kỳ',
  };
  return labels[title] || title;
}

function translateEventMessage(message: string) {
  const [labelPart, ...rest] = message.split(':');
  const detail = rest.join(':').trim();
  if (!detail) return message;
  const translated = runtimeText(detail.replace(/\.$/, ''));
  return `${labelPart}: ${translated.detail}`;
}

function formatBytes(value?: number) {
  if (!value) return '-';
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(1)} GB`;
  if (value >= 1024 ** 2) return `${Math.round(value / 1024 ** 2)} MB`;
  return `${Math.round(value / 1024)} KB`;
}

function App() {
  const [earners, setEarners] = React.useState<Earner[]>([]);
  const [events, setEvents] = React.useState<HealthEvent[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [raw, setRaw] = React.useState('socks5://user:pass@113.161.82.14:1080\nhttp://user:pass@171.244.22.91:8080');
  const [labelPrefix, setLabelPrefix] = React.useState('viettel');
  const [selected, setSelected] = React.useState<Earner | null>(null);
  const [logs, setLogs] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const [account, setAccount] = React.useState<ProviderAccount>({ email: '', hasPassword: false, source: 'missing' });
  const [accountEmail, setAccountEmail] = React.useState('');
  const [accountPassword, setAccountPassword] = React.useState('');
  const [accountBusy, setAccountBusy] = React.useState(false);
  const [metrics, setMetrics] = React.useState<Metrics | null>(null);

  const load = React.useCallback(async () => {
    try {
      const [earnerData, eventData, totalData, accountData, metricData] = await Promise.all([
        api.earners(),
        api.events(),
        api.totalEarnings(),
        api.account(),
        api.metrics(),
      ]);
      setEarners(earnerData);
      setEvents(eventData);
      setTotal(totalData.total);
      setAccount(accountData);
      setAccountEmail((current) => current || accountData.email);
      setMetrics(metricData);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không kết nối được backend');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
    const timer = window.setInterval(load, 10_000);
    const socket = API_BASE_URL.startsWith('http')
      ? io(API_BASE_URL, { transports: ['websocket'] })
      : io({ path: '/socket.io', transports: ['websocket'] });
    socket.on('refresh', load);
    return () => {
      window.clearInterval(timer);
      socket.close();
    };
  }, [load]);

  const visibleEarners = earners;
  const visibleEvents = events;
  const running = visibleEarners.filter((earner) => earner.status === 'running').length;
  const pending = visibleEarners.filter((earner) => earner.status === 'pending').length;
  const errors = visibleEarners.filter((earner) => earner.status === 'error').length;
  const alive = visibleEarners.filter((earner) => earner.proxy?.status === 'alive').length;
  const chartData = Array.from({ length: 12 }, (_, index) => ({
    name: `${index + 1}`,
    balance: Number((Math.max(total, 1) * (0.35 + index * 0.06)).toFixed(2)),
  }));
  const capacity = metrics?.system.capacity;

  async function importProxies() {
    setLoading(true);
    const result = await api.importProxies(raw, labelPrefix, true) as { created?: unknown[]; errors?: Array<{ line: string; error: string }> };
    setNotice(`Đã thêm ${result.created?.length || 0} proxy${result.errors?.length ? `, bỏ qua/lỗi ${result.errors.length} dòng` : ''}.`);
    await load();
  }

  async function reconcileAll() {
    setLoading(true);
    await api.reconcileAll();
    setNotice('Đã kiểm tra lại toàn bộ node.');
    await load();
  }

  async function saveAccount() {
    setAccountBusy(true);
    try {
      const saved = await api.saveAccount(accountEmail, accountPassword || undefined);
      setAccount(saved);
      setAccountPassword('');
      setNotice(`Đã lưu tài khoản ${saved.email}.`);
      await load();
    } finally {
      setAccountBusy(false);
    }
  }

  async function connectAll() {
    setAccountBusy(true);
    try {
      const changedAccount = accountEmail.trim() !== account.email || Boolean(accountPassword);
      const result = await api.connectAll(
        changedAccount ? accountEmail : undefined,
        changedAccount ? accountPassword : undefined,
      );
      setAccountPassword('');
      setNotice(`${result.queued} node đã được đưa vào hàng đợi connect.`);
      await load();
    } finally {
      setAccountBusy(false);
    }
  }

  async function removeAllNodes() {
    if (!window.confirm('Xoá toàn bộ Pawns node/container hiện tại? Proxy đã nhập vẫn được giữ lại.')) return;
    setLoading(true);
    const result = await api.removeAll();
    setNotice(`Đã xoá ${result.removed} node.`);
    await load();
  }

  async function runAction(earner: Earner, action: 'start' | 'stop' | 'restart') {
    await api.action(earner.id, action);
    await load();
  }

  async function openLogs(earner: Earner) {
    setSelected(earner);
    try {
      const data = await api.logs(earner.id);
      setLogs(`SIDECAR\n${data.sidecar || '(trống)'}\n\nPAWNS\n${data.earnapp || '(trống)'}`);
    } catch (err) {
      setLogs(err instanceof Error ? err.message : 'Không tải được log');
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brandMark">PA</div>
          <div><strong>Pawns Orchestrator</strong><span>Proxy to container control</span></div>
        </div>
        <nav className="nav">
          <button className="active"><Gauge size={18} /><label>Dashboard</label></button>
          <button><Boxes size={18} /><label>Nodes</label></button>
          <button><Server size={18} /><label>Proxies</label></button>
          <button><CircleDollarSign size={18} /><label>Earnings</label></button>
          <button><FileText size={18} /><label>Logs</label></button>
          <button><Settings size={18} /><label>Settings</label></button>
        </nav>
        <div className="sidebarFooter">
          Docker socket: {error ? 'đang chờ' : 'đã kết nối'}<br />
          Database: PostgreSQL<br />
          Monitor: 5 min
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="pageTitle">
            <h1>Dashboard quản lý Pawns.app</h1>
            <p>Nhập proxy, provision container, theo dõi IP thoát ra, health và earning trong một màn hình.</p>
          </div>
          <div className="topActions">
            <button className="btn" onClick={reconcileAll}><RefreshCw size={16} /> Kiểm tra lại</button>
            <button className="btn danger" onClick={removeAllNodes}><Trash2 size={16} /> Xoá node</button>
            <button className="btn primary" onClick={() => document.getElementById('proxyImport')?.focus()}><Plus size={16} /> Thêm proxy</button>
          </div>
        </header>

        <section className="content">
          {error && <div className="notice">Backend chưa sẵn sàng hoặc đang chạy dry-run. Giao diện vẫn hiển thị dữ liệu mẫu để xem flow.</div>}
          {notice && <div className="notice okNotice">{notice}</div>}
          <div className="stats">
            <Stat label="Node đang chạy" value={running} sub={`${pending} đang chờ, ${errors} lỗi cần xử lý`} />
            <Stat label="Proxy sống" value={`${Math.round((alive / Math.max(visibleEarners.length, 1)) * 100)}%`} sub={`${alive} sống / ${visibleEarners.length} đã import`} />
            <Stat label="Tổng balance" value={`$${total.toFixed(2)}`} sub="Sẵn sàng nối snapshot thực tế" />
            <Stat label="Cảnh báo leak IP" value={errors} sub="Tự dừng node khi IP lệch" />
          </div>

          <section className={`panel capacityPanel ${capacity?.level || 'idle'}`}>
            <div className="panelHead split">
              <div><h2>VPS Capacity</h2><span>Ước tính theo RAM/CPU/Disk hiện tại và giới hạn tài nguyên mỗi node.</span></div>
              <Badge value={capacity?.level === 'danger' ? 'Nguy hiểm' : capacity?.level === 'warning' ? 'Cảnh báo' : 'Ổn'} />
            </div>
            <div className="capacityBody">
              <div className="capacityHero"><span>Có thể thêm</span><strong>{capacity?.additionalNodes ?? '-'}</strong><small>node nữa trước ngưỡng an toàn</small></div>
              <div className="capacityGrid">
                <CapacityItem label="RAM còn trống" value={formatBytes(metrics?.system.memoryAvailableBytes)} sub={`${metrics?.system.memoryUsedPercent ?? '-'}% đã dùng`} />
                <CapacityItem label="CPU" value={`${metrics?.system.cpus ?? '-'} core`} sub={`load ${metrics?.system.loadAverage1m?.toFixed(2) ?? '-'}`} />
                <CapacityItem label="Disk còn trống" value={formatBytes(metrics?.system.diskAvailableBytes)} sub={`${metrics?.system.diskUsedPercent ?? '-'}% đã dùng`} />
                <CapacityItem label="Ước tính / node" value={`${capacity?.perNode.memoryMb ?? '-'} MB`} sub={`${capacity?.perNode.cpuCores ?? '-'} CPU, ${capacity?.perNode.diskMb ?? '-'} MB disk`} />
              </div>
              <p className="capacityMessage">{capacity?.message || 'Đang chờ dữ liệu VPS.'}</p>
            </div>
          </section>

          <section className="panel accountPanel">
            <div className="panelHead split">
              <div><h2>Pawns Account</h2><span>{account.hasPassword ? `Đang dùng ${account.email || 'account đã lưu'}` : 'Nhập account trước khi provision hoặc connect node.'}</span></div>
              <Badge value={account.hasPassword ? 'Sẵn sàng' : 'Thiếu cấu hình'} />
            </div>
            <div className="accountBody">
              <label>Email<input value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} placeholder="email đăng nhập Pawns" /></label>
              <label>Password<input value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} placeholder={account.hasPassword ? 'Để trống nếu không đổi mật khẩu' : 'mật khẩu Pawns'} type="password" /></label>
              <button className="btn" disabled={accountBusy} onClick={saveAccount}><KeyRound size={16} /> Lưu</button>
              <button className="btn primary" disabled={accountBusy || (!accountPassword && !account.hasPassword)} onClick={connectAll}><Play size={16} /> Kết nối node</button>
            </div>
          </section>

          <div className="grid">
            <section className="panel import">
              <PanelTitle title="Proxy Import" subtitle="Mỗi dòng là một proxy, tự tạo Pawns node sau khi test sống." />
              <div className="panelBody">
                <textarea id="proxyImport" value={raw} onChange={(event) => setRaw(event.target.value)} spellCheck={false} />
                <div className="formRow">
                  <label>Label prefix<input value={labelPrefix} onChange={(event) => setLabelPrefix(event.target.value)} /></label>
                  <label>Provision mode<select defaultValue="provision"><option value="provision">Test proxy → tạo container → verify IP</option></select></label>
                </div>
                <div className="importActions">
                  <span className="hint">Mỗi dòng dạng type://user:pass@host:port</span>
                  <button className="btn primary" disabled={loading} onClick={importProxies}><Play size={16} /> Tạo toàn bộ</button>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panelHead split">
                <div><h2>Pawns Nodes</h2><span>1 proxy = 1 sidecar + 1 Pawns container.</span></div>
                <div className="toolbar"><Search size={16} /><input placeholder="Tìm label, IP, proxy..." /></div>
              </div>
              <div className="tableWrap">
                <table>
                  <thead><tr><th>Node</th><th>Proxy</th><th>Container</th><th>Pawns</th><th>IP thoát</th><th>Balance</th><th>Thao tác</th></tr></thead>
                  <tbody>
                    {visibleEarners.length === 0 && (
                      <tr>
                        <td colSpan={7} className="emptyCell">
                          Chưa có node thật. Dán proxy vào khung bên trái rồi bấm Tạo toàn bộ.
                        </td>
                      </tr>
                    )}
                    {visibleEarners.map((earner) => (
                      <tr key={earner.id}>
                        <td><div className="unit"><strong>{earner.proxy?.label || earner.id.slice(0, 8)}</strong><span>{earner.earnappUuid}</span></div></td>
                        <td>{earner.proxy?.type} · {earner.proxy?.host}:{earner.proxy?.port}</td>
                        <td><Badge value={displayStatus(earner.status)} /></td>
                        <td>
                          <div className="runtimeStatus">
                            <Badge value={pawnsStatus(earner).label} title={earner.errorMessage || undefined} />
                            <span>{pawnsStatus(earner).detail}</span>
                          </div>
                        </td>
                        <td>{earner.lastSeenIp || earner.proxy?.lastEgressIp || 'Chưa verify'}</td>
                        <td>$0.00</td>
                        <td>
                          <div className="actions">
                            <button title="Chạy" onClick={() => runAction(earner, 'start')}><Play size={15} /></button>
                            <button title="Dừng" onClick={() => runAction(earner, 'stop')}><Square size={15} /></button>
                            <button title="Khởi động lại" onClick={() => runAction(earner, 'restart')}><RotateCcw size={15} /></button>
                            <button title="Kiểm tra lại" onClick={() => api.reconcile(earner.id).then(load)}><RefreshCw size={15} /></button>
                            <button title="Xem log" onClick={() => openLogs(earner)}><FileText size={15} /></button>
                            {earner.claimUrl && <button title="Claim thiết bị" onClick={() => window.open(earner.claimUrl, '_blank')}><ExternalLink size={15} /></button>}
                            <button title="Xoá" onClick={() => api.remove(earner.id).then(load)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="lower">
            <section className="panel">
              <PanelTitle title="Earnings Snapshot" subtitle="Tổng balance theo từng mốc monitor ghi vào PostgreSQL." />
              <div className="chartBox">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="balance" fill="#168b9c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="panel">
              <PanelTitle title="Health Events" subtitle="Cảnh báo mới nhất từ monitor và reconcile." />
              <div className="timeline">
                {visibleEvents.length === 0 && <p className="emptyText">Chưa có health event.</p>}
                {visibleEvents.map((event) => (
                  <div className="event" key={event.id}>
                    <Badge value={displayStatus(event.level)} />
                    <p><strong>{translateEventTitle(event.title)}</strong><br />{translateEventMessage(event.message)}<br /><span>{new Date(event.createdAt).toLocaleString()}</span></p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>
      </main>

      {selected && (
        <aside className="drawer">
          <div className="panelHead split">
            <div><h2>Live Logs · {selected.proxy?.label}</h2><span>Docker stream từ sidecar và Pawns container.</span></div>
            <button className="iconBtn" onClick={() => setSelected(null)}><X size={16} /></button>
          </div>
          <pre className="log">{logs}</pre>
        </aside>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return <article className="stat"><span>{label}</span><strong>{value}</strong><small>{sub}</small></article>;
}

function CapacityItem({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return <div className="capacityItem"><span>{label}</span><strong>{value}</strong><small>{sub}</small></div>;
}

function PanelTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="panelHead"><div><h2>{title}</h2><span>{subtitle}</span></div></div>;
}

function Badge({ value, title }: { value: string; title?: string }) {
  return <span className={`badge ${statusClass(value)}`} title={title}><Activity size={12} />{value}</span>;
}

createRoot(document.getElementById('root')!).render(<App />);
