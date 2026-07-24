# Pawns Orchestrator

Dashboard quản lý nhiều Pawns.app node theo proxy, có giao diện nhập account, import proxy, connect node, kiểm tra IP thoát ra và xem trạng thái realtime.

![Pawns Orchestrator demo](docs/demo-dashboard.svg)

## Điểm Nổi Bật

- Nhập email/password Pawns trực tiếp trong dashboard.
- Import proxy hàng loạt, mỗi proxy tự tạo một node.
- Connect/reconnect toàn bộ node bằng một nút.
- Theo dõi trạng thái `connected`, `waiting`, `error`, IP thoát ra và log.
- Có script cài đặt VPS một lệnh cho người mới.

Luồng đơn giản:

1. Mua VPS Ubuntu/Debian.
2. SSH vào VPS bằng `root`.
3. Chạy script install.
4. Mở dashboard, nhập account Pawns, nhập proxy, bấm chạy.

> Không commit `.env`, proxy, email, password, `frontend/.htpasswd`, hoặc backup database lên GitHub.

## Cài Đặt Nhanh

Login VPS:

```bash
ssh root@IP_VPS_CUA_BAN
```

Chạy script:

```bash
curl -fsSL https://raw.githubusercontent.com/thanh743/pawns-orchestrator/main/scripts/install-vps.sh -o /tmp/install-pawns.sh
bash /tmp/install-pawns.sh
```

Đặt mật khẩu dashboard tự chọn:

```bash
DASHBOARD_PASSWORD='mat-khau-cua-ban' bash /tmp/install-pawns.sh
```

Cách nhanh nhất, dùng file cài nhanh:

```bash
curl -fsSL https://raw.githubusercontent.com/thanh743/pawns-orchestrator/main/scripts/quick-install.sh -o /tmp/quick-install-pawns.sh
DASHBOARD_PASSWORD='routerProxy' bash /tmp/quick-install-pawns.sh
```

Nếu muốn xoá sạch và cài lại từ đầu để test:

```bash
curl -fsSL https://raw.githubusercontent.com/thanh743/pawns-orchestrator/main/scripts/quick-reinstall.sh -o /tmp/reinstall-pawns.sh
RESET_PAWNS=true DASHBOARD_PASSWORD='routerProxy' bash /tmp/reinstall-pawns.sh
```

Nếu dùng fork riêng, thêm:

```bash
REPO_URL='https://github.com/YOUR_USERNAME/pawns-orchestrator.git' bash /tmp/install-pawns.sh
```

Script tự cài Docker, clone source, tạo `.env`, build sidecar, chạy PostgreSQL/Redis/backend/frontend và in ra link dashboard.

## Dùng Dashboard

Mở:

```text
http://IP_VPS:5175
```

Port mặc định khi cài chung nhiều bộ:

- Dashboard: `5175`
- Backend nội bộ host: `4102`
- PostgreSQL host: `55434`
- Redis host: `56381`

Đăng nhập bằng user/password script in ra.

Trong dashboard:

1. Nhập email/password tại **Pawns Account** rồi bấm **Save**.
2. Dán proxy vào **Proxy Import**.
3. Bấm **Provision All**.
4. Nếu muốn reconnect toàn bộ node, bấm **Connect nodes**.
5. Nếu muốn dọn nhẹ VPS, bấm **Clear nodes**.

Proxy hỗ trợ:

```text
socks5://user:pass@host:port
http://user:pass@host:port
```

## Lệnh Quản Lý

```bash
cd /opt/pawns-orchestrator
docker compose ps
docker logs -f pawns-backend
docker compose restart backend frontend
docker compose down
```

Update:

```bash
cd /opt/pawns-orchestrator
git pull
docker compose --profile build-sidecar build sidecar-builder
docker compose up -d --build backend frontend
```

Backup:

```bash
APP_DIR=/opt/pawns-orchestrator /opt/pawns-orchestrator/scripts/backup-postgres.sh
```

## VPS Khuyến Nghị

Test nhỏ:

- 2 vCPU
- 4 GB RAM
- 30 GB disk

Chạy nhiều node:

- 4-8 vCPU
- 8-16 GB RAM
- 60 GB disk trở lên

## Ghi Chú

Pawns có thể báo `non_residential_ip`, `ip_used`, `cant_open_port`, hoặc waiting lâu với một số loại proxy/IP. Tool chỉ giúp quản lý node, kiểm IP thoát ra và log; việc IP có được nền tảng chấp nhận hay không phụ thuộc vào chính sách của Pawns.
