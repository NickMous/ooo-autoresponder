# ooo-autoresponder

Out-of-office autoresponder service for MXRoute mailboxes.

The service polls an IMAP mailbox for unseen messages and sends an automatic reply over SMTP.
It skips common auto-generated mail patterns and enforces a sender cooldown so the same sender is not replied to repeatedly.

## Features

- IMAP polling for unseen messages
- SMTP out-of-office reply sending
- Sender-based cooldown tracking persisted to disk
- Basic loop prevention (`Auto-Submitted`, `Precedence`, `X-Auto-Response-Suppress`, self-email)
- Container-friendly runtime with state file path configuration

## Configuration

Set these environment variables:

- `IMAP_HOST` (required)
- `IMAP_PORT` (default: `993`)
- `IMAP_SECURE` (default: `true`)
- `IMAP_USER` (required)
- `IMAP_PASS` (required)
- `IMAP_MAILBOX` (default: `INBOX`)
- `SMTP_HOST` (required)
- `SMTP_PORT` (default: `587`)
- `SMTP_SECURE` (default: `false`)
- `SMTP_USER` (required)
- `SMTP_PASS` (required)
- `OOO_FROM_EMAIL` (required)
- `OOO_SUBJECT` (default: `Out of office`)
- `OOO_MESSAGE` (required)
- `OOO_MESSAGE_HTML` (optional; enables HTML body)
- `OOO_MESSAGE_CID_IMAGES` (optional; JSON array of inline image attachments for `cid:` references in HTML)
- `OOO_COOLDOWN_HOURS` (default: `24`)
- `POLL_INTERVAL_SECONDS` (default: `60`)
- `STATE_FILE` (default: `/data/autoresponder-state.json`)

## Run locally

```bash
npm install
npm test
npm start
```

## Container usage

```bash
docker build -t ooo-autoresponder .
docker run --rm \
  -e IMAP_HOST=mail.example.com \
  -e IMAP_USER=user@example.com \
  -e IMAP_PASS=imap-password \
  -e SMTP_HOST=mail.example.com \
  -e SMTP_USER=user@example.com \
  -e SMTP_PASS=smtp-password \
  -e OOO_FROM_EMAIL=user@example.com \
  -e OOO_MESSAGE='I am currently out of office and will reply when I return.' \
  -v $(pwd)/data:/data \
  ooo-autoresponder
```

## Helm chart

A chart is available at `/home/runner/work/ooo-autoresponder/ooo-autoresponder/deploy/helm/ooo-autoresponder`.

Create a values file (for example `values.private.yaml`) with your MXRoute credentials and message:

```yaml
secrets:
  create: true
  imapHost: mail.example.com
  imapUser: user@example.com
  imapPass: "<imap-password>"
  smtpHost: mail.example.com
  smtpUser: user@example.com
  smtpPass: "<smtp-password>"
  oooFromEmail: user@example.com
  oooMessage: "I am currently out of office and will reply when I return."
  oooMessageHtml: "<p>I am currently out of office.</p><img src='cid:signature' alt='signature' />"
  oooMessageCidImages: '[{"cid":"signature","path":"/data/signature.png","filename":"signature.png","contentType":"image/png"}]'
```

Install into any namespace you choose:

```bash
helm upgrade --install ooo-autoresponder ./deploy/helm/ooo-autoresponder \
  --namespace your-namespace \
  --create-namespace \
  -f values.private.yaml
```

Defaults included in the chart:

- Image: `ghcr.io/NickMous/ooo-autoresponder:latest`
- `replicaCount: 1`
- PVC enabled with `storageClassName: longhorn`
- PVC size `100Mi`

Notes:

- If your image is private, set `imagePullSecrets`.
- If you already manage secrets externally, set `secrets.create=false` and `secrets.existingSecret=<name>`.
- `OOO_MESSAGE` remains the plain-text fallback; set `OOO_MESSAGE_HTML` to send HTML emails.
- Use `OOO_MESSAGE_CID_IMAGES` to attach inline images and reference them with `src="cid:<cid>"` in `OOO_MESSAGE_HTML`.
