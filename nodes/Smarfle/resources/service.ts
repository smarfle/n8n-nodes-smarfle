import type { INodeProperties } from 'n8n-workflow';
import { listControls, listOutput } from '../shared';

const show = { resource: ['service'] };

export const serviceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many services',
				description: "List the business's services and prices",
				routing: {
					request: { method: 'GET', url: '/services' },
					...listOutput,
				},
			},
		],
		default: 'getAll',
	},
	...listControls('service', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Active Only',
				name: 'active',
				type: 'boolean',
				default: true,
				description: 'Whether to return only active services',
				routing: { send: { type: 'query', property: 'active' } },
			},
		],
	},
];
