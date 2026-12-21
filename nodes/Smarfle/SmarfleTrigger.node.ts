import { createHmac, timingSafeEqual } from 'crypto';
import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IHookFunctions,
	type IHttpRequestMethods,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
	type JsonObject,
} from 'n8n-workflow';
import { BASE_URL } from './shared';

async function smarfleRequest(
	this: IHookFunctions,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
): Promise<IDataObject> {
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, 'smarfleApi', {
			method,
			url: `${BASE_URL}${path}`,
			body,
			json: true,
		})) as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

const EVENTS = [
	{ name: 'Customer Added', value: 'client.created', description: 'A customer or lead is added' },
	{ name: 'Customer Changed', value: 'client.updated', description: 'A customer is changed' },
	{
		name: 'Estimate Accepted',
		value: 'estimate.accepted',
		description: 'A customer accepts an estimate',
	},
	{
		name: 'Estimate Converted',
		value: 'estimate.converted',
		description: 'An estimate becomes a job',
	},
	{ name: 'Estimate Created', value: 'estimate.created', description: 'An estimate is created' },
	{
		name: 'Estimate Rejected',
		value: 'estimate.rejected',
		description: 'A customer declines an estimate',
	},
	{
		name: 'Estimate Sent',
		value: 'estimate.sent',
		description: 'An estimate is sent to a customer',
	},
	{ name: 'Invoice Created', value: 'invoice.created', description: 'An invoice is created' },
	{ name: 'Invoice Paid', value: 'invoice.paid', description: 'An invoice is paid in full' },
	{ name: 'Invoice Sent', value: 'invoice.sent', description: 'An invoice is sent to a customer' },
	{
		name: 'Job Created',
		value: 'work_order.created',
		description: 'A job is created, including online bookings and job requests',
	},
	{
		name: 'Job Status Changed',
		value: 'work_order.status_changed',
		description:
			'A job moves to a new status, for example scheduled, in progress, completed or canceled',
	},
];

export class SmarfleTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Smarfle Trigger',
		name: 'smarfleTrigger',
		icon: { light: 'file:../../icons/smarfle.svg', dark: 'file:../../icons/smarfle.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Starts the workflow when customers, jobs, estimates or invoices change in Smarfle',
		defaults: {
			name: 'Smarfle Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'smarfleApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'Smarfle sends events to public https addresses only, and the API key must be a read and write key.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: EVENTS,
				default: [],
				description: 'The Smarfle events that start the workflow',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				if (staticData.webhookId === undefined) return false;
				const res = await smarfleRequest.call(this, 'GET', '/webhooks');
				const list = (res.data as IDataObject[] | undefined) ?? [];
				const found = list.some((w) => w.id === staticData.webhookId && w.active !== false);
				if (!found) {
					delete staticData.webhookId;
					delete staticData.webhookSecret;
				}
				return found;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const events = this.getNodeParameter('events') as string[];
				const res = await smarfleRequest.call(this, 'POST', '/webhooks', {
					url: webhookUrl,
					events,
					description: 'n8n',
				});
				if (!res.id) return false;
				const staticData = this.getWorkflowStaticData('node');
				staticData.webhookId = res.id as string;
				staticData.webhookSecret = res.secret as string;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				if (staticData.webhookId !== undefined) {
					try {
						await smarfleRequest.call(
							this,
							'DELETE',
							`/webhooks/${encodeURIComponent(staticData.webhookId as string)}`,
						);
					} catch (error) {
						const status = (error as { httpCode?: string }).httpCode;
						if (status !== '404') return false;
					}
					delete staticData.webhookId;
					delete staticData.webhookSecret;
				}
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const secret = this.getWorkflowStaticData('node').webhookSecret as string | undefined;

		// Every delivery carries X-Webhook-Signature = HMAC-SHA256(raw body, secret), hex.
		if (secret) {
			const signature = String(this.getHeaderData()['x-webhook-signature'] ?? '');
			const raw =
				(req as unknown as { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(req.body));
			const expected = createHmac('sha256', secret).update(raw).digest('hex');
			const a = Buffer.from(signature);
			const b = Buffer.from(expected);
			if (a.length !== b.length || !timingSafeEqual(a, b)) {
				const res = this.getResponseObject();
				res.status(401).send('Invalid signature');
				return { noWebhookResponse: true };
			}
		}

		const body = this.getBodyData();
		return {
			workflowData: [this.helpers.returnJsonArray(body)],
		};
	}
}
