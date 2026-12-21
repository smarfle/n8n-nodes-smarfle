import type { INodeProperties } from 'n8n-workflow';
import { listControls, listOutput } from '../shared';

const show = { resource: ['invoice'] };

export const invoiceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get an invoice',
				description: 'Get one invoice with its line items',
				routing: {
					request: {
						method: 'GET',
						url: '=/invoices/{{ encodeURIComponent($parameter.invoiceId) }}',
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many invoices',
				description: 'List invoices, newest first',
				routing: {
					request: { method: 'GET', url: '/invoices' },
					...listOutput,
				},
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Invoice ID',
		name: 'invoiceId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { ...show, operation: ['get'] } },
	},
	...listControls('invoice', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Created Since',
				name: 'created_since',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'created_since' } },
			},
			{
				displayName: 'Customer ID',
				name: 'customer_id',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'customer_id' } },
			},
			{
				displayName: 'Job ID',
				name: 'job_id',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'job_id' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Draft', value: 'draft' },
					{ name: 'Overdue', value: 'overdue' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Sent', value: 'sent' },
				],
				default: 'sent',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'Updated Since',
				name: 'updated_since',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'updated_since' } },
			},
		],
	},
];
