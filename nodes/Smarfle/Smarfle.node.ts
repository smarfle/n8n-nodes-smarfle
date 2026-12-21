import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { customerDescription } from './resources/customer';
import { jobDescription } from './resources/job';
import { invoiceDescription } from './resources/invoice';
import { serviceDescription } from './resources/service';
import { BASE_URL } from './shared';

export class Smarfle implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Smarfle',
		name: 'smarfle',
		icon: { light: 'file:../../icons/smarfle.svg', dark: 'file:../../icons/smarfle.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Read and update customers, job requests, invoices and services in Smarfle, field service software for home service businesses',
		defaults: {
			name: 'Smarfle',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'smarfleApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: BASE_URL,
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Customer', value: 'customer' },
					{ name: 'Invoice', value: 'invoice' },
					{ name: 'Job', value: 'job' },
					{ name: 'Service', value: 'service' },
				],
				default: 'customer',
			},
			...customerDescription,
			...jobDescription,
			...invoiceDescription,
			...serviceDescription,
		],
	};
}
