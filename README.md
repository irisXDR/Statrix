<div align="center">
  <img src="frontend/static/images/favicon-circle.png" alt="Statrix logo" width="104" height="104" />

  <h1>Statrix</h1>

  <p><strong>Self-hosted uptime monitoring, server telemetry, and incident management system.</strong></p>

  <p>
    <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.13%2B-3776AB?logo=python&logoColor=white" alt="Python 3.13+" /></a>
    <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white" alt="FastAPI" /></a>
    <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
    <a href="https://redis.io/"><img src="https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white" alt="Redis" /></a>
    <a href="https://opensource.org/license/mit"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="MIT license" /></a>
  </p>

  <p>
    <a href="https://app.koyeb.com/deploy?name=statrix&type=git&repository=github.com/irisXDR/Statrix&branch=master&builder=dockerfile&dockerfile=Dockerfile&ports=8000:http"><img src="https://www.koyeb.com/static/images/deploy/button.svg" alt="Deploy to Koyeb" /></a><br/>
    <a href="https://status.chiheisen.de"><strong>Live demo</strong></a>
  </p>
</div>

> Statrix is still being actively developed. If something breaks or behaves oddly, please [open an issue](https://github.com/irisXDR/Statrix/issues).

---

## What it does

Statrix is for the case where you want your own status page without handing the whole job to a hosted monitoring service. It watches websites, cron jobs, and servers, then gives you a public status page and a small admin dashboard to manage everything.

It keeps the data in your own PostgreSQL database. Redis is used for the faster paths, but PostgreSQL remains the source of truth.

### A few things it can do

- Check HTTP/HTTPS endpoints and track response time
- Watch cron jobs through heartbeat ping URLs
- Collect CPU, RAM, disk, load, and network metrics from server agents
- Show uptime for the last 24 hours, 7 days, 30 days, year, and total lifetime
- Publish a clean public status page with incidents and maintenance notices
- Send downtime and recovery emails through SMTP
- Group monitors by category and control whether they are public or private
- Generate install commands for Linux, macOS, and Windows server agents

The goal is not to copy every feature of a large monitoring platform. It is to cover the useful parts in a way that stays understandable and self-hostable.

---

## Screenshots

### Public status page

<img src="frontend/static/images/status.png" alt="Statrix public status page" width="94%" />

### Monitor report

<img src="frontend/static/images/report.png" alt="Statrix monitor report with server telemetry" width="94%" />

### Admin dashboard

<img src="frontend/static/images/dash.png" alt="Statrix admin dashboard" width="94%" />

### Admin sign-in

<img src="frontend/static/images/login.png" alt="Statrix admin sign-in page" width="94%" />

---

## How it is put together

The project is intentionally simple:

- **FastAPI** serves the API and the static frontend.
- **PostgreSQL** stores monitors, checks, incidents, and telemetry.
- **Redis** handles cache data, status summaries, and coordination.
- **APScheduler** runs monitor checks and compression jobs in the background.
- **Server agents** post host metrics back to the same application.

There is no separate frontend build step. The UI is plain HTML, CSS, and JavaScript inside `frontend/`.

---

## Running it locally

You need Python 3.13+, PostgreSQL, and preferably Redis.

```bash
git clone https://github.com/irisXDR/Statrix.git
cd Statrix

cp .env.example .env
# Fill in the required values in .env

pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Then open:

- Public status page: <http://localhost:8000/>
- Admin login: <http://localhost:8000/edit>
- Health check: <http://localhost:8000/health>

<details>
<summary><strong>Docker quick start</strong></summary>

```bash
docker build -t statrix .
docker run --name statrix -p 8000:8000 --env-file .env statrix
```

</details>

---

## Configuration

The full list of supported settings lives in [`.env.example`](.env.example). These are the ones you must sort out first:

| Variable | Why it is needed |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Signs admin login tokens |
| `OWNER_EMAIL` | Email for the initial admin account |
| `OWNER_PASSWORD` | Password for the initial admin account |
| `APP_URL` | Public URL used in generated links and agent commands |
| `REDIS_URL` | Required when `CACHE_BACKEND=redis` |

<details>
<summary><strong>Configuration notes and small-instance tuning</strong></summary>

Generate a suitable JWT secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

For small instances, keep the deployment single-worker:

```env
WEB_CONCURRENCY=1
UPTIME_PROBE_CONCURRENCY=5
```

`UPTIME_PROBE_CONCURRENCY` controls how many website probes run at once. Lower it if the instance is CPU constrained; raise it if monitor sweeps take too long.

</details>

---

## Deploying to Koyeb

The easiest route is the **Deploy to Koyeb** button above.

<details>
<summary><strong>Manual Koyeb setup</strong></summary>

1. Create a Koyeb app from this repository.
2. Choose the `master` branch and Dockerfile deployment.
3. Expose port `8000`.
4. Set `/health` as the health-check path.
5. Add the environment variables from `.env.example`.
6. Start with one instance.

The included [`koyeb.yaml`](koyeb.yaml) matches the intended single-instance setup.

</details>

---

## Server agents

Server agents are what make the CPU, memory, disk, and network charts work.

<details>
<summary><strong>Agent setup flow</strong></summary>

1. Create a **Heartbeat (Server Agent)** monitor in the dashboard.
2. Copy the generated install command.
3. Run that command on the machine you want to monitor.

The command already contains the right SID and server URL. Platform-specific details are documented in [`shell/README.md`](shell/README.md).

</details>

---

## Email alerts

Statrix can send downtime and recovery emails through normal SMTP.

<details>
<summary><strong>Gmail SMTP example</strong></summary>

Gmail works if you use an App Password:

```env
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-account@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=Statrix Alerts <alerts@your-domain.tld>
NOTIFICATION_EMAIL=you@your-domain.tld
```

If you use a custom sender address, verify it in Gmail and set up SPF for the domain. Gmail is fine for operational alerts, but it is not a bulk email service.

</details>

---

## When something does not work

<details>
<summary><strong>The app does not start</strong></summary>

Check `DATABASE_URL`, `REDIS_URL`, and the required owner/JWT settings first. Startup logs usually identify which one is wrong.

</details>

<details>
<summary><strong>The status page returns 503</strong></summary>

If `CACHE_FAIL_FAST=true`, this usually means Redis is unreachable or unhealthy.

</details>

<details>
<summary><strong>No email arrives</strong></summary>

Confirm the App Password, recipient address, sender verification, and spam folder.

</details>

<details>
<summary><strong>An agent stays silent</strong></summary>

Confirm that the host can reach `APP_URL`, then reinstall using the command generated by the dashboard.

</details>

<details>
<summary><strong>Charts are missing</strong></summary>

Check whether the browser or network is blocking the pinned Chart.js CDN script.

</details>

---

## Project notes

Statrix is released under the [MIT License](https://opensource.org/license/mit).

Issues and bug reports are welcome on [GitHub](https://github.com/irisXDR/Statrix/issues). If you find the project useful and want to support it, you can do that [here](https://telegram.me/irisXDR).

<div align="center">
  <img src="frontend/static/images/footer.png" alt="" />
  <p>
    <em>Made with ❤️ by <a href="https://telegram.me/irisXDR">irisXDR</a></em><br/>
    <em>Inspired by <a href="https://hetrixtools.com">HetrixTools</a></em>
  </p>
</div>

## 🙏 Credits

- [irisXDR](https://telegram.me/irisXDR) for creating it from scratch
- Some AI Tools have been used to create certain portions of this repository.
