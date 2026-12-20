# Handover for city IT: install it, check it, decide

This page is for the IT team of a city department or ICCC that has been given this software to look at. You do not need the author to be present. Everything below can be done by your own team, on your own machine, and every claim can be checked against the code and the tests.

> **What this is, honestly.** A research reference implementation from an M.Tech thesis at IIT Kanpur, with **synthetic demo data**. It is not a live, certified or approved city system, and it has not had an independent security audit. The incidents in the SCOS part are real events taken from public news reports and coded by one person; nothing in it is official. Your check is exactly what the author is asking for.

## 1. What you are getting

| Part | What it does | Where to read more |
|---|---|---|
| City data exchange | Departments publish data once; others get it with consent, certificates and a full audit log. Built from the BIS Smart Cities Data Exchange draft (2019) and the City OS and City Intelligence Layer paper (2023) | [TECHNICAL.md](TECHNICAL.md), [DOCUMENT_CONFORMANCE.md](DOCUMENT_CONFORMANCE.md) |
| Citizen portal | Public dashboards, map, open data, incident history, English and Hindi | [USER_MANUAL.md](USER_MANUAL.md) |
| ICCC console | Operator, department, auditor and administrator screens | [USER_MANUAL.md](USER_MANUAL.md) |
| SCOS layer (research addition) | Shows how a failure in one service spread to others in 52 past Kanpur incidents, and suggests which department may act next. Suggestions only: a person decides, and every decision is in the audit log | [TECHNICAL.md](TECHNICAL.md) section 10 |

Source code: this repository, folder `cityos-dx/`. Licence: Apache-2.0 (see `LICENSE`). The server uses Node.js and OpenSSL only, with **no npm packages**. A few browser libraries (map, charts, network picture, icons) are copied unchanged into `public/vendor/` with their licences and checksums.

## 2. Install it (about 15 minutes)

You need one Linux machine with Ubuntu 22.04 or 24.04, 1 GB of memory or more, and internet access during install (to fetch Docker and the code). On the machine, run **one** of these as a user with `sudo`:

**A. Inside your own office or data-centre network (trial, no outside certificate).** Browsers will show a certificate warning, because the server uses its own demo certificate authority.

```sh
curl -fsSL https://raw.githubusercontent.com/raohimanshu2025-source/SCOS-Claude/main/cityos-dx/deploy/setup-public-demo.sh | sudo DX_TLS=internal bash
```

**B. With your own domain and your own certificate** (for example from the certificate your department already uses):

```sh
curl -fsSL <same link> | sudo DX_TLS=own DX_DOMAIN=scos.your-dept.gov.in DX_TLS_CERT_FILE=/path/fullchain.pem DX_TLS_KEY_FILE=/path/privkey.pem bash
```

**C. On the internet with a free Let's Encrypt certificate** (ports 80 and 443 open to the internet; uses a free `<ip>.sslip.io` name unless you set `DX_DOMAIN`):

```sh
curl -fsSL <same link> | sudo bash
```

Add `DX_MONITOR=1` after `sudo` to start an uptime monitor too ([MONITORING.md](MONITORING.md)). More hosting notes, including cloud providers, are in [HOSTING.md](HOSTING.md). Without the script, you can also run it with plain Docker or systemd: [OPERATIONS.md](OPERATIONS.md) section 2.

At the end, the script prints:

- the **site address**;
- the **logins**, also kept in `/opt/cityos-dx/logins.txt` (readable by root only);
- the **software version** (a short commit code). Note it down, so everyone knows exactly which code was checked.

Then log in as `admin`, and make one **read-only visitor login** per person who will look at it (Certificates and trust, then Visitor logins for officials).

## 3. Check it yourself

You do not need to trust the author's word. Each row below can be done by your team.

| Check | How | What you should see |
|---|---|---|
| The automatic tests | On any machine with Node.js 22.13 or later: `git clone https://github.com/raohimanshu2025-source/SCOS-Claude && cd SCOS-Claude/cityos-dx && npm test` (no `npm install` needed). With Google Chrome or Chromium installed, the accessibility checks run too | All tests pass (164 at the time of writing). The same tests run on every change on GitHub: see the repository's Actions tab |
| What the two documents ask for | `docs/DOCUMENT_CONFORMANCE.md` and `docs/requirements.json` (each requirement point with its status and test) | Which points work, which are only partly done, which are out of scope, and why |
| Security, in the author's own words | `docs/SECURITY_CONTROLS.md`, a self-assessment against ISO/IEC 27001:2022 Annex A | Which controls the software does, and which your organisation must do. It is not a certification |
| Your own security test | Run your usual vulnerability scan or penetration test against your install, or ask a CERT-In empanelled auditor | Please share findings with the author |
| Speed | From a laptop: `node scripts/load-check.js https://<your-site> 10 1` | About 2 to 3 seconds for 10 people opening the portal at once on a one-core machine |
| Backups and restore | `npm run backup` and `npm run restore` ([OPERATIONS.md](OPERATIONS.md) section 4). The Docker install takes one backup a day and keeps 14 | The restore checks the audit chain before it accepts a backup |
| Using it | Log in with the demo accounts and follow [USER_MANUAL.md](USER_MANUAL.md) | Each role sees only its own screens; the visitor login cannot change anything |
| The SCOS research part | Open any incident page (for example `/incident.html?id=KI-045`); each one names its news source | Every link between services is traced back to the incidents that support it |

## 4. What is missing before real use

The software is tested, but **a city cannot put real data in it until these are done**, and most of them cannot be done by a student or the software alone. This is the same list as [OPERATIONS.md](OPERATIONS.md), "Before real use".

| Missing | Who has to do it |
|---|---|
| Hosting in an approved data centre or government cloud (for example the UP State Data Centre), with firewall, off-site backups and time sync | City IT |
| Independent security audit and penetration test (CERT-In empanelled auditor); GIGW / accessibility check of the public site | City, auditor |
| Certificates from a licensed certifying authority, with CA keys in a hardware security module (the demo CA keys are files on disk) | City IT, certifying authority |
| Data protection review under the Digital Personal Data Protection Act, 2023, and a data sharing policy | City legal |
| Agreement (MoU) with each department for live data feeds; then switch off the demo data and simulator (`DX_SIMULATOR=false`) | Departments |
| Stronger login for officers (OTP or the government single sign-on); today it is password plus certificates | City IT, with the author |
| High availability on separate machines, or a replicated database (today one database writer; a standby can lose the last few seconds) | City IT |
| Checking the SCOS suggestions against each department's own SOPs, and training ICCC staff | Departments, ICCC |
| A named owner for running and updating it after the thesis | City |
| Formal approval by the competent authority | City |

## 5. Questions and findings

Please send questions, test results and anything that should change to the author (contact on the handout you were given). Problems can also be reported as issues on the GitHub repository. You are free to install, copy and change the code under the Apache-2.0 licence.
