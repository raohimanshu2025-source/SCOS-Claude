# Watching the public demo with Uptime Kuma

[Uptime Kuma](https://github.com/louislam/uptime-kuma) (free, MIT licence) checks the demo site every minute. If the site stops answering, or its web certificate is about to run out, it sends you a message on Telegram or by email. It also keeps a history, so you can say how many hours the site was up this month.

It runs on the same machine as the demo, in its own container. Its page is **not open to the internet**: it listens on the machine itself only (port 3001), because the first person to open it creates its administrator account. You open it through a secure tunnel from Google Cloud Shell, as described below.

## 1. Start it (once)

Run the usual setup command with `DX_MONITOR=1`:

```sh
curl -fsSL https://raw.githubusercontent.com/raohimanshu2025-source/SCOS-Claude/main/cityos-dx/deploy/setup-public-demo.sh | sudo DX_MONITOR=1 bash
```

The setup updates the site as usual and also starts the monitor. It keeps running after a restart. Resetting the demo does not wipe its history.

## 2. Open it from Google Cloud Shell

1. In the Google Cloud console, open **Compute Engine > VM instances**. Note the machine's **name** and **zone** (for example `scos-demo` and `us-central1-a`).
2. Click the **Activate Cloud Shell** button (`>_`) at the top right. A terminal opens at the bottom of the page. If you cannot find the button, open https://shell.cloud.google.com/ instead.
3. Run this, with your machine's name, project ID (shown in the project picker at the top of the console) and zone:
   ```sh
   gcloud compute ssh scos-demo --project YOUR-PROJECT-ID --zone us-central1-a -- -N -L 8080:localhost:3001
   ```
   Answer the questions the first time (press Enter for an empty passphrase). The command then waits with no output. That is the tunnel, so leave it running. A line `bind [::1]:8080: Cannot assign requested address` is harmless: it only means the other address type is not used.
4. In Cloud Shell, click **Web preview** (the eye icon), then **Preview on port 8080**. Uptime Kuma opens in a new tab. Only your own Google account can open this preview.
5. The first time, choose **SQLite** as the database (the lightest; the small machine has little memory), then create the administrator account with a strong password, and keep it in your password manager.

To close the tunnel, press Ctrl+C in Cloud Shell. The monitor keeps working without it.

## 3. Add three checks

Click **Add New Monitor** for each check below. Replace `<site>` with your demo address, for example `34.12.34.56.sslip.io`.

| Name | Monitor type | URL | Settings |
|---|---|---|---|
| Demo website | HTTP(s) | `https://<site>/` | Heartbeat interval 60 s, retries 2, tick **Certificate Expiry Notification** |
| Demo services | HTTP(s) - Keyword | `https://<site>/status/v1/heartbeat` | Keyword `"down"`, tick **Invert Keyword** (alerts when any service says it is down) |
| Street map file | HTTP(s) - Keyword | `https://<site>/api` | Keyword `street-tile`, interval 3600 s (alerts if the map file is missing) |

## 4. Get a message when something is wrong

Telegram is the easiest option:

1. In Telegram, open **@BotFather**, send `/newbot`, and follow the steps. It gives you a **bot token**.
2. Send any message to your new bot.
3. In Uptime Kuma, go to **Settings > Notifications > Setup Notification**. Choose **Telegram**, paste the token, click **Auto Get** for the chat ID, then click **Test**. If Auto Get leaves the Chat ID empty, open **@userinfobot** in Telegram, press Start, and paste the **Id** number it replies with.
4. Tick **Default enabled** and **Apply on all existing monitors**, then save.

Email also works. Choose **SMTP** and use, for example, a Gmail address with an app password.

## What it cannot see

The monitor runs on the same machine as the site. If the whole machine stops, the monitor stops too and cannot send a message. To cover that, also add a free uptime check in Google Cloud: open **Monitoring > Uptime checks > Create uptime check**, give it `https://<site>/`, and turn on an email alert. You can also run Uptime Kuma on your own laptop, but it only checks while the laptop is on.

The server also measures itself. **Service status** on the portal and `/status/v1` show the uptime and response times per service over the last 24 hours. That figure comes from the server itself, so Uptime Kuma is the independent check.
