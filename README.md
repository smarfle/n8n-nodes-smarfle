# n8n-nodes-smarfle

Official [n8n](https://n8n.io) nodes for [Smarfle](https://www.smarfle.com), field service software for home service businesses (pest control, cleaning, lawn care, HVAC, plumbing and more).

- **Smarfle** node: add and update customers, send job requests to the office, and read jobs, invoices and services.
- **Smarfle Trigger** node: start a workflow when a customer is added or changed, a job is created or changes status, an estimate is sent, accepted or declined, or an invoice is created, sent or paid.

The node is also usable as a tool by n8n AI agents.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Trigger events](#trigger-events) · [Example workflows](#example-workflows) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

In n8n, open **Settings > Community Nodes > Install** and enter `n8n-nodes-smarfle`. See n8n's [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) for details.

## Credentials

The nodes use a Smarfle API key.

1. In Smarfle, open **Company Settings > Integrations > API keys** and press **Create API key**.
2. Pick **Read and write** to add or change records and to use the trigger, or **Read only** to only read. Copy the key: Smarfle shows it once. It starts with `smk_`.
3. In n8n, create a **Smarfle API** credential and paste the key. n8n tests it against `GET /api/v1/me`.

Each key reaches one Smarfle business. Reads are free; each successful write costs the business $0.003 (see [Smarfle pricing](https://www.smarfle.com/pricing)). The owner can revoke the key at any time.

## Operations

| Resource | Operations |
| --- | --- |
| Customer | Create, Get, Get Many (search by name, email, phone, status, created or updated since), Update (only the fields you fill in change) |
| Job | Create Request (the office confirms and schedules it, like an online booking), Get, Get Many (filter by status, customer, scheduled dates) |
| Invoice | Get (with line items), Get Many (filter by status, customer, job) |
| Service | Get Many (the business's services and prices) |

Get Many follows Smarfle's cursor pages when **Return All** is on.

## Trigger events

| Event | Starts when |
| --- | --- |
| Customer Added / Customer Changed | A customer or lead is added or changed |
| Job Created | A job is created, including online bookings and job requests |
| Job Status Changed | A job moves to a new status (scheduled, in progress, completed, invoiced, canceled) |
| Estimate Created / Sent / Accepted / Rejected / Converted | An estimate changes |
| Invoice Created / Sent / Paid | An invoice is created, sent or paid in full |

When you activate the workflow, the trigger subscribes to the events through `POST /api/v1/webhooks` and unsubscribes when you deactivate it. Every delivery is signed (`X-Webhook-Signature`, HMAC-SHA256 of the body), and the trigger refuses deliveries with a wrong signature.

Each event arrives as `{ event, timestamp, data }`, where `data` is a short summary with the record's `id`. To get the full record, add a **Smarfle** node after the trigger with **Get** and the ID from `{{ $json.data.id }}`.

Smarfle only sends events to public `https` addresses, so a self-hosted n8n needs a public URL (see n8n's `WEBHOOK_URL` setting).

## Example workflows

- **New website lead to Smarfle**: Form trigger or webhook > Smarfle **Customer > Create** (status Lead) > Smarfle **Job > Create Request**.
- **Paid invoice to your books or a spreadsheet**: Smarfle Trigger (Invoice Paid) > Smarfle **Invoice > Get** with `{{ $json.data.id }}` > Google Sheets append row.
- **Finished job follow-up**: Smarfle Trigger (Job Status Changed) > IF `{{ $json.data.new_status }}` is `completed` > Slack or email message to the office.

## Compatibility

Built with `@n8n/node-cli`. Every push runs the nodes inside the official n8n Docker image (n8n 3.6) against a mock of the Smarfle API: each action, Return All paging, and the trigger's subscribe, signature check and delivery (`test/run.sh`). No runtime dependencies.

## Resources

- [Smarfle API reference](https://www.smarfle.com/docs/api)
- [Smarfle n8n guide](https://www.smarfle.com/docs/n8n)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## Support

Questions or problems: open an [issue](https://github.com/smarfle/n8n-nodes-smarfle/issues) or email founder@smarfle.com.

## License

[MIT](LICENSE.md)
