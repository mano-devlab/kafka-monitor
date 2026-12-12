# Kafka Monitor

A self-contained web console for Apache Kafka and Kafka Connect. It ships as one jar with an embedded web server and needs no database and no extra services.

It covers:

- **Live dashboard.** Brokers, topics, partitions, produce rate, consumer lag, connectors and alerts update every few seconds over Server-Sent Events, with no page reload.
- **Topics.** Browse, search and live-tail messages; produce, re-send and edit messages; create topics, edit configs, add partitions, purge messages, and delete one or many topics.
- **Consumer groups.** Lag per group, topic and partition, with history charts. Offset reset (earliest, latest, timestamp, offset, or shift by N) with a preview first. Delete groups or offsets.
- **Kafka Connect.** Worker health; connector and task state with error traces; restart, pause, resume and stop; create a connector with validation; edit config with diff and validation; view, alter and reset offsets; logger levels.
- **Brokers.** Broker configs, log directories, and disk usage per topic.
- **ACLs.** List, add and delete.
- **Alerts.** Kafka down, broker missing, offline or under-replicated partitions, consumer lag or stall, and failed connectors, tasks or workers. Alerts can be silenced and sent to a webhook (Slack, Teams or Google Chat).
- **Security.** Sign-in with three roles, a Users page to add, change, disable and delete users without a restart, self-service password change, read-only mode, an audit log of every change, CSRF protection, a strict Content Security Policy, and login rate limiting.
- **Integrations.** Prometheus `/metrics` and a `/health` endpoint for load balancers and uptime checks.
- **Look and feel.** Light, dark and system themes, and a responsive layout that also works on a phone.

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Build](#2-build)
3. [Configure](#3-configure)
4. [Create users and passwords](#4-create-users-and-passwords)
5. [Run](#5-run)
6. [Use the console](#6-use-the-console)
7. [Roles and permissions](#7-roles-and-permissions)
8. [Deleting topics and other destructive actions](#8-deleting-topics-and-other-destructive-actions)
9. [Alerts and webhook](#9-alerts-and-webhook)
10. [Prometheus metrics and health check](#10-prometheus-metrics-and-health-check)
11. [Audit log](#11-audit-log)
12. [Run as a service](#12-run-as-a-service)
13. [Security checklist](#13-security-checklist)
14. [Configuration reference](#14-configuration-reference)
15. [Troubleshooting](#15-troubleshooting)
16. [Project layout](#16-project-layout)

---

## 1. Prerequisites

| What | Version | Notes |
|---|---|---|
| JDK to **build** | 17 or newer (21 recommended) | The Gradle wrapper (8.6) is included. Gradle itself does not need to be installed. |
| Java to **run** | 17 or newer | Only a JRE is needed on the server. |
| Kafka | 2.8 or newer (tested with 3.x) | Needs the AdminClient API. KRaft and ZooKeeper clusters both work. |
| Kafka Connect | optional, 3.x | Offsets view and edit need 3.5+. Stop and cluster-wide logger levels need 3.7+. |
| Network | | The monitor host must reach every broker's *advertised* listener and the Connect REST port. |

> On this machine the default `java` is JDK 8, which **cannot** build the project. Use the Azul JDK 21 at `%USERPROFILE%\.jdks\azul-21.0.11` as shown below.

## 2. Build

From the project folder (`kafka-monitor`):

**Windows (PowerShell)**

```powershell
$env:JAVA_HOME = "$env:USERPROFILE\.jdks\azul-21.0.11"
.\gradlew.bat --no-daemon clean jar
```

**Linux / macOS**

```bash
export JAVA_HOME=/path/to/jdk-21
./gradlew --no-daemon clean jar
```

The result is a single runnable "fat" jar that already contains the Kafka client, Jackson and the web UI:

```
build/libs/kafka-monitor-1.0.0.jar
```

Check it:

```powershell
java -jar build\libs\kafka-monitor-1.0.0.jar --version
```

The first build downloads dependencies from Maven Central, so it must run online.

## 3. Configure

The monitor reads `kafka-monitor.properties` from the **current directory**. You can point it at another file with `-Dconfig=<path>` or the environment variable `KAFKA_MONITOR_CONFIG`.

1. Copy the example file:

   ```powershell
   Copy-Item kafka-monitor.properties.example kafka-monitor.properties
   ```

2. Set at least these keys:

   ```properties
   cluster.name=SplashBI Dev Kafka
   kafka.bootstrap.servers=192.168.4.135:9092,192.168.4.135:9094,192.168.4.135:9096
   connect.urls=http://192.168.4.135:8083,http://192.168.4.135:8084
   ```

3. For SASL or SSL clusters, add the client settings with a `kafka.` prefix. Everything after `kafka.` goes unchanged to the Kafka clients:

   ```properties
   kafka.security.protocol=SASL_SSL
   kafka.sasl.mechanism=PLAIN
   kafka.sasl.jaas.config=org.apache.kafka.common.security.plain.PlainLoginModule required username="monitor" password="secret";
   ```

4. Any key can also be given on the command line, and the command line wins over the file. For example:
   `-Dserver.port=8099 -Dreadonly=true`.

All keys are listed in [section 14](#14-configuration-reference).

## 4. Create users and passwords

Without any user the console has **no sign-in, and every visitor is ADMIN**. The monitor prints a warning at startup in that case, and the console shows a banner with a link to create the first user. Always create users before you share the URL.

There are two ways to manage users, and both can be used together:

| | **Users page in the console** (recommended) | **`auth.user.*` lines in `kafka-monitor.properties`** |
|---|---|---|
| Who | Any signed-in ADMIN | Whoever can edit the file on the server |
| Takes effect | Immediately, no restart | After a restart |
| Stored in | `kafka-monitor-users.json` (`users.file`), next to the jar | `kafka-monitor.properties` |
| Can do | Add, change role, disable/enable, reset password, delete; every user can change their own password | Add, change, remove by editing lines |
| Shown in the console as | Normal rows | Rows tagged **properties file**, locked (read-only) |

### Users page (recommended)

#### First start: create the first ADMIN

1. Start the monitor with no `auth.user.*` lines in `kafka-monitor.properties`. Sign-in is off.
2. Open `http://<server>:9999`. A banner says sign-in is disabled. Click **Create the first ADMIN user**, or open **Governance → Users**.
3. Click **Add user**, enter a username and a password (twice), and click **Create and turn on sign-in**. The first user is always an ADMIN.
4. Sign-in turns on at once. The page reloads to the sign-in screen; sign in with the user you just created.

> Do this straight after the first start, before sharing the URL. Until the first user exists, anyone who can reach the port can create it.

If your `kafka-monitor.properties` already has an `auth.user.admin=ADMIN:...` line, sign in with that user instead. It can manage UI users straight away.

#### Add a user

1. Sign in as an ADMIN and open **Governance → Users**.
2. Click **Add user**.
3. Enter the username, pick the role (the dialog shows what the role can do), and type the password twice.
4. Click **Add user**. The person can sign in immediately.

Rules:

- Username: 1-64 characters, letters, digits, `.`, `_`, `-` or `@`. Names are case-insensitive, so `Ravi` and `ravi` are the same user.
- Password: at least 8 characters, and not the same as the username.

#### Change, disable, reset or delete

All of these act at once; nobody has to restart anything.

| Task | How | Effect on the person's open sessions |
|---|---|---|
| Change role | Pick the new role in the **Role** drop-down of that row | Their open sessions switch to the new role on the next click |
| Disable | **Disable** (confirm) | Signed out at once; cannot sign in until enabled again. Nothing is deleted. |
| Enable | **Enable** | Can sign in again with the same password |
| Reset password | **Reset password**, type the new one twice | Signed out everywhere; must use the new password |
| Delete | Trash icon, then type the username to confirm | Signed out at once; the user is removed permanently. Use **Disable** if they may come back. |

The table also shows each user's last sign-in time, how many sessions are open now, and who created the user and when.

Safety rules the console enforces:

- You cannot disable, delete or demote your own account, so you cannot lock yourself out by accident.
- At least one enabled ADMIN always remains.
- Users from `kafka-monitor.properties` are locked in the console; change them in the file.

#### Change your own password

Every user created on the Users page, whatever their role, can change their own password: click the **key icon** next to the name in the top-right corner, enter the current password and the new one twice. Their other sessions are signed out; the current one stays signed in.

Users defined in `kafka-monitor.properties` do not get the key icon, because their password lives in that file.

#### Who can open the Users page

Only users whose role is **ADMIN**. With `readonly=true` an ADMIN is capped at VIEWER for Kafka and Connect actions, but can still manage users, because that does not change Kafka.

#### Where the users are stored

- File: `kafka-monitor-users.json` in the monitor's working directory. On the Kafka server that is `/u01/kafka/kafka-setup/monitor/kafka-monitor-users.json`. Change it with `users.file=<path>`.
- It holds usernames, roles, PBKDF2 password hashes (never plain text), enabled flag, created/updated by and time, and last sign-in.
- The monitor creates it when the first user is added, and writes it atomically (temp file, then rename). On Linux it is created with permission `600`.
- **Back it up** together with `kafka-monitor.properties`. If it is lost, the UI users are gone; users in the properties file still work.
- Do not edit it by hand while the monitor runs; the monitor rewrites it on every change.

### Users in `kafka-monitor.properties` (alternative)

Use this when you want users fixed in configuration, for example a break-glass admin that nobody can remove from the console.

1. Generate a password hash. The command prompts twice, and the password must be at least 8 characters. Use the prompt, not `hash-password <password>`, which would leave the password in shell history.

   ```bash
   cd /u01/kafka/kafka-setup/monitor
   java -jar kafka-monitor-1.0.0.jar hash-password
   ```

   On a Windows PC, use Java 17 or newer:

   ```powershell
   & "$env:USERPROFILE\.jdks\azul-21.0.11\bin\java.exe" -jar kafka-monitor-1.0.0.jar hash-password
   ```

   It prints something like:

   ```
   pbkdf2$210000$Zx9m...==$q1Lw...=
   ```

2. Add one line per user in `kafka-monitor.properties`, in the form `auth.user.<username>=<ROLE>:<hash>`:

   ```properties
   auth.user.admin=ADMIN:pbkdf2$210000$Zx9m...==$q1Lw...=
   auth.user.ops=OPERATOR:pbkdf2$210000$....
   ```

   The `ROLE:` prefix is **required**. A line without it, such as `auth.user.admin=pbkdf2$...`, stops the monitor at startup with:

   ```
   Configuration error: Invalid user entry auth.user.admin (expected ROLE:pbkdf2$...)
   ```

   To sign in, use the name after `auth.user.` (`admin` above) and the password you typed for `hash-password`.

3. Restart the monitor:

   ```bash
   ./monitor-stop.sh
   ./monitor-start.sh
   ```

   The startup lines show the total number of users (properties file plus Users page) and where the users file is, for example `auth=3 user(s)` and `users file=/u01/kafka/kafka-setup/monitor/kafka-monitor-users.json`.

To change one of these users, edit its line and restart:

| Task | What to edit |
|---|---|
| Change a password | Run `hash-password` again and replace the hash after `ROLE:` |
| Change a role | Change only the word before the colon, for example `VIEWER:` to `OPERATOR:`; keep the hash |
| Remove a user | Delete the line, or comment it out with `#` |
| Move the user to the Users page | Create the same person on the Users page under a **different** name, check they can sign in, then delete the line and restart. A properties line always wins over a Users-page user with the same name. |

Plain-text passwords are rejected at startup.

### Roles

Each user has exactly one role, spelled `VIEWER`, `OPERATOR` or `ADMIN`. Each role includes everything the role before it can do. The full table is in [section 7](#7-roles-and-permissions).

| Role | Typical use | Can do |
|---|---|---|
| `VIEWER` | Most people | See everything: dashboard, topics, messages, live tail, groups, connectors, brokers, alerts |
| `OPERATOR` | Support engineers | VIEWER, plus restart/pause/resume/stop connectors, produce messages, reset consumer offsets, silence alerts |
| `ADMIN` | A few owners | Everything, plus create/delete topics, edit configs, delete groups, create/edit/delete connectors, ACLs, audit log, **Users page** |

### How sign-in behaves

- **When sign-in is on:** as soon as at least one user exists (properties file or Users page). `auth.enabled=false` forces it off even with users, and the Users page then shows a warning. `auth.enabled=true` with no users at all stops the monitor at startup.
- **Session timeout:** `auth.session.timeout.minutes` (default 480, minimum 5) idle minutes.
- **Session cookie:** `KM_SESSION`, HttpOnly and SameSite=Strict. Set `server.cookie.secure=true` behind HTTPS.
- **Failed sign-ins:** 5 failures from one IP within 15 minutes, and further attempts from that IP get HTTP 429 for the rest of the window. A disabled user's sign-in fails with the normal "Invalid username or password" message.
- **Restart:** signs everyone out, because sessions are kept in memory. Users themselves are kept.
- **Sign out:** the arrow button next to the user name.
- **Audit log:** every sign-in and every user change (`user.create`, `user.update`, `user.password-reset`, `user.password-change`, `user.delete`) is recorded with the user, role, IP address, target and result ([section 11](#11-audit-log)). Passwords and hashes are never written to the audit log.

### User troubleshooting

| Symptom | Cause and fix |
|---|---|
| No **Users** item in the menu | You are not an ADMIN. Ask an ADMIN to change your role. |
| `User x is defined in kafka-monitor.properties` | That user is locked in the console. Edit its `auth.user.x` line and restart. |
| `At least one enabled ADMIN must remain` | Make another user ADMIN first, then change this one |
| `You cannot ... your own account` | Ask another ADMIN to do it |
| `The first user must be an ADMIN` | The very first user always gets ADMIN; add other roles afterwards |
| `Password must be at least 8 characters` | Choose a longer password |
| `Current password is incorrect` (change own password) | Retype it; if forgotten, ask an ADMIN to **Reset password** |
| Every ADMIN password forgotten | On the server, add a break-glass `auth.user.recovery=ADMIN:<hash>` line (see above), restart, sign in as `recovery`, reset the passwords, then remove the line and restart |
| `Cannot read users file ...` at startup | The JSON file is damaged. Restore it from backup, or move it away to start without UI users |
| `Invalid user entry auth.user.x (expected ROLE:pbkdf2$...)` | `ROLE:` prefix missing; write `auth.user.x=ADMIN:pbkdf2$...` |
| `User x needs a hashed password` | Plain-text password in the properties file; run `hash-password` and paste the hash |
| `No enum constant ...Role.XYZ` | Role misspelled in the properties file; use exactly `ADMIN`, `OPERATOR` or `VIEWER` |
| HTTP 429 on sign-in | Too many failed attempts; wait 15 minutes |
| A button is missing | The role does not allow it, or `readonly=true` is set |
| No sign-in page, everyone is ADMIN | No user exists yet; create the first ADMIN on the Users page |

### Good practice

- One user per person, so the audit log shows who did what.
- Give each person the lowest role that does the job.
- Keep at least two ADMINs, or one break-glass ADMIN in `kafka-monitor.properties`.
- Disable users when people leave the team, or delete them once you no longer need the history of who they were.
- Keep `kafka-monitor.properties` and `kafka-monitor-users.json` readable only by the account that runs the monitor (`chmod 600`), because they hold the password hashes.

## 5. Run

**Normal start.** This reads `./kafka-monitor.properties`:

```powershell
java -jar build\libs\kafka-monitor-1.0.0.jar
```

Then open **http://localhost:9999** (or `http://<server-host>:9999` from another machine).

**Quick start without a config file.** This runs read-only and is reachable from this PC only:

```powershell
java -Dreadonly=true -Dserver.bind=127.0.0.1 -Dkafka.bootstrap.servers=192.168.4.135:9092,192.168.4.135:9094,192.168.4.135:9096 -Dconnect.urls=http://192.168.4.135:8083,http://192.168.4.135:8084 -jar build\libs\kafka-monitor-1.0.0.jar
```

**Using a config file in another place:**

```powershell
java -Dconfig=D:\kafka-monitor\prod.properties -jar build\libs\kafka-monitor-1.0.0.jar
```

**Recommended JVM options** for a long-running server:

```powershell
java -Xms128m -Xmx512m -jar kafka-monitor-1.0.0.jar
```

The startup log shows the effective settings:

```
[KafkaMonitor] SplashBI Dev Kafka 1.0.0 listening on http://0.0.0.0:9999
[KafkaMonitor] config=C:\kafka-monitor\kafka-monitor.properties bootstrap=192.168.4.135:9092,... connect=http://192.168.4.135:8083,... poll=3s auth=3 user(s)
```

To stop the monitor, press `Ctrl+C`. It shuts down cleanly.

## 6. Use the console

### Overview

- The KPI tiles show brokers online, topics and partitions, under-replicated partitions, messages retained, produce rate, total consumer lag, connectors and active alerts. Click a tile to open its page.
- Two live charts show produce rate and consumer lag over the last hour. Hover over a chart for exact values.
- Lists show active alerts, connector health, the busiest topics and the groups with the most lag. Click a row to open its details.

### Live updates

- The **● Live** indicator in the top bar shows that data is streaming. **Pause** freezes the screen, for example while you read a table. **Play** resumes it.
- If the connection drops, the page reconnects by itself.

### Topics

- Search with the box, or press `/` to jump to it. Filter by *receiving data*, *idle*, *under-replicated* or *empty*. Tick *Show internal* to include `__consumer_offsets` and other internal topics. Click a column header to sort.
- Click a topic to open its drawer. It has these tabs:
  - **Messages**
    - Start from the newest or oldest messages, from an offset, or from a date and time. Filter by partition. Search text in the key, value and headers.
    - Click a message to expand it. JSON is shown highlighted, with headers and metadata. Debezium change events get an INSERT, UPDATE, DELETE or SNAPSHOT badge, and tombstones are marked.
    - Auto-refresh reloads the list when the topic receives data. When it is off, a "N new messages" button appears instead.
    - **Live tail** streams new messages as they arrive, keeping up to 500 on screen, and stops after 30 minutes.
    - **Copy value**, **Copy as JSON**, **Export** (download the loaded messages as JSON) and **Re-send / edit** (opens the Produce tab pre-filled).
  - **Partitions:** leader, replicas, in-sync replicas, earliest and latest offsets, and message count per partition.
  - **Consumers:** the groups that read this topic and their lag.
  - **Configuration:** overrides, with *Show defaults* to see all values. ADMIN can edit a value, add an override or reset it to the default.
  - **Produce** (OPERATOR): key, headers, value, an optional partition, and a number of copies (1–1000). There are *Format JSON* and *Minify* buttons, and you can send a null value (tombstone).
  - **Manage** (ADMIN): add partitions, purge messages, delete the topic.
- **Create topic** (ADMIN): set the name, partitions, replication factor, retention, cleanup policy, `min.insync.replicas`, and any other configs.

### Consumer groups

- Shows lag with a sparkline, state, members, commits per second and last progress. The filters are *over threshold*, *active*, *empty* and *Connect sink groups*.
- The group drawer has these tabs:
  - **Overview:** members, client IDs, hosts and their assigned partitions.
  - **Offsets & lag:** committed offset, log end, lag and consumer per partition, refreshed live.
  - **Lag history:** charts of lag and consumption rate.
  - **Reset offsets** (OPERATOR):
    1. Choose the topic, partition (or all), and a strategy: earliest, latest, a date and time, a specific offset, or shift by N.
    2. Press **Preview** to see current and new offsets and the lag afterwards.
    3. Press **Apply reset**.
    Kafka only allows this when the group has **no active members**. Stop the consumers first. For a Connect sink group (`connect-<name>`), stop the connector.
  - **Manage** (ADMIN): delete the group's offsets for one topic, or delete the whole group.

### Connectors

- The worker cards at the top show URL, version, connector count and response time. A worker shows red when it does not answer.
- The table shows type, class, state, tasks (one coloured chip per task, red when failed) and the worker. It has quick **Restart** and **Pause/Resume** buttons.
- **Restart all failed** restarts only the failed connectors and tasks, across all connectors.
- **New connector** (ADMIN):
  1. Pick an installed plugin and enter a name.
  2. Fill in the properties, in table or JSON mode.
  3. Press **Validate**. Errors are shown next to each property.
  4. Press **Create**.
- **Worker loggers:** view logger levels and change them on all workers at once, for example set `io.debezium` to `DEBUG` while you investigate. The levels reset when a worker restarts.
- The connector drawer has these tabs:
  - **Status:** state, worker, the full error trace of the connector and each task, and restart, pause, resume or stop buttons. Each task also has its own restart button.
  - **Configuration:** a table or JSON editor. Secrets show as `********` and stay unchanged unless you type a new value. **Save** validates first, then shows exactly which keys were added, changed or removed before it applies them.
  - **Offsets:** current source or sink offsets. ADMIN can alter or reset them; the connector must be **stopped** first.
  - **Topics:** the topics the connector has used.
  - **Manage:** lifecycle buttons, plus deleting the connector (ADMIN).

### Brokers

- Shows broker ID, host, rack, controller flag, leader partitions, replicas and disk used.
- The drawer has two tabs:
  - **Configuration:** all broker configs, with their source.
  - **Log directories:** disk used and free space, and the largest topics on that broker.

### Logs

Shows the Kafka Connect worker logs (and any other log file you configure), so you can see what a connector such as the Oracle ATP CDC connector printed, without signing in to the server.

- **Which logs.** The list is grouped: **Connector logs** (`connect.log` of each worker, where connectors such as the Oracle ATP connector write), **Broker logs** (`server.log` of each broker) and **Other logs** (controller, state-change and the monitor's own log). **All Connect workers** (the default) and **All brokers** search every file in the group at once and merge the entries by time, so you don't have to know which worker runs a task. GC logs and empty files are left out.
- **Time range.** Last 15 minutes, 1 hour (default), 6 hours, 24 hours, 7 days, or all. Older rotated files (for example `connect-2026-12-10-14.log`) are searched too when the range reaches back that far.
- **Search box.** Plain text matches anywhere in an entry, including its stack trace. It also understands `level:error`, `level:warn,error`, `connector:<name>` and `logger:<class>`, and text in quotes, for example `level:error connector:cdc-oracleatp "ORA-"`. Each active filter is shown as a chip under the toolbar; click × to remove it.
- **Chart.** Entries over the chosen range, one bar per time slot, errors in red and warnings in amber. Drag across bars (or click one) to zoom into that time.
- **Filter panel**, each with counts for the current search:
  - **Level**: tick levels to show only those.
  - **Connector**: the `[connector|task-0]` tag Kafka Connect adds to each line, and the `connector-producer-<name>-<task>` client lines. Click one to show only it.
  - **Log file** (when searching several files): click one to search only that file.
  - **Repeating problems**: warnings and errors grouped by message, with numbers and quoted values shown as `*`, most frequent first. Click one to show only those entries.
  - **Options**: **Hide REST calls** (on by default) hides the access lines Kafka Connect writes for every REST request, such as the monitor's own `GET /connectors` polling; **SplashBI classes only** keeps lines from `com.splashbi.*` classes; **Wrap long lines**; and how many entries to show (200 to 5,000).
- **Entries** are one line each. Click one for its details: time, level, file, connector and task, logger, the full message, its stack trace, **Show surrounding lines** (the 20 entries before and after it in the file, unfiltered, with this one highlighted), **Copy**, and **Only `<connector>`**.
- **Live** follows the chosen files and adds new entries at the bottom. If you scroll up, it stops jumping and shows "N new entries ↓" instead. It keeps the latest 3,000 entries, survives log rotation, and stops after 30 minutes.
- The download button saves the entries shown as a `.log` file.
- From a connector's drawer, **Logs** opens this page filtered to that connector.
- Each search reads at most `logs.max.scan.mb` per log (newest first). If a long range is cut short, the summary line says so. At most `logs.max.searches` searches run at once, so many people searching together can't take over the server's CPUs. With Hide REST calls on, the REST access lines are skipped before they are parsed, which keeps searches fast on a `connect.log` full of them (about 0.5 s for 128 MB in testing).

Setup: none on the kafka-setup server. With no `logs.*` settings, the monitor uses the `logs` folder next to its own folder, so running in `/u01/kafka/kafka-setup/monitor` it shows every `*.log` in `/u01/kafka/kafka-setup/logs` and its sub-folders (`connect1/connect.log`, `broker1/server.log` and so on). If there is none, it tries a `logs` folder inside its own folder. To use other files, add `logs.file.<name>=<path>` lines or `logs.dirs=<folder>` to `kafka-monitor.properties` and restart (see [section 14](#14-configuration-reference)). The monitor reads the files directly, so it must run on the Connect server or see the log folder through a shared mount, and the user running the monitor needs read access to the files. Kafka Connect writes `connect.log` in its log folder (`LOG_DIR`, by default `<kafka>/logs`). Each worker on the same server needs its own `LOG_DIR`, or both write to one file.

### ACLs

- Lists all ACL bindings. If no authorizer is configured, the page says so.
- ADMIN can add an ACL (principal, host, resource type and name, pattern, operation, permission) or delete one.

### Alerts

- The **Active alerts** table can be silenced for 1 hour or 24 hours, or unsilenced. A silenced alert still shows, but the webhook is muted.
- **Recent alert events** shows when alerts fired and resolved, with duration.
- **Alert rules** explains each rule. See [section 9](#9-alerts-and-webhook).

### Audit log (ADMIN)

- Search by text, and filter by action or result.
- **Export CSV** downloads the filtered rows.

### Users (ADMIN)

- Lists every user with role, status, last sign-in, open sessions and who created it.
- **Add user**, change the role from the drop-down, **Disable**/**Enable**, **Reset password**, and delete (type the name to confirm). Changes apply at once, without a restart.
- Users from `kafka-monitor.properties` are tagged **properties file** and locked.
- Every Users-page user can change their own password with the key icon next to their name.
- Full guide: [section 4](#4-create-users-and-passwords).

### Settings

- Shows your user and role, and a theme switch (System, Light or Dark).
- Shows the URLs for Prometheus and the health check, with a ready-made scrape job.
- Shows the effective server configuration. Secrets are masked.

### Keyboard

- `/` focuses the search box.
- `Esc` closes a dialog or drawer.

## 7. Roles and permissions

| Action | VIEWER | OPERATOR | ADMIN |
|---|:-:|:-:|:-:|
| View dashboard, topics, messages, groups, connectors, brokers, ACLs, alerts | ✔ | ✔ | ✔ |
| Live tail, export and copy messages | ✔ | ✔ | ✔ |
| Read log files on the Logs page (raise with `logs.role`) | ✔ | ✔ | ✔ |
| Silence alerts | | ✔ | ✔ |
| Produce or re-send messages | | ✔ | ✔ |
| Reset consumer group offsets | | ✔ | ✔ |
| Restart, pause, resume or stop connectors and tasks | | ✔ | ✔ |
| Create topic, edit topic config, add partitions | | | ✔ |
| **Delete topics**, purge messages | | | ✔ |
| Delete consumer group or its offsets | | | ✔ |
| Create, edit or delete connectors; alter or reset connector offsets | | | ✔ |
| Change Connect logger levels | | | ✔ |
| Add or delete ACLs | | | ✔ |
| View the audit log | | | ✔ |
| Change your own password (Users-page users) | ✔ | ✔ | ✔ |
| Manage users on the Users page | | | ✔ |

**Read-only mode** (`readonly=true`) caps **everyone** at VIEWER for Kafka and Connect actions, whatever their configured role, and the console shows a banner. Use it for a safe "look but don't touch" deployment, or when you point the monitor at production. ADMINs can still manage users in read-only mode, because that does not change Kafka.

The server enforces every permission. The UI only hides the buttons you cannot use.

## 8. Deleting topics and other destructive actions

### Delete one topic

There are three ways:

- On the **Topics** page, click the trash icon at the end of the row.
- Open the topic, go to **Manage**, then **Delete topic**.
- Select the topic's checkbox and use **Delete selected**.

The dialog then:

1. Lists the topic and warns if any consumer group still reads from it.
2. Asks you to **type the exact topic name**. The Delete button stays disabled until the text matches.
3. Shows a result message. The topic disappears from the list on the next poll.

### Delete several topics at once

1. Tick the checkbox of each topic. The header checkbox selects every topic visible under the current search or filter.
2. Click **Delete N selected**.
3. Type `DELETE N TOPICS`, for example `DELETE 3 TOPICS`, to confirm.

Each topic is reported separately: successes are listed, and each failure shows its reason.

### Rules for deletion

- Only **ADMIN** can delete, and never in read-only mode.
- Internal topics (names starting with `__`, such as `__consumer_offsets` and `__transaction_state`) **cannot** be deleted from the monitor.
- The brokers must allow deletion (`delete.topic.enable=true`, the default).
- If producers run with `auto.create.topics.enable=true`, a deleted topic can come back as soon as something writes to it. Stop those producers or connectors first.
- Every delete is written to the audit log with the user, IP and topic names.

### Other destructive actions

| Action | Where | Confirmation |
|---|---|---|
| Purge messages (all partitions or one) | Topic, then Manage | Type the topic name |
| Delete consumer group | Group, then Manage | Type the group ID |
| Delete group offsets for one topic | Group, then Manage | Confirm dialog |
| Apply offset reset | Group, then Reset offsets | Preview, then confirm |
| Delete connector | Connector, then Manage | Type the connector name |
| Reset connector offsets | Connector, then Offsets | Type the connector name (connector must be STOPPED) |
| Alter connector offsets | Connector, then Offsets | Confirm dialog (connector must be STOPPED) |
| Save connector config | Connector, then Configuration | Diff and confirm (restarts the connector) |
| Delete ACL | ACLs | Confirm dialog |

## 9. Alerts and webhook

The poller checks these rules every `poll.seconds`. A rule must hold for `alerts.for.polls` consecutive polls before it fires, which stops one slow poll from paging anyone. An alert resolves by itself when the condition clears.

| Rule | Severity | Fires when |
|---|---|---|
| Kafka unreachable | critical | The admin client cannot describe the cluster |
| Broker missing | critical | Fewer brokers are online than the highest count seen since the monitor started |
| Offline partitions | critical | A partition has no leader |
| Under-replicated | warning | ISR is smaller than the replica set |
| Connector failed / task failed | critical | Connector or task state is FAILED |
| Connect worker down | warning | A URL in `connect.urls` does not answer |
| Consumer lag | warning | Group lag is above `alerts.lag.threshold`, or above `alerts.lag.group.<id>` for that group |
| Consumer stalled | warning | Lag > 0 and members are connected, but no offset was committed for 5 minutes |

**Webhook.** Set `alerts.webhook.url` to a Slack, Microsoft Teams or Google Chat incoming webhook, or to any HTTP endpoint. On every FIRING or RESOLVED event the monitor POSTs:

```json
{
  "text": "🔴 [SplashBI Dev Kafka] FIRING CRITICAL - Connector adic-oracle-source is FAILED",
  "alert": { "status": "FIRING", "id": "connector.failed:adic-oracle-source", "severity": "critical",
             "category": "connector", "target": "adic-oracle-source", "message": "...", "cluster": "SplashBI Dev Kafka" }
}
```

A silenced alert sends nothing until its silence ends.

## 10. Prometheus metrics and health check

### `GET /metrics`

This endpoint uses the Prometheus text format and needs no sign-in. Turn it off with `metrics.enabled=false`.

| Metric | Labels |
|---|---|
| `kafka_monitor_kafka_up` | |
| `kafka_brokers`, `kafka_brokers_expected` | |
| `kafka_topics`, `kafka_partitions` | |
| `kafka_under_replicated_partitions`, `kafka_offline_partitions` | |
| `kafka_produce_rate` | |
| `kafka_topic_messages`, `kafka_topic_end_offset`, `kafka_topic_produce_rate`, `kafka_topic_size_bytes` | `topic` |
| `kafka_consumergroup_lag` | `group`, `topic` |
| `kafka_consumergroup_lag_total`, `kafka_consumergroup_members`, `kafka_consumergroup_commit_rate` | `group` |
| `kafka_connect_worker_up` | `url` |
| `kafka_connect_connector_state` | `connector`, `state` |
| `kafka_connect_connector_tasks`, `kafka_connect_connector_failed_tasks` | `connector` |
| `kafka_monitor_alerts_active` | `severity` |

Example scrape job:

```yaml
scrape_configs:
  - job_name: kafka-monitor
    scrape_interval: 15s
    metrics_path: /metrics
    static_configs:
      - targets: ['kafka-monitor-host:9999']
```

Example alert rule:

```yaml
- alert: KafkaConsumerLagHigh
  expr: kafka_consumergroup_lag_total > 10000
  for: 5m
```

### `GET /health`

This endpoint needs no sign-in. It returns HTTP **200** when the status is `UP` or `DEGRADED` (Kafka is reachable but a critical alert is active), and HTTP **503** when the status is `DOWN` (Kafka is unreachable or polling has stopped).

```json
{"status":"UP","kafka":"UP","connectWorkersUp":2,"connectWorkers":2,"activeAlerts":0,"lastPoll":1764748800000,"version":"1.0.0"}
```

## 11. Audit log

Every change made through the console is recorded with the time, user, role, client IP, action, target, details and result. Failed attempts are recorded too. Read-only actions and offset-reset previews are not recorded.

- The log is a file with one JSON object per line, written to `audit.file` (default `kafka-monitor-audit.log` in the working directory).
- The newest 2000 entries are kept in memory and shown on the **Audit log** page (ADMIN), with search, filters and CSV export.
- Ship the file to your log platform (Splunk, ELK, Loki) if you need long-term retention. The monitor never deletes it, so rotate it with your usual tooling.

Example line:

```json
{"time":"2026-12-03T10:15:42.120Z","user":"admin","role":"ADMIN","ip":"10.0.0.21","action":"topic.delete","target":"orders.tmp","detail":{"names":["orders.tmp"]},"ok":true}
```

Connector config saves list the keys that were added, changed or removed. Secret values are never written to the audit log.

## 12. Run as a service

### Deploy on the Kafka server (replacing the old monitor)

The old v1 monitor lives in `/u01/kafka/kafka-setup/monitor/` as `src/`, `out/` and `build.sh`. The new monitor goes in the same folder and needs only two files. `build/libs` exists only on the PC where you build; do **not** create it on the server.

Target layout:

```
/u01/kafka/kafka-setup/monitor/
├── old_v1/                     old src, out, build.sh (backup)
├── kafka-monitor-1.0.0.jar
├── kafka-monitor.properties
├── kafka-monitor-users.json    created when the first user is added on the Users page
├── kafka-monitor-audit.log     created automatically
└── logs/
```

1. **Build the jar on your PC** ([section 2](#2-build)). It is created at `kafka-monitor\build\libs\kafka-monitor-1.0.0.jar`.

2. **Stop the old monitor.** It uses port 9999 too, and the new one cannot start while that port is taken.

   ```bash
   ps -ef | grep -i KafkaMonitor | grep -v grep
   kill <PID>
   ```

3. **Back up the old files:**

   ```bash
   cd /u01/kafka/kafka-setup/monitor
   mkdir -p old_v1 logs
   mv src out build.sh old_v1/
   ```

4. **Upload with WinSCP** (or `scp`) into `/u01/kafka/kafka-setup/monitor/`:
   - `build\libs\kafka-monitor-1.0.0.jar`
   - `kafka-monitor.properties.example`, renamed to `kafka-monitor.properties` on the server

5. **Check Java.** You need Java 17 or newer:

   ```bash
   java -version
   ```

   If the default `java` is older, use the JDK that Kafka runs with. `ps -ef | grep kafka.Kafka` shows its path.

6. **Plan the first admin user** ([section 4](#4-create-users-and-passwords)). Either:
   - keep or add an `auth.user.admin=ADMIN:<hash>` line in `kafka-monitor.properties` (hash from `java -jar kafka-monitor-1.0.0.jar hash-password`; the `ADMIN:` prefix is required), or
   - leave out all `auth.user.*` lines and create the first ADMIN on the **Users** page straight after step 8, before you share the URL.

   Add everyone else on the Users page.

7. **Start it from inside the folder**, because the monitor reads `./kafka-monitor.properties`:

   ```bash
   cd /u01/kafka/kafka-setup/monitor
   nohup java -Xmx512m -jar kafka-monitor-1.0.0.jar > logs/monitor.out 2>&1 &
   tail -f logs/monitor.out
   ```

   Wait for `listening on http://0.0.0.0:9999`.

8. **Open** `http://<server-ip>:9999`, for example `http://192.168.4.135:9999`. If the page does not load from your PC, open the port:

   ```bash
   sudo firewall-cmd --add-port=9999/tcp --permanent && sudo firewall-cmd --reload
   ```

9. **Stop or restart.** Stop with `kill $(pgrep -f kafka-monitor-1.0.0.jar)`, then start again as in step 7. To start automatically after a reboot, use the systemd unit below with `WorkingDirectory=/u01/kafka/kafka-setup/monitor`.

**Using the kafka-setup scripts.** If the server has `monitor-start.sh` and `monitor-stop.sh` next to `env.sh`, use them instead of steps 7 and 9. They read the same `env.sh` variables as before: `KAFKA_SETUP_DIR`, `RUN_DIR`, `LOG_DIR`, `MONITOR_PID` and `MONITOR_PORT`.

```bash
./monitor-start.sh     # starts the newest monitor/kafka-monitor-*.jar and waits until it reports "listening on"
./monitor-stop.sh      # stops it gracefully; forces the stop after 15 s
```

- **Start**
  - Refuses to run if the old v1 monitor still holds the PID file.
  - Checks that the jar, the config file and Java 17+ are present.
  - Passes `-Dserver.port=$MONITOR_PORT` when that variable is set, which overrides `server.port` in the properties file.
  - Builds `kafka.bootstrap.servers` and `connect.urls` from the `env.sh` ports when the properties file does not set them:
    - `localhost:$BROKER1_PORT,localhost:$BROKER2_PORT,localhost:$BROKER3_PORT`
    - `http://localhost:$CONNECT1_PORT,http://localhost:$CONNECT2_PORT`

    On the kafka-setup server, comment out both keys in `kafka-monitor.properties`, so a port change in `env.sh` reaches the monitor too. A value written in the properties file always wins. Set `MONITOR_KAFKA_HOST` in `env.sh` to use a host other than `localhost`.
  - Appends output to `$LOG_DIR/monitor.log`; if startup fails, it prints the last 20 lines.
- **Stop**
  - Finds the process from the PID file.
  - Falls back to looking for a running `kafka-monitor-*.jar` process when the PID file is missing.
- **Optional overrides in `env.sh`**

  | Variable | Default |
  |---|---|
  | `MONITOR_JAVA` | `$JAVA_HOME/bin/java`, then `java` |
  | `MONITOR_HEAP` | `512m` |
  | `MONITOR_JAR` | newest `kafka-monitor-*.jar` in the folder |
  | `MONITOR_CONFIG` | `monitor/kafka-monitor.properties` |
  | `MONITOR_KAFKA_HOST` | `localhost`; the host used with the `env.sh` broker and Connect ports |

**Upgrading later.** Stop the monitor, replace the jar, and start it again. The properties file, `kafka-monitor-users.json` and the audit log stay as they are. Back up `kafka-monitor-users.json` with the properties file.

**Rollback.** Stop the new monitor, move the files in `old_v1/` back, and start the old one the way you did before.

### Windows (NSSM)

```powershell
nssm install KafkaMonitor "C:\Program Files\Java\jdk-21\bin\java.exe" "-Xmx512m -jar C:\kafka-monitor\kafka-monitor-1.0.0.jar"
nssm set KafkaMonitor AppDirectory C:\kafka-monitor
nssm set KafkaMonitor AppStdout C:\kafka-monitor\logs\monitor.log
nssm set KafkaMonitor AppStderr C:\kafka-monitor\logs\monitor.log
nssm start KafkaMonitor
```

`AppDirectory` must be the folder that holds `kafka-monitor.properties`.

### Linux (systemd)

`/etc/systemd/system/kafka-monitor.service`:

```ini
[Unit]
Description=Kafka Monitor
After=network-online.target

[Service]
User=kafkamon
WorkingDirectory=/opt/kafka-monitor
ExecStart=/usr/bin/java -Xmx512m -jar /opt/kafka-monitor/kafka-monitor-1.0.0.jar
Restart=on-failure
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now kafka-monitor
journalctl -u kafka-monitor -f
```

### Docker

```dockerfile
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY build/libs/kafka-monitor-1.0.0.jar app.jar
EXPOSE 9999
ENTRYPOINT ["java", "-Xmx512m", "-jar", "app.jar"]
```

```bash
docker run -d -p 9999:9999 -v $PWD/kafka-monitor.properties:/app/kafka-monitor.properties kafka-monitor
```

### Behind a reverse proxy (HTTPS)

Put nginx, IIS, or a load balancer in front of the monitor for TLS, then set `server.cookie.secure=true`. Turn off response buffering for `/api/stream` and `/api/tail`, because they are Server-Sent Events streams:

```nginx
location / {
    proxy_pass http://127.0.0.1:9999;
    proxy_http_version 1.1;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_buffering off;
    proxy_read_timeout 1h;
}
```

#### Under a sub-path (for example `https://client.com/kafka/`)

The console uses relative addresses, so it works under any sub-path. Set `server.base.path` to the same prefix so the monitor also accepts requests that still carry it. Either nginx form below then works:

```properties
server.base.path=/kafka
```

```nginx
# nginx keeps the prefix: the monitor receives /kafka/api/...
location /kafka/ {
    proxy_pass http://127.0.0.1:9999;
    proxy_http_version 1.1;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_buffering off;
    proxy_read_timeout 1h;
}

# or nginx removes the prefix (note the trailing slash): the monitor receives /api/...
location /kafka/ {
    proxy_pass http://127.0.0.1:9999/;
    proxy_http_version 1.1;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_buffering off;
    proxy_read_timeout 1h;
}
```

Open the console with the trailing slash: `https://client.com/kafka/`. With `server.base.path` set, the monitor redirects `/kafka` to `/kafka/`.

## 13. Security checklist

- [ ] Create users (Users page or `auth.user.*`). Never expose a monitor that has no users.
- [ ] `chmod 600 kafka-monitor.properties kafka-monitor-users.json`, owned by the account that runs the monitor.
- [ ] Give people the **lowest** role they need. Most people only need VIEWER.
- [ ] Use `readonly=true` for production clusters unless changes are really needed.
- [ ] Serve over HTTPS through a proxy and set `server.cookie.secure=true`.
- [ ] Use `server.bind=127.0.0.1` when only the local machine or the proxy needs access.
- [ ] Restrict who can read `kafka-monitor.properties`. It holds the password hashes and any Kafka or Connect credentials.
- [ ] Use a dedicated Kafka principal for the monitor, with ACLs that match what you allow in the UI.
- [ ] Keep the audit log and ship it to central logging.

Built-in protections:

- PBKDF2-SHA256 password hashing with 210,000 iterations and a random salt.
- HttpOnly, SameSite=Strict session cookies, with an idle timeout (`auth.session.timeout.minutes`).
- After 5 failed sign-ins from one IP in 15 minutes, further attempts from that IP get HTTP 429.
- Every request that changes something must carry the `X-Monitor: 1` header, which blocks cross-site requests.
- A strict Content-Security-Policy (no inline scripts), X-Frame-Options DENY, and nosniff.
- Secrets in connector configs and sensitive topic or broker configs are masked in the UI, the API and the audit log.

## 14. Configuration reference

| Key | Default | Description |
|---|---|---|
| `cluster.name` | `Kafka` | Name shown in the UI, webhook text and page title |
| `server.port` | `9999` | HTTP port |
| `server.bind` | `0.0.0.0` | Interface to listen on (`127.0.0.1` = local only) |
| `server.cookie.secure` | `false` | Add the `Secure` flag to the session cookie (use behind HTTPS) |
| `server.base.path` | empty | Sub-path a reverse proxy publishes the monitor under, e.g. `/kafka`. Requests with and without the prefix are accepted |
| `poll.seconds` | `3` | Seconds between polls of Kafka and Connect |
| `readonly` | `false` | Cap every user at VIEWER |
| `kafka.bootstrap.servers` | `localhost:9092,localhost:9094,localhost:9096` | Kafka brokers |
| `kafka.<any client property>` | | Passed to the Kafka admin, consumer and producer clients (security, timeouts and so on) |
| `connect.urls` | `http://localhost:8083,http://localhost:8084` | Kafka Connect REST URLs, comma-separated, with failover |
| `connect.username` / `connect.password` | | Basic auth for Connect REST |
| `auth.user.<name>` | | `ROLE:pbkdf2$...`, where ROLE is `VIEWER`, `OPERATOR` or `ADMIN` |
| `auth.enabled` | on when any user exists | Force sign-in on or off. Leave it unset to let the Users page turn sign-in on. |
| `users.file` | `kafka-monitor-users.json` | Where Users-page users are saved (relative to the working directory) |
| `auth.session.timeout.minutes` | `480` | Idle session timeout (minimum 5) |
| `audit.file` | `kafka-monitor-audit.log` | Audit log file (JSON lines) |
| `history.minutes` | `60` | Chart history kept in memory (minimum 5) |
| `alerts.lag.threshold` | `1000` | Default consumer-lag alert threshold |
| `alerts.lag.group.<group>` | | Per-group lag threshold |
| `alerts.for.polls` | `2` | Consecutive polls before an alert fires |
| `alerts.webhook.url` | | POST target for alert FIRING and RESOLVED events |
| `metrics.enabled` | `true` | Serve `/metrics` |
| `tail.max.sessions` | `10` | Maximum concurrent live-tail streams |
| `browse.max.scan` | `20000` | Maximum records scanned per message search |
| `logs.file.<name>` | | A log file shown on the Logs page, e.g. `logs.file.connect-8083=/u01/kafka/logs/connect1/connect.log` |
| `logs.dirs` | | Comma-separated folders; every `*.log` file in them (and one sub-folder level) is shown on the Logs page |
| `logs.auto` | `true` | With no `logs.file.*` or `logs.dirs`, use the `logs` folder next to (or inside) the monitor's folder |
| `logs.max.scan.mb` | `64` | Megabytes read per log (current plus rotated files, newest first) for one search |
| `logs.max.searches` | `2` | Log searches that may run at the same time; others wait up to 20 seconds, then get "try again" |
| `logs.role` | `VIEWER` | Lowest role allowed to read log files |

The old v1 keys still work: `monitor.port`, `monitor.bind`, `monitor.readonly`, `monitor.poll.seconds` and `kafka.bootstrap`.

## 15. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Build fails with `Unsupported class file major version`, or `invalid source release: 17` | Gradle is running on JDK 8. Set `JAVA_HOME` to JDK 17 or 21 first, as in [section 2](#2-build). |
| Build fails with `Failed to clean up stale outputs` or "unable to delete" | OneDrive or antivirus is locking files in `build\`. Run `Remove-Item -Recurse -Force build` and build again, or move the project outside OneDrive. |
| `Configuration error: User x needs a hashed password` | The `auth.user.x` value is plain text. Generate a hash with `hash-password`. |
| `Configuration error: Invalid user entry auth.user.x (expected ROLE:pbkdf2$...)` | The role prefix is missing. Write `auth.user.x=ADMIN:pbkdf2$...` (or `OPERATOR:` / `VIEWER:`). |
| `No enum constant ...Role.XYZ` at startup | The role is misspelled. Use exactly `ADMIN`, `OPERATOR` or `VIEWER`. |
| `Address already in use: bind` | Another process uses the port. Change `server.port`, or stop the other process (`netstat -ano \| findstr 9999`). |
| Red banner "Kafka is unreachable" | Check `kafka.bootstrap.servers` and the firewall. The monitor must reach each broker's **advertised** host:port, not just the bootstrap address. Add `kafka.security.*` settings for secured clusters. |
| Topics load but message browse or live tail fails | The monitor principal needs READ on the topic. Messages are read with an assigned consumer and no group, so no group ACL is needed. |
| Connect workers show as down | Check `connect.urls`, the REST port, and `connect.username`/`password` if Connect uses auth. |
| "Offsets" tab error on a connector | Needs Kafka Connect 3.5+. Altering or resetting also requires the connector to be **STOPPED**. |
| Offset reset fails with *group has active members* | Stop the consumers first. For a Connect sink group, stop the connector. |
| Logs page says "No log files found" | No `*.log` files in `../logs` or `./logs` from the monitor's folder. Add `logs.dirs=<folder>` or `logs.file.<name>=<path>` to `kafka-monitor.properties` and restart. |
| A log file shows as "(missing)", or "permission denied" | The path is wrong or the monitor runs on another server. The monitor reads files locally, and its OS user needs read access. |
| Live indicator stays "Reconnecting…" behind a proxy | Turn off proxy buffering for SSE (see [section 12](#12-run-as-a-service)). |
| Signed out unexpectedly | The session idled longer than `auth.session.timeout.minutes`, or the monitor restarted. Sessions are kept in memory. |
| HTTP 429 on sign-in | Too many failed attempts from your IP. Wait 15 minutes. |
| Charts empty after a restart | History is kept in memory only. It fills again within a few polls. |
| Buttons for an action are missing | Your role does not allow the action, or the monitor runs in read-only mode (see [section 7](#7-roles-and-permissions)). |

Logging goes to the console through `slf4j-simple`. To raise the level, add `-Dorg.slf4j.simpleLogger.defaultLogLevel=debug`, or edit `src/main/resources/simplelogger.properties` and rebuild.

## 16. Project layout

```
kafka-monitor/
├── build.gradle                         Gradle build (fat jar, Java 17 target)
├── settings.gradle
├── gradlew, gradlew.bat, gradle/        Gradle 8.6 wrapper
├── kafka-monitor.properties.example     Annotated config template
├── README.md
└── src/main/
    ├── java/com/splashbi/kafkamonitor/
    │   ├── KafkaMonitor.java            main(): CLI, wiring, HTTP server
    │   ├── MonitorConfig.java           properties + -D overrides, users/roles
    │   ├── Http.java                    routing, auth/role checks, CSRF, security headers, static files
    │   ├── Api.java                     REST endpoints (/api/*)
    │   ├── Auth.java                    PBKDF2 sign-in, sessions, login rate limit
    │   ├── UserStore.java               Users-page users (kafka-monitor-users.json) + properties users
    │   ├── Poller.java                  periodic snapshot, history, alert rules, /metrics, /health
    │   ├── KafkaService.java            AdminClient / consumer / producer operations
    │   ├── ConnectService.java          Kafka Connect REST client with failover
    │   ├── Alerts.java                  alert state machine, silence, webhook
    │   ├── History.java                 in-memory time series
    │   ├── AuditLog.java                JSON-lines audit file
    │   ├── SseClient.java               Server-Sent Events writer
    │   ├── Json.java, Util.java         helpers
    └── resources/
        ├── simplelogger.properties
        └── kafka-monitor/               web UI (index.html, app.css, app.js, favicon.svg)
```

**API.** The UI uses the same JSON endpoints that scripts can call: `/api/status`, `/api/topic`, `/api/messages`, `/api/group`, `/api/connect/*` and others. To call one from a script:

1. Sign in with `POST /api/login` and the body `{"username":"...","password":"..."}`.
2. Keep the `KM_SESSION` cookie it returns.
3. Send `X-Monitor: 1` on every POST, PUT or DELETE.
